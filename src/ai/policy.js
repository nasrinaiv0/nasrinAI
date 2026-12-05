import { createHash } from 'node:crypto';
import { rankShadow } from './frontier-shadow.js';
import { isDirectEvaluationRoute } from './frontier-controlled.js';
import { createProviderSpendHooks } from './provider-billing.js';
import { ProviderError } from './provider.js';
import { classify } from './classify.js';
import { estimateTokens } from './token-estimate.js';
import { redactForProvider } from './redact.js';
import { HttpError } from '../http/errors.js';
import { prioritizeOpenRouterCandidates } from './openrouter-catalog.js';
import { OPENROUTER_MODEL_ROUTING } from './openrouter-tier-routing.js';
import { isOpenRouterChatCandidateEligible } from './openrouter-runtime-eligibility.js';
import { needsWeb } from '../web/search.js';

// Quick Free/Guest OpenRouter chat is restricted to the maintained NasrinAI
// routing catalog. Live discovery may verify availability, but must never expand
// entitlements by injecting arbitrary newly-listed :free models.
const QUICK_FREE_OPENROUTER_CHAT_IDS = new Set(OPENROUTER_MODEL_ROUTING
  .filter((entry) => entry.tiers.some((tier) => tier === 'guest' || tier === 'quick-free')
    && entry.endpoint === 'chat'
    && ['text', 'safety'].includes(entry.category)
    && /:free$/i.test(entry.id))
  .map((entry) => entry.id));

// The routing policy (Phase 4.1), between chat and the router:
//
//   classify -> level within the tier's range -> privacy/capability checks -> call -> validate -> bounded escalation
//
// Candidates per level come from config (ROUTE_LEVEL_n). Provider accounts own
// their billing and pricing; local price snapshots must never block model routing.

const RETRYABLE = new Set(['unavailable', 'timeout', 'busy']);
// A model that refused the request or its key ('config': 400/401/403/404, a
// retired model, a provider without credits) is skipped for longer, and the
// request moves on to the next eligible model instead of failing.
const FAILOVER = new Set([...RETRYABLE, 'config']);
const CONFIG_COOLDOWN_MS = 10 * 60_000;
const EFFORT_FACTOR = { none: 0, minimal: 0.25, low: 0.5, medium: 1, high: 2, xhigh: 3, max: 4 };

export function createPolicy({ config, provider, logger, budget = null, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), retryWaitMs = 1500, failureCooldownMs = 30_000, shadow = null }) {
  const r = config.ai.routing;
  // A level's history budget (Vercel ROUTE_LEVEL_n_HISTORY_CHARS); 0 or unset
  // uses the shared, always-finite AI_HISTORY_CHARS.
  const historyFor = (n) => (r.historyChars?.[n] > 0 ? r.historyChars[n] : config.ai.historyChars);
  const cache = new Map();   // key -> { at, value }
  // Brief per-model circuit breaker: after a transient outage, avoid paying the
  // same timeout/429 penalty on every request while preserving automatic retry
  // once the cooldown expires. Model-specific keys keep healthy routes usable.
  const failureCooldowns = new Map(); // provider:model:effort -> epoch ms

  const capsOf = (spec) => (provider.capsOf ? provider.capsOf(spec.provider) : provider.capabilities());


  // Why a candidate cannot be used for this request, or null if it can.
  function blocker(spec, { sensitive, attachments, inputTokens, level, left, minOut = 0, reqToolsCount = 0, tier, task }) {
    const c = capsOf(spec);
    if (!c) return 'not configured';
    // Claude is allowed wherever the owner put it: in a ROUTE_LEVEL_n list (any
    // tier, any task) or in the Max/Ultra coding lane. With no ROUTE_LEVEL_n
    // naming it, the defaults never route to it. It still has to pass privacy
    // and capability checks below.
    if (sensitive && c.trainsOnData) return 'private data must not go to a service that trains on it';
    if (attachments.some((a) => a.kind === 'pdf') && c.pdf === false) return 'cannot read PDFs';
    if (attachments.some((a) => a.kind === 'image') && c.vision === false) return 'cannot see photos';
    if (attachments.length && c.pdf === false) return 'cannot read attachments';
    if (reqToolsCount > 0 && c.tools === false) return 'does not support tools';
    return null;
  }

  return {
    // Isolated evaluation is deliberately narrower than normal routing: no
    // dynamic catalog expansion, fallback, free-tier bypass or private-data provider.
    async evaluationSpec({ route, tier, level, maxTokens = 32 }) {
      const range = r.tierRange?.[tier];
      if (config.isProduction || !['max', 'ultra'].includes(tier) || !range ||
          !Number.isInteger(level) || level < range[0] || level > range[1] ||
          !isDirectEvaluationRoute(route) || !Number.isSafeInteger(maxTokens) ||
          maxTokens < 32 || maxTokens > (r.maxTokens?.[level] || 0)) return null;
      const match = (r.levels?.[level] || []).find(s => s.provider === route.provider &&
        s.model === route.model && s.effort === route.effort);
      if (!match || capsOf(match)?.trainsOnData !== false ||
          blocker(match, { sensitive:true, attachments:[], inputTokens:0, level,
            left:{usd:Infinity}, reqToolsCount:0, tier, task:'reasoning' })) return null;
      try {
        const listed = await provider.listModels();
        if (!Array.isArray(listed) || !listed.includes(route.provider+':'+route.model)) return null;
      } catch { return null; }
      return { ...route };
    },

    // Provider invoices, not local model-price estimates, are the source of cost truth.
    budgetLeft: async () => ({ usd: Infinity, limitedBy: null, unknown: false }),
    spent: () => {},
    maxRequestUsd: null,

    // What the message needs and where it may go. tier: nasrinai | pro | max | ultra.
    plan({ tier, paidQuick = false, message, history = [], attachments = [], movoScoped = false }) {
      const c = classify({ message, history, attachments });
      const [lo, hi] = r.tierRange[tier] || r.tierRange.nasrinai;
      const level = Math.min(hi, Math.max(lo, c.level));
      const text = [message, ...history.slice(-6).map((m) => m.content)].join('\n');
      const sensitive = attachments.length > 0 || redactForProvider(text) !== text;
      // Free Quick answers heavy work, pages to read/scrape, current-web questions
      // and attached files with GPT-6 Luna as one of its main models (see run()).
      const freeQuickPlan = tier === 'nasrinai' && paidQuick !== true;
      const lunaPrimary = movoScoped === true || freeQuickPlan && (c.level >= 3
        || ['coding', 'debugging', 'architecture', 'reasoning', 'planning', 'analysis', 'research'].includes(c.task)
        || attachments.length > 0
        || /https?:\/\/|\b(?:scrap|crawl|extract)\w*/i.test(String(message || ''))
        || needsWeb(message));
      return { tier, paidQuick: tier === 'nasrinai' && paidQuick === true, lunaPrimary, movoScoped: movoScoped === true, task: c.task, wanted: c.level, level, floor: lo, ceiling: hi, reasons: c.reasons, sensitive,
        // Heavy, scraping, web and file answers on free Quick get the roomier
        // level-3 reply and history budget, so a long answer is not cut at the
        // Quick chat size. Allowances and reservations still apply as usual.
        historyChars: lunaPrimary ? Math.max(historyFor(level), historyFor(3)) : historyFor(level),
        maxTokens: lunaPrimary ? Math.max(r.maxTokens[level], r.maxTokens[3]) : r.maxTokens[level] };
    },

    // Safe to reuse an earlier answer? Only a first, public, simple question,
    // or (CACHE_CODING) a first coding question at any level. Per business: an
    // answer is never shared across businesses. `variant` separates answers that
    // differ in who or how they were made (coding: the person, the plan tier, the page markup).
    cacheKey(plan, { history, attachments, message, tenantId = '', variant = '' }) {
      const coding = r.cacheCoding === true && (plan.task === 'coding' || plan.task === 'debugging');
      if (!r.cacheMinutes || plan.sensitive || attachments.length || history.length > 1 || (plan.level > 2 && !coding)) return null;
      const day = new Date(now()).toISOString().slice(0, 10);
      return createHash('sha256').update([tenantId, day, plan.level, variant, String(message).trim().toLowerCase().replace(/\s+/g, ' ')].join('|')).digest('hex');
    },
    cached(key) {
      const hit = key && cache.get(key);
      if (!hit || now() - hit.at > r.cacheMinutes * 60_000) return null;
      return hit.value;
    },
    remember(key, value) {
      if (!key) return;
      if (cache.size >= 500) cache.delete(cache.keys().next().value);
      cache.set(key, { at: now(), value });
    },

    // Runs the request. `req` is what the router takes, minus route/maxTokens.
    // `onFailure(entry)` is told about each attempt that did not produce the
    // answer (for usage records). Resolves { result, spec, level, escalated, costUsd }.
    async run(plan, req, { onFailure = async () => {}, reserveTokens = null, settleTokens = null, caller = null } = {}) {
      // `minTokens`: a request for a file or long document may use more reply tokens than its level allows.
      const { minTokens = 0, maxTokens: requestedMaxTokens = null, excludeModels = [], ...modelReq } = req;
      const excluded = new Set(Array.isArray(excludeModels) ? excludeModels.map((x) => String(x)) : []);
      req = modelReq;
      // USD budget: every paid provider attempt (including failover) holds
      // budget in the shared ledger first (src/ai/provider-billing.js).
      const spendHooks = createProviderSpendHooks({ config, budget, caller });
      const attachments = req.attachments || [];
      const inputTokens = estimateTokens(req.system) + req.messages.reduce((n, m) => n + estimateTokens(m.content || ''), 0)
        + (req.tools?.length ? estimateTokens(JSON.stringify(req.tools)) : 0)
        // Images/audio attachments can consume tokens even though their binary
        // payload is not ordinary text; reserve a conservative allowance per file.
        + attachments.reduce((n, a) => n + (a.kind === 'image' ? 8192 : a.kind === 'pdf' ? 16000 : 4000), 0);
      // Provider accounts own pricing and billing. Local USD snapshots are
      // reporting estimates only and never gate routing or model selection.
      let left = { usd: Infinity, limitedBy: null, unknown: false };
      let level = plan.level;
      let escalations = 0;
      let calls = 0;   // model calls made so far that failed, counting any failover the router made itself
      // The Quick free pool may be larger than ROUTE_LEVEL_n: live-listed
      // allowlisted models and separately configured direct free providers
      // must receive a chance before the bounded attempt budget is exhausted.
      let quickFreePoolSize = 0;
      const tried = new Set();
      let quickLunaFallback = null;
      // Free Quick (and guests) use the free models first. GPT-6 Luna, the cheap
      // paid model the approved registry lists as the free tier's fallback
      // (`quick-free-fallback`), is the backup for ANY task once every eligible
      // free model has failed, never a routine first choice. Paid Quick never
      // uses free models, and never this fallback.
      const heavyQuickTask = plan.tier === 'nasrinai' && plan.paidQuick !== true;
      let lastFailed = null;   // { spec, level } of a retryable failure, for one same-model retry
      let lastError = null;    // the last provider failure, reported when no model is left
      // Distinct model failures can indicate one unhealthy upstream gateway.
      // Skip it for this turn once confirmed; preserve independent eligible routes.
      const gatewayFailureModels = new Map();
      const unavailableGateways = new Set();
      // Many free OpenRouter models return no upstream HTTP status on failure.
      // Prefer the already-allowlisted independent route after either two
      // confirmed 404/429 model failures or three distinct transient failures.
      const failedQuickOpenRouterModels = new Set();
      const confirmedQuickOpenRouterFailures = new Set();
      const runStarted = now();
      // Keep failing over while eligible models remain, bounded by count and time.
      const failoverLimit = Math.max(r.maxRetries, Number.isInteger(r.maxFailovers) ? r.maxFailovers : 6);
      const failoverBudgetMs = Number.isFinite(r.failoverBudgetMs) ? r.failoverBudgetMs : 60_000;
      let sameRetried = false;
      let ignoreCooldowns = false;   // set once when every candidate is cooling down: try them anyway rather than fail
      let emptyFailovers = 0;        // empty or cut-off answers that moved on to another model
      let lastEmpty = null;          // the last empty answer, returned only if no other model is left
      // Live catalog candidates extend paid-tier routing without changing the
      // Quick/guest allowlist. Failure to read the catalog must not block static
      // configured routes.
      let liveOpenRouterModels = [];
      // Discover live OpenRouter text-capable models for every tier. Guest/Quick
      // are filtered to :free IDs below, while paid tiers may use the broader list.
      if (typeof provider.listModelsForTask === 'function') {
        try {
          liveOpenRouterModels = await provider.listModelsForTask('openrouter', {
            task: plan.task,
            requiresTools: Array.isArray(req.tools) && req.tools.length > 0,
            attachments
          });
        } catch (catalogError) {
          logger.warn('OpenRouter live model discovery failed; using configured routes', {
            task: plan.task, error: catalogError?.message || 'unknown'
          });
        }
      }

      for (;;) {
        // The cheapest usable candidate at this level, else lower levels (downgrade).
        let spec = null; let at = level; const why = [];
        for (let l = level; l >= plan.floor && !spec; l--) {
          const candidates = [];
          // A malformed or empty per-level route must not silently produce an empty
          // candidate set. Fall back to the configured tier model at the first
          // attempted level; it still passes the same eligibility and blocker checks.
          const tierCandidates = Array.isArray(r.levels?.[l]) && r.levels[l].length
            ? r.levels[l]
            : (l === level && config.ai.tiers?.[plan.tier] ? [config.ai.tiers[plan.tier]] : []);
          // New live-listed text models become eligible fallbacks at the selected
          // level. They remain subject to tier ceiling, privacy, and retry limits.
          const configuredOpenRouterIds = new Set((tierCandidates || [])
            .filter((candidate) => candidate.provider === 'openrouter')
            .map((candidate) => candidate.model));
          const dynamicOpenRouterCandidates = liveOpenRouterModels
            .filter((model) => !configuredOpenRouterIds.has(model))
            .map((model) => ({ provider: 'openrouter', model, effort: null }));
          // Try live-discovered candidates before the static shortlist so
          // bounded retries do not starve newly listed models behind stale IDs.
          // Task prioritization still orders the full eligible candidate set.
          const configuredFreeProviderCandidates = plan.tier === 'nasrinai' && plan.paidQuick !== true
            ? (config.ai.freeProviders || [])
              .filter((p) => p.id !== 'openrouter' && Array.isArray(p.freeModels) && p.freeModels.includes(p.model))
              .flatMap((p) => (r.freeModels?.[p.id] || []).map((model) => ({ provider: p.id, model, effort: null })))
            : [];
          const baseCandidates = [...dynamicOpenRouterCandidates, ...tierCandidates, ...configuredFreeProviderCandidates];
          // Luna is added only where OpenRouter is already part of this level's
          // routes, so a deployment without OpenRouter keeps its own providers.
          const expandedTierCandidates = [...baseCandidates,
            ...((heavyQuickTask || plan.movoScoped === true) && baseCandidates.some((candidate) => candidate.provider === 'openrouter')
              ? [{ provider: 'openrouter', model: 'openai/gpt-6-luna', effort: null }] : [])];
          // Enforce plan eligibility before ranking or trying any candidate.
          // Guest/free Quick may use any explicitly free OpenRouter model; GPT-6
          // Luna is the sole paid-model escape hatch and is attempted only after
          // every eligible free candidate has failed. Paid subscriptions (including separately paid Quick)
          // must never consume OpenRouter's free endpoints, even for simple chat.
          const freeQuick = plan.tier === 'nasrinai' && plan.paidQuick !== true;
          const paidQuick = plan.tier === 'nasrinai' && plan.paidQuick === true;
          // Enforce the OpenRouter free-only pool whenever an OpenRouter route is
          // configured for this level, even if the legacy quickNemotronOnly flag
          // is stale/false. Environments without OpenRouter retain their configured
          // provider routing rather than being forced into an empty allowlist.
          const strictQuickFree = freeQuick && (
            r.quickNemotronOnly
            || expandedTierCandidates.some((candidate) => candidate.provider === 'openrouter')
          );
          const eligibleCandidates = expandedTierCandidates.filter((candidate) => {
            // MOVO: only the approved GPT-6 Luna route, whatever the caller's plan.
            if (plan.movoScoped === true) {
              return candidate.provider === 'openrouter' && candidate.model === 'openai/gpt-6-luna'
                && isOpenRouterChatCandidateEligible({ modelId: candidate.model, tier: 'nasrinai', paidQuick: false, task: plan.task, verifiedIds: liveOpenRouterModels });
            }
            if (candidate.provider !== 'openrouter') return !strictQuickFree
              || (r.freeModels?.[candidate.provider] || []).includes(candidate.model);
            // Preserve the existing legacy/dynamic chat route policy, while
            // enforcing the approved registry for any model ID it recognizes.
            // Specialized endpoints and inferred IDs never enter chat completion.
            return isOpenRouterChatCandidateEligible({
              modelId: candidate.model,
              tier: plan.tier,
              paidQuick: plan.paidQuick,
              task: plan.task,
              verifiedIds: liveOpenRouterModels
            }) && (
              (strictQuickFree && (QUICK_FREE_OPENROUTER_CHAT_IDS.has(candidate.model) || candidate.model === 'openai/gpt-6-luna'))
              || (freeQuick && !strictQuickFree)
              || (paidQuick && !/:free$/i.test(candidate.model) && candidate.model !== 'openai/gpt-6-luna')
              || (!freeQuick && !paidQuick)
            );
          });
          if (strictQuickFree) {
            const eligibleFreeKeys = eligibleCandidates
              .filter((candidate) => candidate.provider !== 'openrouter'
                ? (r.freeModels?.[candidate.provider] || []).includes(candidate.model)
                : /:free$/i.test(candidate.model) || candidate.model === 'openai/gpt-6-luna')
              .map((candidate) => candidate.provider + ':' + candidate.model);
            quickFreePoolSize = Math.max(quickFreePoolSize, new Set(eligibleFreeKeys).size);
          }
          const lunaCandidate = heavyQuickTask ? eligibleCandidates.find((candidate) => candidate.provider === 'openrouter' && candidate.model === 'openai/gpt-6-luna') : null;
          if (lunaCandidate && !quickLunaFallback) quickLunaFallback = { spec: lunaCandidate, level: l };
          const routableCandidates = heavyQuickTask && !plan.lunaPrimary
            ? eligibleCandidates.filter((candidate) => !(candidate.provider === 'openrouter' && candidate.model === 'openai/gpt-6-luna'))
            : eligibleCandidates;
          const prioritized = prioritizeOpenRouterCandidates(plan.task, routableCandidates);
          const directFreeCandidates = prioritized.filter((candidate) => candidate.provider !== 'openrouter'
            && (r.freeModels?.[candidate.provider] || []).includes(candidate.model));
          const openRouterFreeCandidates = prioritized.filter((candidate) => candidate.provider === 'openrouter' && /:free$/i.test(candidate.model));
          const paidQuickCostOrder = ['deepseek/deepseek-v4.1-flash', 'deepseek/deepseek-v4.1-flash-1017', 'deepseek/deepseek-v4-flash-0731', 'z-ai/glm-5.3-flash', 'xiaomi/mimo-v2.6-flash', 'qwen/qwen3.8-flash', 'inclusionai/ling-3.1-flash', 'qwen/qwen3.8-27b', 'anthropic/claude-haiku-5.5', 'xiaomi/mimo-v2.6-pro'];
          const paidQuickCandidates = prioritized.filter((candidate) => candidate.provider === 'openrouter' && !/:free$/i.test(candidate.model) && candidate.model !== 'openai/gpt-6-luna').sort((a, b) => {
            const ai = paidQuickCostOrder.indexOf(a.model); const bi = paidQuickCostOrder.indexOf(b.model);
            return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
          });
          const lunaFirst = plan.lunaPrimary
            ? prioritized.filter((candidate) => candidate.provider === 'openrouter' && candidate.model === 'openai/gpt-6-luna')
            : [];
          const ordered = strictQuickFree
            ? [
                ...lunaFirst,
                ...openRouterFreeCandidates,
                ...directFreeCandidates
              ]
            : paidQuick
              ? paidQuickCandidates
              : prioritized;
          const openRouterCandidates = ordered.filter((candidate) => candidate.provider === 'openrouter');
          const otherCandidates = strictQuickFree
            ? ordered.filter((candidate) => candidate.provider !== 'openrouter' && (r.freeModels?.[candidate.provider] || []).includes(candidate.model))
            : ordered.filter((candidate) => candidate.provider !== 'openrouter');

          // Intent is classified and the tier's level ceiling is applied before
          // this point. Within that permitted level, configured OpenRouter models
          // are always attempted first. The dedicated Max/Ultra coding lane is a
          // fallback after OpenRouter, but before generic non-OpenRouter candidates.
          if (strictQuickFree) {
            // After repeated definite 404/429 failures across OpenRouter free
            // models, prefer already-allowlisted independent free providers.
            // Do not expand the tier's model permissions or disable remaining
            // OpenRouter options if those independent routes also fail.
            if (confirmedQuickOpenRouterFailures.size >= 2 || failedQuickOpenRouterModels.size >= 3) candidates.push(...otherCandidates);
            // Heavy, scraping, web and file requests start with Luna, then the free pool.
            if (plan.lunaPrimary) candidates.push(...openRouterCandidates.filter((candidate) => candidate.model === 'openai/gpt-6-luna'));
            candidates.push(...openRouterCandidates.filter((candidate) => /:free$/i.test(candidate.model)));
            if (confirmedQuickOpenRouterFailures.size < 2 && failedQuickOpenRouterModels.size < 3) candidates.push(...otherCandidates);
          } else if (paidQuick) {
            candidates.push(...openRouterCandidates.filter((candidate) => !/:free$/i.test(candidate.model) && candidate.model !== 'openai/gpt-6-luna'));
          } else {
            candidates.push(...openRouterCandidates);
          }
          if ((plan.task === 'coding' || plan.task === 'debugging') && l === level) {
            const codingSpec = plan.tier === 'ultra' && l >= 4
              ? (r.coding?.ultraDeep || r.coding?.ultra)
              : r.coding?.[plan.tier];
            if (!(r.quickNemotronOnly && plan.tier === 'nasrinai') && codingSpec && !candidates.some((candidate) =>
              candidate.provider === codingSpec.provider && candidate.model === codingSpec.model && candidate.effort === codingSpec.effort)) {
              candidates.push(codingSpec);
            }
          }
          candidates.push(...otherCandidates);
          // In non-OpenRouter test/local configurations, preserve a usable
          // tier-model fallback if all configured level candidates were filtered
          // out. Do not use this escape hatch for free Quick with OpenRouter,
          // where the free-model allowlist must remain authoritative.
          if (!candidates.length && !r.quickNemotronOnly) {
            const fallbackTier = config.ai.tiers?.[plan.tier] || config.ai.tiers?.nasrinai;
            if (fallbackTier) candidates.push(fallbackTier);
          }
          // MOVO server-to-server requests use only the approved route: direct
          // OpenAI first, then GPT-6 Luna through OpenRouter if OpenAI is
          // unavailable. Never another provider or model for financial context;
          // if both fail, fail closed and let MOVO show a retry.
          if (plan.movoScoped === true) {
            candidates.length = 0;
            candidates.push(...(config.ai.movoRoute || []).filter((candidate) => candidate.provider !== 'openrouter'
              || isOpenRouterChatCandidateEligible({ modelId: candidate.model, tier: 'nasrinai', paidQuick: false, task: plan.task, verifiedIds: liveOpenRouterModels })));
          }
          for (const s of candidates) {
            const k = `${s.provider}:${s.model}:${s.effort}`;
            if (tried.has(k)) continue;
            if (unavailableGateways.has(s.provider)) {
              why.push(`${s.provider} (gateway unavailable for this reply)`);
              continue;
            }
            const cooldownUntil = failureCooldowns.get(k) || 0;
            if (cooldownUntil > now() && !ignoreCooldowns) { why.push(`${s.provider}:${s.model} (temporarily cooling down after a provider outage)`); continue; }
            if (cooldownUntil) failureCooldowns.delete(k);
            if (excluded.has(`${s.provider}:${s.model}`)) { why.push(`${s.provider}:${s.model} (already used in this planning council)`); continue; }
            const b = blocker(s, {
              sensitive: plan.sensitive, attachments, inputTokens, level: l, left, minOut: minTokens,
              reqToolsCount: Array.isArray(req.tools) ? req.tools.length : 0, tier: plan.tier, task: plan.task
            });
            if (b) { why.push(`${s.provider}:${s.model} (${b})`); continue; }
            spec = s; at = l;
            // Optional server-side diagnostic only. Never dispatch another model,
            // change the selected spec, or pass prompt/account data to the observer.
            if (shadow && typeof shadow.onDecision === 'function' && !req.signal?.aborted
                && !plan.sensitive && !plan.movoScoped && ['max', 'ultra'].includes(plan.tier)
                && attachments.length === 0 && !req.tools?.length) {
              try {
                const eligible = candidates.filter(candidate => {
                  const key = `${candidate.provider}:${candidate.model}:${candidate.effort}`;
                  return !tried.has(key) && !unavailableGateways.has(candidate.provider)
                    && (ignoreCooldowns || (failureCooldowns.get(key) || 0) <= now())
                    && !excluded.has(`${candidate.provider}:${candidate.model}`)
                    && !blocker(candidate, { sensitive: plan.sensitive, attachments,
                      inputTokens, level: l, left, minOut: minTokens, reqToolsCount: 0,
                      tier: plan.tier, task: plan.task });
                }).map(({provider, model, effort}) => ({provider, model, effort: effort ?? null}));
                const selected = {provider:s.provider,model:s.model,effort:s.effort ?? null};
                const decision = rankShadow({eligible,selected,reports:shadow.reports,
                  publicKey:shadow.publicKey,profile:shadow.profile,revision:shadow.revision,
                  task:plan.task,tier:plan.tier,paidQuick:plan.paidQuick===true,now:now()});
                // An asynchronous observer must not block or reject the generation.
                Promise.resolve(shadow.onDecision({selected,decision,level:l})).catch(()=>{});
              } catch { /* shadow diagnostics fail closed */ }
            }
            break;
          }
        }
        // Free Quick may use GPT-6 Luna only after every eligible free candidate across the allowed levels failed.
        if (!spec && quickLunaFallback && !tried.has('openrouter:openai/gpt-6-luna:null')) {
          const candidate = quickLunaFallback.spec;
          const cooldownUntil = failureCooldowns.get('openrouter:openai/gpt-6-luna:null') || 0;
          const b = blocker(candidate, {
            sensitive: plan.sensitive, attachments, inputTokens, level: quickLunaFallback.level, left,
            minOut: minTokens, reqToolsCount: Array.isArray(req.tools) ? req.tools.length : 0,
            tier: plan.tier, task: plan.task
          });
          if (!unavailableGateways.has(candidate.provider) && !b && (cooldownUntil <= now() || ignoreCooldowns) && !excluded.has('openrouter:openai/gpt-6-luna')) {
            spec = candidate;
            at = quickLunaFallback.level;
          }
        }
        // No other model left after a brief outage: the same one once more,
        // after a short wait (bounded by MAX_RETRIES).
        if (!spec && lastFailed && !unavailableGateways.has(lastFailed.spec.provider) && !sameRetried && calls <= r.maxRetries) {
          sameRetried = true;
          spec = lastFailed.spec; at = lastFailed.level;
          logger.info('retrying the same model once', { provider: spec.provider, waitMs: retryWaitMs });
          await sleep(retryWaitMs);
        }
        // Nothing is usable only because earlier failures put every model on cooldown:
        // one brief outage must not lock people out for minutes, so try them anyway.
        if (!spec && !ignoreCooldowns && why.some((w) => /cooling down/.test(w))) {
          ignoreCooldowns = true;
          logger.info('all candidates cooling down; trying them anyway');
          continue;
        }
        if (!spec && lastEmpty) return lastEmpty;
        // Every eligible model was tried: report the real provider failure, not a generic one.
        if (!spec && lastError) throw Object.assign(lastError, { level });
        if (!spec) {
          logger.warn('no model can take this request', { level, reasons: why });
          if (why.length && why.every((w) => /cannot (read|see)/.test(w))) {
            throw new HttpError(400, 'attachment_unsupported', 'NasrinAI cannot read that kind of file right now. Try another file, or remove it.');
          }
          throw new HttpError(503, 'budget_reached',
            why.some((w) => /budget|limit|unknown/.test(w))
              ? 'NasrinAI has reached its spending limit for now. Please try again later.'
              : 'NasrinAI cannot answer this right now. Please try again in a moment.', { retryAfter: 600 });
        }
        if (at < level) logger.info('downgraded to a compatible configured route', { from: level, to: at });

        const started = now();
        const configuredMaxTokens = Number.isSafeInteger(r.maxTokens?.[at]) ? r.maxTokens[at] : 0;
        const normalMaxTokens = Math.max(configuredMaxTokens, plan.lunaPrimary ? plan.maxTokens : 0, minTokens);
        const callMaxTokens = Number.isSafeInteger(requestedMaxTokens) && requestedMaxTokens > 0
          ? (normalMaxTokens > 0 ? Math.min(normalMaxTokens, requestedMaxTokens) : requestedMaxTokens)
          : normalMaxTokens;
        let reservation = null;
        let result;
        try {
          reservation = reserveTokens
            ? await reserveTokens({ inputTokens, maxTokens: callMaxTokens, spec, request: req })
            : null;
          const generationRequest = { ...req, spendHooks, spendTier: plan.tier, task: plan.task, route: spec, sensitive: plan.sensitive === true,
            ...(Number.isSafeInteger(callMaxTokens) && callMaxTokens > 0 ? { maxTokens: callMaxTokens } : {}) };
          result = await provider.generate({ ...generationRequest,
            disableFallback: r.quickNemotronOnly === true && plan.tier === 'nasrinai' && plan.paidQuick !== true });
          if (reservation && settleTokens) {
            const hasUsage = Number.isFinite(result.inputTokens) && Number.isFinite(result.outputTokens);
            const actual = hasUsage && result.fallback !== true
              ? Math.max(0, Math.round(result.inputTokens) + Math.round(result.outputTokens))
              : reservation.reservedTokens;
            await settleTokens(reservation, actual);
          }
          const configuredSpecs = [
            ...Object.values(r.levels || {}).flat(),
            ...Object.values(r.coding || {}),
            ...Object.values(config.ai.tiers || {}),
            ...(r.safeFallbacks || [])
          ].filter(Boolean);
          const matchedSpec = result.model
            ? configuredSpecs.find((candidate) => candidate.model === result.model
              && (!result.provider || result.provider === candidate.provider || result.provider === 'fake'))
            : null;
          const actualSpec = matchedSpec || (result.provider && result.provider !== 'fake' && result.model
            ? { ...spec, provider: result.provider, model: result.model, effort: result.effort ?? spec.effort }
            : spec);
          const cachedTokens = Number(result.cachedTokens) || 0;
          const costUsd = Number.isFinite(result.actualCostUsd) && result.actualCostUsd >= 0
            ? result.actualCostUsd
            : Number.isFinite(result.costUsd) && result.costUsd >= 0
              ? result.costUsd
              : null;
          const text = String(result.text || '').trim();
          const asksTools = Array.isArray(result.toolCalls) && result.toolCalls.length > 0;
          const valid = asksTools || (text.length > 0 && !(result.finishReason === 'length' && text.length < 40));
          if (valid) return { result, spec: actualSpec, level: at, escalated: escalations > 0, costUsd, cachedTokens, reservationId: reservation?.id || null, spendReservationId: result.spendReservationId || null };
          await onFailure({ spec: actualSpec, level: at, result, costUsd, latencyMs: now() - started, outcome: 'rejected_output', escalated: escalations > 0, reservationId: reservation?.id || null, spendReservationId: result.spendReservationId || null });
          // Escalate one level when the answer was empty or cut off.
          if (escalations >= r.maxEscalations || at >= plan.ceiling || left.unknown) {
            const giveUp = { result, spec: actualSpec, level: at, escalated: escalations > 0, costUsd, cachedTokens, reservationId: reservation?.id || null };
            // An empty answer is usually a one-off from that model: ask the next one before giving up.
            if (!left.unknown && emptyFailovers < 2) {
              emptyFailovers += 1;
              lastEmpty = giveUp;
              tried.add(`${spec.provider}:${spec.model}:${spec.effort}`);
              tried.add(`${actualSpec.provider}:${actualSpec.model}:${actualSpec.effort}`);
              logger.info('empty answer; trying the next model', { provider: actualSpec.provider });
              level = at;
              continue;
            }
            return giveUp;
          }
          escalations += 1;
          level = at + 1;
          left = { usd: Infinity, limitedBy: null, unknown: false };
          logger.info('escalating', { from: at, to: level, reason: text ? 'cut off' : 'empty answer' });
        } catch (err) {
          // If the provider threw after invocation, its actual consumption may be
          // unknown. Keep the full reservation charged rather than grant free retries.
          if (reservation && !result && settleTokens) await settleTokens(reservation, err?.providerNotCalled ? 0 : reservation.reservedTokens);
          if (reservation && err && typeof err === 'object') err.reservationId = reservation.id;
          if (!(err instanceof ProviderError) || !FAILOVER.has(err.kind)) throw Object.assign(err, { level: at });
          lastError = err;
          // The router may have failed over to another provider before it gave
          // up. Those calls count against MAX_RETRIES too (1 call + MAX_RETRIES
          // more), and none of those models is tried again as a candidate.
          const attempts = err.attempts?.length ? err.attempts : [{ provider: spec.provider, model: spec.model, effort: spec.effort }];
          // Auth failures generally affect the gateway account. A 402 can be
          // model-specific ("no credits on this route"), so require two distinct
          // models with the same failure class before treating it as shared.
          // Do not combine a 503 on one model with a 402 on another.
          const upstreamStatus = Number.isInteger(err.status) ? err.status : null;
          const failureClass = [401, 403].includes(upstreamStatus) ? 'auth'
            : upstreamStatus === 402 ? 'payment'
              : upstreamStatus === 429 ? 'rate_limit'
                : upstreamStatus !== null && upstreamStatus >= 500 ? 'server' : null;
          // A 429 from OpenRouter's :free variants is the free tier's own limit (per model or
          // per day); it says nothing about paid routes. Counting it as a gateway outage skipped
          // the designed GPT-6 Luna fallback for free Quick (production, 2026-12-04).
          const freeTierLimit = failureClass === 'rate_limit'
            && attempts.every((a) => /:free$/i.test(a.model || ''));
          if (failureClass && !freeTierLimit && spec.provider === 'openrouter'
            && attempts.every((a) => a.provider === spec.provider)) {
            const gatewayKey = spec.provider + ':' + failureClass;
            const models = gatewayFailureModels.get(gatewayKey) || new Set();
            models.add(spec.model);
            gatewayFailureModels.set(gatewayKey, models);
            if (failureClass === 'auth' || models.size >= 2) {
              unavailableGateways.add(spec.provider);
              logger.warn('AI gateway unavailable this turn; skipping its remaining models', {
                provider: spec.provider, kind: err.kind, status: upstreamStatus
              });
            }
          }
          if (failureCooldownMs > 0) {
            const until = now() + (err.kind === 'config' ? CONFIG_COOLDOWN_MS : Math.min(300_000, Math.max(1_000, failureCooldownMs)));
            for (const attempt of attempts) {
              const failedKey = `${attempt.provider}:${attempt.model}:${attempt.effort ?? spec.effort}`;
              failureCooldowns.set(failedKey, until);
            }
          }
          calls += attempts.length;
          if (plan.tier === 'nasrinai' && plan.paidQuick !== true
            && !plan.movoScoped && spec.provider === 'openrouter'
            && ([404, 429].includes(upstreamStatus)
              || (upstreamStatus === null && RETRYABLE.has(err.kind)))) {
            for (const attempt of attempts) {
              if (attempt.provider !== 'openrouter' || !/:free$/i.test(attempt.model || '')) continue;
              failedQuickOpenRouterModels.add(attempt.model);
              if ([404, 429].includes(upstreamStatus)) confirmedQuickOpenRouterFailures.add(attempt.model);
            }
          }
          // The real Quick/guest candidate pool includes live-discovered,
          // separately allowlisted direct free providers. Counting only the
          // static ROUTE_LEVEL_n entries can exhaust retries on stale OpenRouter
          // models before reaching a healthy direct provider. Use the *eligible*
          // distinct pool size, still capped at 24 attempts and the shared
          // failover deadline. Paid plans keep the operator's normal retry cap.
          const quickOpenRouterAttemptLimit = plan.tier === 'nasrinai'
            && plan.paidQuick !== true && quickFreePoolSize > 0
            ? Math.max(failoverLimit, Math.min(24, quickFreePoolSize))
            : failoverLimit;
          if (calls > quickOpenRouterAttemptLimit || now() - runStarted > failoverBudgetMs) throw Object.assign(err, { level: at });
          // Failover: same level, next candidate (privacy and budget rules still apply).
          tried.add(`${spec.provider}:${spec.model}:${spec.effort}`);
          for (const a of attempts) tried.add(`${a.provider}:${a.model}:${a.effort}`);
          // If the router already used another provider, do not retry the same routed request again.
          // A refused request ('config') will not succeed on the same model: never retry it there.
          lastFailed = err.kind !== 'config' && attempts.every((a) => a.provider === spec.provider) ? { spec, level: at } : null;
          await onFailure({ spec, level: at, error: err, latencyMs: now() - started, outcome: err.kind === 'timeout' ? 'timeout' : 'provider_error', reservationId: reservation?.id || null, spendReservationId: err.spendReservationId || null });
          logger.warn('model failed, trying the next one', { kind: err.kind, provider: spec.provider, status: Number.isInteger(err.status) ? err.status : null });
          level = at;
        }
      }
    }
  };
}