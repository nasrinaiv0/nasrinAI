// Reads settings from environment variables once, at start-up.
// Invalid or missing values stop the server in production instead of failing later.

import { parseKey as parseConnectorKey } from './connectors/secret.js';
import { FREE_LLM_CATALOG } from './ai/free-provider-catalog.js';
import { isIP } from 'node:net';

export class ConfigError extends Error {}

// Reasoning efforts OpenAI models accept (each model supports a subset).
const EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];

function toInt(name, value, fallback, min, max) {
  if (value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ConfigError(`${name}: expected an integer between ${min} and ${max}`);
  }
  return n;
}

// A USD amount from Vercel: blank = null; otherwise a number from 0.000001 to 100000.
function toUsd(name, value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const n = Number(String(value).trim());
  if (!Number.isFinite(n) || n < 0.000001 || n > 100000) throw new ConfigError(`${name}: expected a USD amount from 0.000001 to 100000`);
  return n;
}

function cleanOrigin(name, value) {
  if (!value) return '';
  try {
    const u = new URL(String(value).trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
    return u.origin;
  } catch {
    throw new ConfigError(`${name}: not a valid URL`);
  }
}

// What a Supabase key is, without trusting its label: legacy keys are JWTs
// with a role claim; new keys start with sb_publishable_ or sb_secret_.
export function supabaseKeyKind(key) {
  const k = String(key || '');
  if (k.startsWith('sb_secret_')) return 'secret';
  if (k.startsWith('sb_publishable_')) return 'public';
  try {
    const role = JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString('utf8')).role;
    if (role === 'service_role') return 'secret';
    if (role === 'anon') return 'public';
  } catch { /* not a JWT */ }
  return 'unknown';
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

// Where NasrinAI's own model runs (AI_PROVIDER=local). Checked strictly:
// the URL and its credential travel with every message.
function localSettings(env, isProduction, auto = false) {
  let url;
  try {
    url = new URL(String(env.LOCAL_AI_URL || '').trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
  } catch {
    throw new ConfigError('LOCAL_AI_URL: the model server address, for example http://127.0.0.1:11434/v1');
  }
  if (url.username || url.password) throw new ConfigError('LOCAL_AI_URL: put credentials in LOCAL_AI_KEY, not in the URL');
  if (url.search || url.hash) throw new ConfigError('LOCAL_AI_URL: no ? or # parts');
  const model = String(env.LOCAL_AI_MODEL || '').trim();
  if (!model) throw new ConfigError('AI_PROVIDER=local needs LOCAL_AI_MODEL, for example llama3.1:8b');
  const apiKey = String(env.LOCAL_AI_KEY || '').trim();
  const accessClientId = String(env.LOCAL_AI_ACCESS_CLIENT_ID || '').trim();
  const accessClientSecret = String(env.LOCAL_AI_ACCESS_CLIENT_SECRET || '').trim();
  if (Boolean(accessClientId) !== Boolean(accessClientSecret)) {
    throw new ConfigError('set LOCAL_AI_ACCESS_CLIENT_ID and LOCAL_AI_ACCESS_CLIENT_SECRET together');
  }
  const onThisMachine = LOOPBACK.has(url.hostname);
  if (isProduction && !onThisMachine) {
    if (url.protocol !== 'https:') throw new ConfigError('LOCAL_AI_URL: use https:// when the model server is on another machine');
    if (!apiKey && !accessClientId) {
      throw new ConfigError('LOCAL_AI_URL is on another machine: set LOCAL_AI_KEY or the LOCAL_AI_ACCESS_* token so only NasrinAI can use it');
    }
  }
  const vision = String(env.LOCAL_AI_VISION ?? 'false').toLowerCase();
  if (!['true', 'false'].includes(vision)) throw new ConfigError('LOCAL_AI_VISION: true or false');
  return Object.freeze({
    url: url.href.replace(/\/+$/, ''),
    model,
    apiKey,
    accessClientId,
    accessClientSecret,
    vision: vision === 'true',
    // In auto mode the local model must answer soon enough to leave time for
    // the fallback within Vercel's 120 seconds.
    timeoutMs: toInt('LOCAL_AI_TIMEOUT_SECONDS', env.LOCAL_AI_TIMEOUT_SECONDS, auto ? 40 : 100, 10, auto ? 60 : 115) * 1000
  });
}

function normalizeOwnerIp(value) {
  const ip = String(value || '').trim().replace(/^::ffff:/, '');
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) === 6) {
    try { return new URL('http://[' + ip + ']/').hostname.slice(1, -1).toLowerCase(); } catch { return null; }
  }
  return null;
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  // Paid-plan quotas are deployment policy, not code defaults. In production,
  // require explicit values so a missing Vercel variable cannot silently lower
  // Ultra (or accidentally disable a paid-plan quota with zero).
  if (isProduction && String(env.PLANS_ENABLED ?? 'true').toLowerCase() !== 'false') {
    const quotaNames = ['PRO_WEEKLY_TOKEN_LIMIT', 'MAX_WEEKLY_TOKEN_LIMIT', 'ULTRA_WEEKLY_TOKEN_LIMIT'];
    const missingQuotas = quotaNames.filter((name) => env[name] === undefined || String(env[name]).trim() === '');
    if (missingQuotas.length) throw new ConfigError('missing required production quota settings: ' + missingQuotas.join(', '));
    for (const name of quotaNames) {
      const value = Number(env[name]);
      if (!Number.isSafeInteger(value) || value < 1 || value > 100000000) {
        throw new ConfigError(name + ': set a whole number from 1 to 100000000 in Vercel');
      }
    }
  }

  const supabaseUrl = cleanOrigin('SUPABASE_URL', env.SUPABASE_URL);
  const supabasePublishableKey = String(env.SUPABASE_PUBLISHABLE_KEY || '').trim();
  const supabaseSecretKey = String(env.SUPABASE_SECRET_KEY || '').trim();
  const guestSecret = String(env.GUEST_SESSION_SECRET || '');

  if (isProduction) {
    const missing = ['SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'GUEST_SESSION_SECRET']
      .filter((k) => !env[k]);
    if (missing.length) throw new ConfigError('missing: ' + missing.join(', '));
  }
  if (guestSecret && guestSecret.length < 32) {
    throw new ConfigError('GUEST_SESSION_SECRET: use at least 32 random characters');
  }
  const retentionCronSecret = String(env.CRON_SECRET || '').trim();
  const ownerDiagnosticsToken = String(env.OWNER_DIAGNOSTICS_TOKEN || '').trim();
  if (ownerDiagnosticsToken && ownerDiagnosticsToken.length < 32) {
    throw new ConfigError('OWNER_DIAGNOSTICS_TOKEN: use at least 32 random characters');
  }
  if (isProduction && !retentionCronSecret) throw new ConfigError('CRON_SECRET is required in production for scheduled retention cleanup');
  if (retentionCronSecret && retentionCronSecret.length < 32) throw new ConfigError('CRON_SECRET: use at least 32 random characters');
  if (supabasePublishableKey && (supabasePublishableKey === supabaseSecretKey || supabaseKeyKind(supabasePublishableKey) === 'secret')) {
    throw new ConfigError('SUPABASE_PUBLISHABLE_KEY holds a secret key; put the publishable key there');
  }
  if (supabaseSecretKey && supabaseKeyKind(supabaseSecretKey) === 'public') {
    throw new ConfigError('SUPABASE_SECRET_KEY holds the public key; put the secret key there');
  }
  if (Boolean(supabaseUrl) !== Boolean(supabaseSecretKey)) {
    throw new ConfigError('set SUPABASE_URL and SUPABASE_SECRET_KEY together');
  }

  // Production defaults to Auto when provider credentials exist; local/test
  // environments without an explicit mode remain safely disabled.
  const hasConfiguredProviderKey = [env.OPENAI_API_KEY, env.GEMINI_API_KEY, env.ANTHROPIC_API_KEY, env.OPENROUTER_API_KEY]
    .some((key) => String(key || '').trim());
  const aiProvider = String(env.AI_PROVIDER || (isProduction && hasConfiguredProviderKey ? 'auto' : 'none')).trim().toLowerCase();
  // GPT (openai), LOCAL (local) or AUTO (auto: own model first, GPT when it
  // is down or a tier asks for GPT).
  if (!['none', 'openai', 'gemini', 'claude', 'openrouter', 'local', 'auto', 'fake'].includes(aiProvider)) throw new ConfigError('AI_PROVIDER: use none, openai, gemini, claude, openrouter, local, auto or fake');
  if (aiProvider === 'fake' && isProduction) throw new ConfigError('AI_PROVIDER=fake is not allowed in production');
  if ((aiProvider === 'openai' || aiProvider === 'auto') && !env.OPENAI_API_KEY && aiProvider === 'openai') throw new ConfigError(`AI_PROVIDER=${aiProvider} needs OPENAI_API_KEY`);
  if (aiProvider === 'gemini' && !env.GEMINI_API_KEY) throw new ConfigError('AI_PROVIDER=gemini needs GEMINI_API_KEY');
  if (aiProvider === 'claude' && !env.ANTHROPIC_API_KEY) throw new ConfigError('AI_PROVIDER=claude needs ANTHROPIC_API_KEY');
  if (aiProvider === 'openrouter' && !env.OPENROUTER_API_KEY) throw new ConfigError('AI_PROVIDER=openrouter needs OPENROUTER_API_KEY');
  const local = aiProvider === 'local' ? localSettings(env, isProduction, false) : (aiProvider === 'auto' && env.LOCAL_AI_URL && env.LOCAL_AI_MODEL ? localSettings(env, isProduction, true) : null);
  // Which providers tiers may name, and the one an unprefixed tier uses.
  const providerKeys = { openai: ['openai'], gemini: ['gemini'], claude: ['anthropic'], openrouter: ['openrouter'], local: ['local'], auto: [], fake: ['fake'], none: ['openai'] }[aiProvider].slice();
  if (local && aiProvider === 'auto' && !providerKeys.includes('local')) providerKeys.push('local');
  const anthropicKey = String(env.ANTHROPIC_API_KEY || '').trim();
  if (anthropicKey && aiProvider !== 'fake' && aiProvider !== 'none' && !providerKeys.includes('anthropic')) providerKeys.push('anthropic');
  // Gemini (OpenAI-compatible endpoint) joins any mode when its key is set.
  const geminiKey = String(env.GEMINI_API_KEY || '').trim();
  if (geminiKey && aiProvider !== 'fake' && !providerKeys.includes('gemini')) providerKeys.push('gemini');
  if (env.OPENAI_API_KEY && aiProvider !== 'fake' && aiProvider !== 'none' && !providerKeys.includes('openai')) providerKeys.push('openai');
  const openrouterApiKey = String(env.OPENROUTER_API_KEY || '').trim();
  if (openrouterApiKey && aiProvider !== 'fake' && aiProvider !== 'none' && !providerKeys.includes('openrouter')) providerKeys.push('openrouter');
  if (aiProvider === 'auto' && ![env.OPENAI_API_KEY, geminiKey, anthropicKey, openrouterApiKey].some((key) => String(key || '').trim())) throw new ConfigError('AI_PROVIDER=auto needs at least one external provider key: OPENAI_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENROUTER_API_KEY');
  // Optional APIs from awesome-freellm-apis. Model IDs are pinned explicitly;
  // free-model allowlists are separate because a provider may also expose paid models.
  const freeProviderSettings = FREE_LLM_CATALOG.filter((p) => ['openai-compatible', 'cloudflare-workers-ai', 'cohere-v2'].includes(p.adapter)).map((p) => {
    const apiKey = String(env[p.env + '_API_KEY'] || '').trim();
    const model = String(env[p.env + '_MODEL'] || p.defaultModel || '').trim();
    // Catalogued free models are defaults, not quota guarantees. Operators can
    // override them explicitly when a provider changes its free model lineup.
    const configuredFreeModels = String(env[p.env + '_FREE_MODELS'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    const freeModels = configuredFreeModels.length ? configuredFreeModels : [...(p.freeModels || [])];
    return { id: p.id, env: p.env, adapter: p.adapter, apiKey, model, baseUrl: p.baseUrl, accountId: String(env.CLOUDFLARE_ACCOUNT_ID || '').trim(), freeModels, models: p.models || null, trainsOnData: true, vision: false, tools: false };
  }).filter((p) => p.apiKey && p.model && aiProvider !== 'fake' && (p.adapter !== 'cloudflare-workers-ai' || p.accountId));
  for (const p of freeProviderSettings) if (!providerKeys.includes(p.id) && aiProvider !== 'fake') providerKeys.push(p.id);
  const defaultKey = { openai: 'openai', gemini: 'gemini', claude: 'anthropic', openrouter: 'openrouter', local: 'local', auto: (env.OPENAI_API_KEY ? 'openai' : geminiKey ? 'gemini' : anthropicKey ? 'anthropic' : local ? 'local' : openrouterApiKey ? 'openrouter' : 'openai'), fake: 'fake', none: 'openai' }[aiProvider];
  let temperature = null;
  if (env.OPENAI_TEMPERATURE !== undefined && env.OPENAI_TEMPERATURE !== '') {
    temperature = Number(env.OPENAI_TEMPERATURE);
    if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) throw new ConfigError('OPENAI_TEMPERATURE: a number from 0 to 2');
  }
  const redact = String(env.REDACT_FOR_EXTERNAL_AI ?? 'true').toLowerCase();
  if (!['true', 'false'].includes(redact)) throw new ConfigError('REDACT_FOR_EXTERNAL_AI: true or false');
  // NasrinAI tiers: what people pick in the chat. Each maps to a provider and
  // a real model. "local:" or "openai:" in front picks the provider (needed in
  // auto mode for local models); otherwise the mode's default is used.
  //   openai models:  "gpt-5", optionally with a reasoning effort: "gpt-5:high"
  //   local models:   the server's own names: "llama3.1:8b", "org/model"
  // Empty turns a tier off.
  const openaiSpec = (name, raw) => {
    const [model, effort, extra] = raw.split(':');
    if (extra !== undefined || !/^[A-Za-z0-9._-]{1,80}$/.test(model)) throw new ConfigError(`${name}: use a model name, optionally :low, :medium or :high`);
    if (effort !== undefined && !EFFORTS.includes(effort)) throw new ConfigError(`${name}: effort must be one of ${EFFORTS.join(', ')}`);
    return Object.freeze({ provider: 'openai', model, effort: effort || null });
  };
  const tierSpec = (name, value) => {
    let raw = String(value ?? '').trim();
    if (!raw) return null;
    let key = defaultKey;
    const prefixed = /^([a-z][a-z0-9-]*):(.+)$/.exec(raw);
    if (prefixed && providerKeys.includes(prefixed[1]) && aiProvider !== 'fake') {
      key = prefixed[1];
      raw = prefixed[2];
      if (!providerKeys.includes(key)) throw new ConfigError(`${name}: "${key}:" is not available (${key === 'gemini' ? 'set GEMINI_API_KEY' : `needs AI_PROVIDER=${key} or auto`})`);
    }
    if (key === 'openai') return openaiSpec(name, raw);
    if (!/^[A-Za-z0-9@._/-]{1,160}(:[A-Za-z0-9._-]{1,60})?$/.test(raw)) throw new ConfigError(`${name}: not a valid model name`);
    return Object.freeze({ provider: key, model: raw, effort: null });
  };
  // Defaults: OpenAI models; with a local server, only NasrinAI (its model)
  // until the owner names a model for the others; in auto, NasrinAI is the
  // local model and Pro, Max, Ultra are GPT.
  const tiers = Object.freeze(aiProvider === 'local' ? {
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI || local.model),
    pro: tierSpec('TIER_PRO', env.TIER_PRO),
    max: tierSpec('TIER_MAX', env.TIER_MAX),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA)
  } : aiProvider === 'auto' ? {
    // Auto prefers configured direct providers; OpenRouter is a gateway/fallback,
    // not the default route simply because its key is present.
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI || (local ? 'local:' + local.model : env.OPENAI_API_KEY ? 'openai:gpt-4o-mini' : geminiKey ? 'gemini:gemini-3.1-flash-lite' : openrouterApiKey ? 'openrouter:openai/gpt-6-luna' : anthropicKey ? 'anthropic:claude-haiku-5-5' : 'gpt-4o-mini')),
    pro: tierSpec('TIER_PRO', env.TIER_PRO ?? (env.OPENAI_API_KEY ? 'openai:gpt-5-mini' : geminiKey ? 'gemini:gemini-3.1-flash-lite' : local ? 'local:' + local.model : openrouterApiKey ? 'openrouter:openai/gpt-6-luna' : anthropicKey ? 'anthropic:claude-haiku-5-5' : 'gpt-5-mini')),
    max: tierSpec('TIER_MAX', env.TIER_MAX ?? (env.OPENAI_API_KEY ? 'openai:gpt-5' : geminiKey ? 'gemini:gemini-3.1-pro' : local ? 'local:' + local.model : openrouterApiKey ? 'openrouter:openai/gpt-6-sol' : anthropicKey ? 'anthropic:claude-sonnet-5-5' : 'gpt-5')),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA ?? (env.OPENAI_API_KEY ? 'openai:gpt-5:high' : geminiKey ? 'gemini:gemini-3.1-pro' : local ? 'local:' + local.model : openrouterApiKey ? 'openrouter:openai/gpt-6.1-sol' : anthropicKey ? 'anthropic:claude-sonnet-5-5' : 'gpt-5:high'))
  } : aiProvider === 'gemini' ? {
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI ?? 'gemini:gemini-3.1-flash-lite'),
    pro: tierSpec('TIER_PRO', env.TIER_PRO ?? 'gemini:gemini-3.1-flash-lite'),
    max: tierSpec('TIER_MAX', env.TIER_MAX ?? 'gemini:gemini-3.1-pro'),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA ?? 'gemini:gemini-3.1-pro')
  } : aiProvider === 'claude' ? {
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI ?? 'anthropic:claude-haiku-5-5'),
    pro: tierSpec('TIER_PRO', env.TIER_PRO ?? 'anthropic:claude-sonnet-5-5'),
    max: tierSpec('TIER_MAX', env.TIER_MAX ?? 'anthropic:claude-sonnet-5-5'),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA ?? 'anthropic:claude-opus-5-5')
  } : aiProvider === 'openrouter' ? {
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI ?? 'openai/gpt-6-luna'),
    pro: tierSpec('TIER_PRO', env.TIER_PRO ?? 'openai/gpt-6-luna'),
    max: tierSpec('TIER_MAX', env.TIER_MAX ?? 'openai/gpt-6-sol'),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA ?? 'openai/gpt-6.1-sol')
  } : {
    nasrinai: tierSpec('TIER_NASRINAI', env.TIER_NASRINAI ?? env.OPENAI_MODEL ?? 'gpt-4o-mini'),
    pro: tierSpec('TIER_PRO', env.TIER_PRO ?? 'gpt-5-mini'),
    max: tierSpec('TIER_MAX', env.TIER_MAX ?? 'gpt-5'),
    ultra: tierSpec('TIER_ULTRA', env.TIER_ULTRA ?? 'gpt-5:high')
  });
  if (!tiers.nasrinai) throw new ConfigError('TIER_NASRINAI: the default tier needs a model');
  // Provider failover: Gemini/OpenAI are the general-purpose pool. Claude is
  // deliberately excluded here; it is only a coding specialist for Max/Ultra.
  // If Claude coding is unavailable, the normal GPT pool remains the fallback.
  // AI_FALLBACK=none disables cross-provider failover.
  // Provider failover is separate from tier routing. "auto" tries configured
  // paid/general-purpose providers first, then explicitly allowlisted free-tier
  // providers as emergency-only fallbacks. A provider failure never changes the
  // user's selected tier; the router picks the best available model for the same route level.
  const hasExternalFailover = providerKeys.some((p) => ['gemini', 'openai', 'anthropic'].includes(p)) || freeProviderSettings.some((p) => p.freeModels.length > 0);
  const fallbackMode = String(env.AI_FALLBACK ?? (aiProvider === 'openrouter' || aiProvider === 'auto' || hasExternalFailover ? 'auto' : 'none')).trim().toLowerCase();
  if (!['auto', 'free', 'openai', 'gemini', 'claude', 'anthropic', 'none'].includes(fallbackMode)) {
    throw new ConfigError('AI_FALLBACK: use auto, free, openai, gemini, claude, anthropic or none');
  }
  // These direct APIs are reserved for Quick Free text routing only. They must
  // not become generic failover providers for paid tiers.
  const QUICK_FREE_DIRECT_PROVIDER_IDS = new Set([
    'groq', 'cerebras', 'cloudflare-workers-ai', 'mistral', 'nvidia-nim'
  ]);
  const freeFallbackPriority = ['cerebras', 'cloudflare-workers-ai', 'groq', 'mistral', 'nvidia-nim', 'openrouter'];
  const eligibleFreeProviderIds = freeProviderSettings
    .filter((p) => (QUICK_FREE_DIRECT_PROVIDER_IDS.has(p.id) || p.id === 'openrouter') && p.freeModels.includes(p.model))
    .map((p) => p.id);
  const freeFallbackProviders = [
    ...freeFallbackPriority.filter((id) => eligibleFreeProviderIds.includes(id)),
    ...eligibleFreeProviderIds.filter((id) => !freeFallbackPriority.includes(id))
  ];
  const fallbackProviders = fallbackMode === 'auto'
    ? ['gemini', 'openai', 'anthropic',
      ...(providerKeys.includes('openrouter') && providerKeys.some((p) => ['openai', 'gemini'].includes(p)) ? ['openrouter'] : [])]
      .filter((p, i, all) => providerKeys.includes(p) && all.indexOf(p) === i)
    : fallbackMode === 'free'
      ? freeFallbackProviders.filter((p) => providerKeys.includes(p))
      : fallbackMode === 'none' ? [] : [fallbackMode === 'claude' ? 'anthropic' : fallbackMode];
  for (const provider of fallbackProviders) {
    if (!providerKeys.includes(provider)) {
      throw new ConfigError('AI_FALLBACK=' + provider + ' needs its provider credentials/configuration');
    }
  }
  const fallback = Object.freeze({
    mode: fallbackMode,
    providers: Object.freeze(fallbackProviders)
  });

  // Smart routing classifies intent and selects a compatible model from configured
  // candidates. Provider billing owns model cost; ROUTE_LEVEL_n lists candidates in order of preference,
  // comma-separated, as provider:model[:effort]. Model ids live only here.
  const routingMode = String(env.ROUTING ?? (['openai', 'gemini', 'claude', 'openrouter', 'local', 'auto'].includes(aiProvider) || Boolean(geminiKey) || Boolean(anthropicKey) ? 'smart' : 'fixed')).trim().toLowerCase();
  if (!['smart', 'fixed'].includes(routingMode)) throw new ConfigError('ROUTING: smart or fixed');
  const has = (k) => providerKeys.includes(k) && (k !== 'openai' || Boolean(env.OPENAI_API_KEY)) && (k !== 'openrouter' || Boolean(openrouterApiKey));
  // Last-resort compatible model choices for when custom ROUTE_LEVEL_n and TIER_* routes fail.
  const safeFallbacks = Object.freeze([
    ...(has('local') && local ? [{ provider: 'local', model: local.model, effort: null }] : []),
    ...(has('gemini') ? [{ provider: 'gemini', model: 'gemini-3.1-flash-lite', effort: null }] : []),
    ...(has('openai') ? [{ provider: 'openai', model: 'gpt-4o-mini', effort: null }] : [])
  ].map((s) => Object.freeze(s)));
  // Guest/free Quick prefers explicitly free OpenRouter models, then separately configured
  // free-provider allowlists, and keeps GPT-6 Luna as the final emergency fallback.
  // Never use openrouter/free, which does not guarantee a model family.
  const nemotronDefaults = has('openrouter') ? [
    // Keep Guest/Quick Free on the configured NasrinAI chat-capable free catalog.
    'openrouter:nvidia/nemotron-3.5-lightning:free',
    'openrouter:nvidia/nemotron-3.5-super-vl:free',
    'openrouter:nvidia/nemotron-3-super-120b-a12b:free',
    'openrouter:nvidia/nemotron-3-ultra-550b-a55b:free',
    'openrouter:nvidia/nemotron-3.5-content-safety:free',
    'openrouter:google/gemma-4-26b-a4b-it:free',
    'openrouter:google/gemma-4-31b-it:free'
  ] : [];
  // Operators may add any OpenRouter model currently marked explicitly free
  // in the provider catalog without code changes. Ignore non-free IDs so this
  // configuration cannot turn Guest/Quick into a paid route.
  const configuredOpenRouterFreeModels = has('openrouter')
    ? String(env.OPENROUTER_FREE_MODELS || '')
      .split(/[;,\n]/)
      .map((value) => value.trim())
      .filter((value) => /^[a-z0-9._-]+\/[a-z0-9._-]+:free$/i.test(value))
      .map((model) => 'openrouter:' + model)
    : [];
  const quickFreeDefaults = [...new Set([...nemotronDefaults, ...configuredOpenRouterFreeModels])];
  // OpenRouter chat candidates are real routing candidates, not catalog-only metadata.
  const openRouterProCandidates = has('openrouter') ? [
    'openrouter:deepseek/deepseek-v4.1-flash',
    'openrouter:deepseek/deepseek-v4.1-flash-1017',
    'openrouter:deepseek/deepseek-v4-flash-0731',
    'openrouter:deepseek/deepseek-v4-flash-vision-exp',
    'openrouter:z-ai/glm-5.3-flash',
    'openrouter:xiaomi/mimo-v2.6-flash',
    'openrouter:openai/gpt-6-luna',
    'openrouter:anthropic/claude-haiku-5.5',
    'openrouter:qwen/qwen3.8-flash',
    'openrouter:qwen/qwen3.8-27b',
    'openrouter:inclusionai/ling-3.1-flash'
  ] : [];
  const openRouterMaxCandidates = has('openrouter') ? [
    'openrouter:xiaomi/mimo-v2.6-pro',
    'openrouter:openai/gpt-6-luna-pro',
    ...openRouterProCandidates
  ] : [];
  const defaultsByLevel = {
    // Auto prefers direct providers on normal routes. Quick/free eligibility is
    // enforced by policy; direct free allowlists precede OpenRouter free models.
    1: aiProvider === 'auto'
      ? [has('local') && local ? 'local:' + local.model : '', has('openai') ? 'openai:gpt-5.4-nano' : '', has('gemini') ? 'gemini:gemini-3.1-flash-lite' : '', ...quickFreeDefaults, ...openRouterProCandidates.filter((candidate) => !candidate.endsWith('openai/gpt-6-luna')), has('openrouter') ? 'openrouter:openai/gpt-6-luna' : '']
      : quickFreeDefaults.length ? [...quickFreeDefaults, ...openRouterProCandidates.filter((candidate) => !candidate.endsWith('openai/gpt-6-luna')), ...(has('openrouter') ? ['openrouter:openai/gpt-6-luna'] : [])] : [has('local') && local ? 'local:' + local.model : '', has('gemini') ? 'gemini:gemini-3.1-flash-lite' : '', aiProvider === 'claude' && has('anthropic') ? 'anthropic:claude-haiku-5-5' : '', has('openai') ? 'openai:gpt-5.4-nano' : ''],
    2: aiProvider === 'auto'
      ? [has('openai') ? 'openai:gpt-5.4-mini:low' : '', has('gemini') ? 'gemini:gemini-3.1-flash-lite' : '', has('local') && local ? 'local:' + local.model : '', ...openRouterProCandidates]
      : [has('openrouter') ? 'openrouter:' + tiers.pro.model : '', ...openRouterProCandidates, has('local') && local ? 'local:' + local.model : '', has('openai') ? 'openai:gpt-5.4-mini:low' : '', has('gemini') ? 'gemini:gemini-3.1-flash-lite' : '', aiProvider === 'claude' && has('anthropic') ? 'anthropic:claude-haiku-5-5' : ''],
    3: aiProvider === 'auto'
      ? [has('openai') ? 'openai:gpt-5.4:medium' : '', has('gemini') ? 'gemini:gemini-3.1-pro' : '', has('local') && local ? 'local:' + local.model : '', ...openRouterMaxCandidates]
      : [has('openrouter') ? 'openrouter:' + tiers.max.model : '', ...openRouterMaxCandidates, has('local') && local ? 'local:' + local.model : '', has('openai') ? 'openai:gpt-5.4:medium' : '', aiProvider === 'claude' && has('anthropic') ? 'anthropic:claude-sonnet-5-5' : ''],
    4: aiProvider === 'auto'
      ? [has('openai') ? 'openai:gpt-5.4:high' : '', has('gemini') ? 'gemini:gemini-3.1-pro' : '', has('local') && local ? 'local:' + local.model : '', ...openRouterMaxCandidates]
      : [has('openrouter') ? 'openrouter:' + tiers.ultra.model : '', ...openRouterMaxCandidates, has('local') && local ? 'local:' + local.model : '', has('openai') ? 'openai:gpt-5.4:high' : '', aiProvider === 'claude' && has('anthropic') ? 'anthropic:claude-sonnet-5-5' : ''],
    5: aiProvider === 'auto'
      ? [has('openai') ? 'openai:gpt-5.4:high' : '', has('gemini') ? 'gemini:gemini-3.1-pro' : '', has('local') && local ? 'local:' + local.model : '', ...openRouterMaxCandidates]
      : [has('openrouter') ? 'openrouter:' + tiers.ultra.model : '', ...openRouterMaxCandidates, has('local') && local ? 'local:' + local.model : '', has('openai') ? 'openai:gpt-5.4:high' : '']
  };
  const levels = {};
  for (let n = 1; n <= 5; n++) {
    const raw = env['ROUTE_LEVEL_' + n];
    const list = raw !== undefined && String(raw).trim() !== '' ? String(raw).split(',') : defaultsByLevel[n];
    const parsed = list.map((x) => x.trim()).filter(Boolean).map((x) => tierSpec('ROUTE_LEVEL_' + n, x));
    const normalCandidates = parsed.filter((spec) => !freeProviderSettings.some((p) => p.id === spec.provider && p.freeModels.includes(spec.model)));
    // In auto mode, intent classification always checks OpenRouter's
    // level-appropriate model first, even when ROUTE_LEVEL_n is customized.
    // In auto mode, put the configured OpenRouter tier model first for intent
    // scanning. Quick/guest policy filters this to the Nemotron allowlist later.
    const openRouterFirst = aiProvider === 'openrouter' && has('openrouter')
      ? [Object.freeze({ provider: 'openrouter', model: n === 1 ? tiers.nasrinai.model : n === 2 ? tiers.pro.model : n === 3 ? tiers.max.model : tiers.ultra.model, effort: null })]
      : [];
    const combined = [...openRouterFirst, ...normalCandidates.filter((candidate) => !openRouterFirst.some((first) => first.provider === candidate.provider && first.model === candidate.model))];
    levels[n] = Object.freeze(combined);
    // A level with nothing configured uses the level below it.
    if (!levels[n].length && n > 1) levels[n] = levels[n - 1];
  }
  if (routingMode === 'smart' && !levels[1].length) throw new ConfigError('ROUTING=smart needs at least one model for ROUTE_LEVEL_1');

  // Coding specialists are explicit, tier-scoped routes. In Auto mode, prefer
  // direct Anthropic coding models when configured; use OpenRouter as the
  // specialist fallback. Explicit OpenRouter mode retains its pinned behavior.
  const codingModel = (name, value, fallback, allowedModels) => {
    const raw = value === undefined || String(value).trim() === '' ? fallback : String(value).trim();
    if (!raw) return null;
    const spec = tierSpec(name, raw);
    if (spec.provider === 'openrouter') {
      if (!has('openrouter')) throw new ConfigError(`${name}: needs OPENROUTER_API_KEY`);
      if (!allowedModels.includes(spec.model)) throw new ConfigError(`${name}: model is not allowed for this coding tier`);
      return spec;
    }
    if (spec.provider === 'anthropic') {
      if (!has('anthropic')) throw new ConfigError(`${name}: needs ANTHROPIC_API_KEY`);
      if (!/^claude-(sonnet|opus)-/.test(spec.model)) throw new ConfigError(`${name}: expected an approved Claude coding model`);
      return spec;
    }
    throw new ConfigError(`${name}: use an approved openrouter:openai/gpt-6-sol or openrouter:openai/gpt-6.1-sol model (or an approved anthropic:claude-... fallback)`);
  };
  const codingOpenRouter = has('openrouter') && (aiProvider !== 'auto' || !has('anthropic'));
  const codingAnthropic = has('anthropic');
  const codingFallback = (openrouterModel, anthropicModel) => codingOpenRouter
    ? `openrouter:${openrouterModel}`
    : codingAnthropic ? `anthropic:${anthropicModel}` : '';
  const coding = Object.freeze({
    max: codingModel('CODING_MAX_MODEL', env.CODING_MAX_MODEL,
      codingFallback('openai/gpt-6-sol', 'claude-sonnet-5-5'), ['openai/gpt-6-sol']),
    ultra: codingModel('CODING_ULTRA_MODEL', env.CODING_ULTRA_MODEL,
      codingFallback('openai/gpt-6.1-sol', 'claude-sonnet-5-5'), ['openai/gpt-6.1-sol']),
    ultraDeep: codingModel('CODING_ULTRA_DEEP_MODEL', env.CODING_ULTRA_DEEP_MODEL,
      codingFallback('openai/gpt-6.1-sol', 'claude-opus-5-5'), ['openai/gpt-6.1-sol'])
  });
  // Which levels each tier may use: [lowest, highest]. Powerful levels must be
  // earned by the message; the tier only sets how high it may go.
  const range = (name, value, fallbackRange) => {
    const v = String(value ?? fallbackRange).trim();
    const m = /^([1-5])-([1-5])$/.exec(v);
    if (!m || Number(m[1]) > Number(m[2])) throw new ConfigError(`${name}: use a range like 1-3`);
    return Object.freeze([Number(m[1]), Number(m[2])]);
  };
  // USD spend limits for model calls (Vercel). Production must set all three
  // period limits: a missing value is never read as unlimited. The per-request
  // ceiling is on unless AI_BUDGET_REQUEST_LIMIT_ENABLED=false, and switching it
  // off never switches off the daily, weekly or monthly limits.
  const budgetDaily = toUsd('AI_BUDGET_DAILY_USD', env.AI_BUDGET_DAILY_USD);
  const budgetWeekly = toUsd('AI_BUDGET_WEEKLY_USD', env.AI_BUDGET_WEEKLY_USD);
  const budgetMonthly = toUsd('AI_BUDGET_MONTHLY_USD', env.AI_BUDGET_MONTHLY_USD);
  const requestLimitFlag = String(env.AI_BUDGET_REQUEST_LIMIT_ENABLED ?? 'true').trim().toLowerCase();
  if (!['true', 'false'].includes(requestLimitFlag)) throw new ConfigError('AI_BUDGET_REQUEST_LIMIT_ENABLED: use true or false');
  const budgetRequestLimitEnabled = requestLimitFlag === 'true';
  const budgetMaxRequest = toUsd('AI_BUDGET_MAX_REQUEST_USD', env.AI_BUDGET_MAX_REQUEST_USD);
  const budgetReserve = toUsd('AI_BUDGET_RESERVE_USD', env.AI_BUDGET_RESERVE_USD) ?? 0.05;
  if (isProduction) {
    const missingBudget = [['AI_BUDGET_DAILY_USD', budgetDaily], ['AI_BUDGET_WEEKLY_USD', budgetWeekly], ['AI_BUDGET_MONTHLY_USD', budgetMonthly]]
      .filter(([, v]) => v === null).map(([n]) => n);
    if (budgetRequestLimitEnabled && budgetMaxRequest === null) missingBudget.push('AI_BUDGET_MAX_REQUEST_USD (or AI_BUDGET_REQUEST_LIMIT_ENABLED=false)');
    if (missingBudget.length) throw new ConfigError('missing required production USD budget settings: ' + missingBudget.join(', '));
  }
  if (budgetRequestLimitEnabled && budgetMaxRequest !== null && budgetReserve > budgetMaxRequest) {
    throw new ConfigError('AI_BUDGET_RESERVE_USD must not exceed AI_BUDGET_MAX_REQUEST_USD');
  }
  const budget = Object.freeze({
    enforced: [budgetDaily, budgetWeekly, budgetMonthly].some((v) => v !== null) || (budgetRequestLimitEnabled && budgetMaxRequest !== null),
    dailyUsd: budgetDaily, weeklyUsd: budgetWeekly, monthlyUsd: budgetMonthly,
    requestLimitEnabled: budgetRequestLimitEnabled,
    maxRequestUsd: budgetRequestLimitEnabled ? budgetMaxRequest : null,
    reserveUsd: budgetReserve
  });

  const routing = Object.freeze({
    mode: routingMode,
    budget,
    quickNemotronOnly: has('openrouter'),
    // Cost-optimized coding pipeline is opt-in and remains OFF until Preview validation.
    costOptimizedCodingEnabled: String(env.CODING_PIPELINE_ENABLED ?? 'false').trim().toLowerCase() === 'true',
    codingPipeline: Object.freeze({
      maxStageCalls: toInt('CODING_PIPELINE_MAX_STAGE_CALLS', env.CODING_PIPELINE_MAX_STAGE_CALLS, 5, 4, 5),
      contextChars: toInt('CODING_PIPELINE_CONTEXT_CHARS', env.CODING_PIPELINE_CONTEXT_CHARS, 24000, 2000, 100000),
      reviewTokens: toInt('CODING_PIPELINE_REVIEW_MAX_TOKENS', env.CODING_PIPELINE_REVIEW_MAX_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      enablePremiumReview: String(env.CODING_PIPELINE_PREMIUM_REVIEW ?? 'true').trim().toLowerCase() === 'true',
      premiumReviewMinComplexity: toInt('CODING_PIPELINE_PREMIUM_REVIEW_MIN_COMPLEXITY', env.CODING_PIPELINE_PREMIUM_REVIEW_MIN_COMPLEXITY, 4, 1, 5)
    }),
    planningCouncilEnabled: String(env.PLANNING_COUNCIL_ENABLED ?? 'false').trim().toLowerCase() === 'true',
    planningCouncil: Object.freeze({
      maxCalls: toInt('PLANNING_COUNCIL_MAX_CALLS', env.PLANNING_COUNCIL_MAX_CALLS, 2, 1, 3),
      maxTokensPerCall: toInt('PLANNING_COUNCIL_MAX_TOKENS_PER_CALL', env.PLANNING_COUNCIL_MAX_TOKENS_PER_CALL, 0, 0, Number.MAX_SAFE_INTEGER),
      contextChars: toInt('PLANNING_COUNCIL_CONTEXT_CHARS', env.PLANNING_COUNCIL_CONTEXT_CHARS, 9000, 2000, 50000),
      outputChars: toInt('PLANNING_COUNCIL_OUTPUT_CHARS', env.PLANNING_COUNCIL_OUTPUT_CHARS, 0, 0, Number.MAX_SAFE_INTEGER)
    }),
    levels: Object.freeze(levels),
    freeModels: Object.freeze(Object.fromEntries(freeProviderSettings
      .filter((p) => QUICK_FREE_DIRECT_PROVIDER_IDS.has(p.id) || p.id === 'openrouter')
      .map((p) => [p.id, p.freeModels]))),
    coding,
    safeFallbacks,
    tierRange: Object.freeze({
      nasrinai: range('ROUTE_RANGE_NASRINAI', env.ROUTE_RANGE_NASRINAI, '1-2'),
      pro: range('ROUTE_RANGE_PRO', env.ROUTE_RANGE_PRO, '1-3'),
      max: range('ROUTE_RANGE_MAX', env.ROUTE_RANGE_MAX, '1-4'),
      ultra: range('ROUTE_RANGE_ULTRA', env.ROUTE_RANGE_ULTRA, '1-5')
    }),
    // Reply and history budgets are operator-controlled through Vercel.
    // Reply tokens: 0 = no application cap (the model's own output limit and the
    // plan's token quotas still apply). History: 0 = use AI_HISTORY_CHARS.
    historyChars: Object.freeze({
      1: toInt('ROUTE_LEVEL_1_HISTORY_CHARS', env.ROUTE_LEVEL_1_HISTORY_CHARS, 0, 0, 1_000_000),
      2: toInt('ROUTE_LEVEL_2_HISTORY_CHARS', env.ROUTE_LEVEL_2_HISTORY_CHARS, 0, 0, 1_000_000),
      3: toInt('ROUTE_LEVEL_3_HISTORY_CHARS', env.ROUTE_LEVEL_3_HISTORY_CHARS, 0, 0, 1_000_000),
      4: toInt('ROUTE_LEVEL_4_HISTORY_CHARS', env.ROUTE_LEVEL_4_HISTORY_CHARS, 0, 0, 1_000_000),
      5: toInt('ROUTE_LEVEL_5_HISTORY_CHARS', env.ROUTE_LEVEL_5_HISTORY_CHARS, 0, 0, 1_000_000)
    }),
    maxTokens: Object.freeze({
      1: toInt('ROUTE_LEVEL_1_MAX_REPLY_TOKENS', env.ROUTE_LEVEL_1_MAX_REPLY_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      2: toInt('ROUTE_LEVEL_2_MAX_REPLY_TOKENS', env.ROUTE_LEVEL_2_MAX_REPLY_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      3: toInt('ROUTE_LEVEL_3_MAX_REPLY_TOKENS', env.ROUTE_LEVEL_3_MAX_REPLY_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      4: toInt('ROUTE_LEVEL_4_MAX_REPLY_TOKENS', env.ROUTE_LEVEL_4_MAX_REPLY_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      5: toInt('ROUTE_LEVEL_5_MAX_REPLY_TOKENS', env.ROUTE_LEVEL_5_MAX_REPLY_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER)
    }),
    maxEscalations: toInt('MAX_ESCALATION_DEPTH', env.MAX_ESCALATION_DEPTH, 1, 0, 3),
    maxRetries: toInt('MAX_RETRIES', env.MAX_RETRIES, 1, 0, 3),
    // Failover keeps trying other eligible models up to this many failed calls, within a time budget.
    maxFailovers: toInt('ROUTE_MAX_FAILOVERS', env.ROUTE_MAX_FAILOVERS, 6, 0, 12),
    failoverBudgetMs: toInt('ROUTE_FAILOVER_BUDGET_MS', env.ROUTE_FAILOVER_BUDGET_MS, 60000, 5000, 120000),
    cacheMinutes: toInt('RESPONSE_CACHE_MINUTES', env.RESPONSE_CACHE_MINUTES, 360, 0, 10080),
    // Coding answers (including Claude's Max/Ultra coding lane) are remembered too, per person.
    cacheCoding: String(env.CACHE_CODING ?? 'true').toLowerCase() !== 'false',
    geminiFreeTier: String(env.GEMINI_FREE_TIER ?? 'true').toLowerCase() !== 'false',
  });
  const tierList = (name, value) => {
    const ids = String(value).split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    for (const id of ids) if (!(id in tiers)) throw new ConfigError(`${name}: use nasrinai, pro, max, ultra`);
    return Object.freeze([...new Set(ids)]);
  };
  const guestTiers = tierList('TIERS_GUEST', env.TIERS_GUEST ?? 'nasrinai');
  const userTiers = tierList('TIERS_USER', env.TIERS_USER ?? 'nasrinai,pro,max,ultra');
  // Sign-in on the chat page (Supabase Auth). Email codes are on whenever
  // Supabase is set up; Google only after it is configured in Supabase.
  // A mistake here turns that sign-in method off (and is logged) instead of
  // taking the whole site down: off is the safe state for an optional feature.
  const warnings = [];

  // OpenRouter web search uses the server-side OpenRouter key and provider billing.
  // It is independent of the selected chat provider and does not require Google credentials.
  // The Responses API server-side web-search tool requires a model with tool support.
  // OpenRouter's Auto router can return HTTP 400 for this tool path; use a verified
  // free model that advertises Responses API + tool support rather than silently
  // routing guest/Quick research through an arbitrary paid model.
  const WEB_SEARCH_DEFAULT = 'nvidia/nemotron-3-super-120b-a12b:free';
  function webSearchModel() {
    const set = String(env.OPENROUTER_WEB_SEARCH_MODEL ?? '').trim();
    if (env.OPENROUTER_WEB_SEARCH_MODEL !== undefined && !set) return '';
    if (!openrouterApiKey || aiProvider === 'fake' || aiProvider === 'none') return '';
    if (!set || set === 'openrouter/auto') return WEB_SEARCH_DEFAULT;
    return set;
  }
  // Read-aloud speed for both natural and phone voices (1 = normal).
  // Which engine reads replies aloud.
  const wantSpeech = String(env.SPEECH_PROVIDER || (openrouterApiKey && aiProvider !== 'fake' ? 'openrouter' : 'auto')).trim().toLowerCase();
  if (!['auto', 'openai', 'gemini', 'openrouter'].includes(wantSpeech)) throw new ConfigError('SPEECH_PROVIDER: use auto, openai, gemini or openrouter');
  const openaiSpeechOk = (aiProvider === 'openai' || aiProvider === 'auto') && Boolean(env.OPENAI_API_KEY);
  const geminiSpeechOk = Boolean(geminiKey) && aiProvider !== 'fake';
  const openrouterSpeechOk = Boolean(env.OPENROUTER_API_KEY) && aiProvider !== 'fake';
  if (wantSpeech === 'gemini' && !geminiSpeechOk) throw new ConfigError('SPEECH_PROVIDER=gemini needs GEMINI_API_KEY');
  if (wantSpeech === 'openai' && !openaiSpeechOk) throw new ConfigError('SPEECH_PROVIDER=openai needs AI_PROVIDER=openai or auto, and OPENAI_API_KEY');
  if (wantSpeech === 'openrouter' && !openrouterSpeechOk) throw new ConfigError('SPEECH_PROVIDER=openrouter needs OPENROUTER_API_KEY');
  if (wantSpeech === 'openrouter' && !String(env.OPENROUTER_TTS_MODEL || 'google/gemini-3.8-flash-lite-tts').trim()) throw new ConfigError('SPEECH_PROVIDER=openrouter needs OPENROUTER_TTS_MODEL set to a verified speech-output model ID');
  const speechProvider = wantSpeech !== 'auto' ? wantSpeech : openrouterSpeechOk ? 'openrouter' : openaiSpeechOk ? 'openai' : geminiSpeechOk ? 'gemini' : 'none';

  const SPEECH_RATE_DEFAULT = 1.15;
  let speechRate = SPEECH_RATE_DEFAULT;
  if (env.SPEECH_RATE !== undefined && String(env.SPEECH_RATE).trim() !== '') {
    const r = Number(String(env.SPEECH_RATE).trim());
    if (Number.isFinite(r) && r >= 0.5 && r <= 2) speechRate = Math.round(r * 100) / 100;
    else warnings.push(`SPEECH_RATE: use a number from 0.5 to 2, for example 1.2. Using ${SPEECH_RATE_DEFAULT}.`);
  }
  const softFlag = (name, value, fallback) => {
    const v = String(value ?? fallback).trim().toLowerCase();
    if (v === 'true' || v === 'false') return v === 'true';
    warnings.push(`${name}: use true or false. It is off until this is fixed.`);
    return false;
  };
  // Python AI functions (ADR-005, docs/python-ai.md): each area has its own opt-in flag and shares
  // PY_AI_URL (the reader's address; the others sit beside it under /api/py/) and PY_AI_SECRET.
  const pythonFunction = (flag, what, path) => {
    if (!softFlag(flag, env[flag], 'false')) return null;
    const secret = String(env.PY_AI_SECRET || '').trim();
    let url = '';
    try {
      const u = new URL(String(env.PY_AI_URL || '').trim());
      if (u.protocol === 'https:' && !u.username && !u.password) url = path ? new URL(path, u).href : u.href;
    } catch {}
    if (!url) { warnings.push(`PY_AI_URL: use the https address of the Python reader, for example https://nasrinai.com/api/py/read_link. The Python ${what} is off.`); return null; }
    if (secret.length < 32) { warnings.push(`PY_AI_SECRET: at least 32 characters (openssl rand -hex 32). The Python ${what} is off.`); return null; }
    return Object.freeze({ url, secret });
  };
  const pythonReader = pythonFunction('PY_LINK_READER', 'reader', '');
  const pythonCite = pythonFunction('PY_CITE', 'citation lookup', 'cite');
  const pythonPagePreviews = pythonFunction('PY_PAGE_PREVIEWS', 'page preview reader', '');
  // A bad optional limit falls back to its default with a warning instead of
  // taking the whole site down.
  const softInt = (name, value, fallback, min, max) => {
    try { return toInt(name, value, fallback, min, max); } catch {
      warnings.push(`${name}: use a whole number from ${min} to ${max}. Using ${fallback}.`);
      return fallback;
    }
  };
  // Security input bounds, set in Vercel. They always stay finite: an invalid
  // value (including 0) keeps the safe default with a warning, never unlimited.
  const jsonMaxBodyBytes = softInt('JSON_MAX_BODY_BYTES', env.JSON_MAX_BODY_BYTES, 16 * 1024, 1024, 1024 * 1024);
  const maxMessageChars = softInt('MESSAGE_MAX_CHARS', env.MESSAGE_MAX_CHARS, 4000, 100, 100000);
  // Anthropic requires a reply limit on every call; used when no route cap is set.
  const anthropicMaxTokens = softInt('ANTHROPIC_MAX_TOKENS', env.ANTHROPIC_MAX_TOKENS, 8192, 1, 1_000_000);
  const aiHistoryChars = softInt('AI_HISTORY_CHARS', env.AI_HISTORY_CHARS, 12000, 1000, 200000);
  const attachmentsMaxCount = softInt('ATTACHMENTS_MAX_COUNT', env.ATTACHMENTS_MAX_COUNT, 4, 0, 10);
  // Vercel accepts request bodies up to 4.5 MB; base64 adds a third.
  const attachmentsMaxMb = softInt('ATTACHMENTS_MAX_MB', env.ATTACHMENTS_MAX_MB, 3, 1, 3);
  // Direct uploads (docs/uploads.md): the browser sends photos and files
  // straight to a private Supabase Storage bucket with a one-time link, so they
  // are not held to Vercel's 4.5 MB request limit. Off until switched on.
  let uploadsEnabled = softFlag('UPLOADS_DIRECT', env.UPLOADS_DIRECT, 'false');
  if (uploadsEnabled && !(supabaseUrl && supabaseSecretKey)) {
    warnings.push('UPLOADS_DIRECT needs SUPABASE_URL and SUPABASE_SECRET_KEY. Direct uploads are off.');
    uploadsEnabled = false;
  }
  const uploadsMaxMb = softInt('UPLOADS_MAX_MB', env.UPLOADS_MAX_MB, 20, 1, 50);
  const uploadsPerHour = softInt('UPLOADS_PER_HOUR', env.UPLOADS_PER_HOUR, 60, 1, 1000);
  // Research agent (docs/research.md): reads public pages for a question and
  // keeps the facts it finds. Off until switched on.
  const researchEnabled = softFlag('RESEARCH_ENABLED', env.RESEARCH_ENABLED, 'false');
  const researchMaxPages = softInt('RESEARCH_MAX_PAGES', env.RESEARCH_MAX_PAGES, 3, 1, 5);
  const researchPerHour = softInt('RESEARCH_PER_HOUR', env.RESEARCH_PER_HOUR, 10, 1, 200);
  const turnstileSiteKey = String(env.TURNSTILE_SITE_KEY || '').trim();
  const turnstileSecretKey = String(env.TURNSTILE_SECRET_KEY || '').trim();
  if (Boolean(turnstileSiteKey) !== Boolean(turnstileSecretKey)) throw new ConfigError('set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY together');
  if (turnstileSiteKey.length > 256 || turnstileSecretKey.length > 4096) throw new ConfigError('Turnstile keys exceed the allowed length');

  const canSignIn = Boolean(supabaseUrl && supabasePublishableKey);
  const authEmail = canSignIn && softFlag('AUTH_EMAIL', env.AUTH_EMAIL, 'true');
  let authGoogle = softFlag('AUTH_GOOGLE', env.AUTH_GOOGLE, 'false');
  let publicUrl = '';
  // SITE_URL: Vercel treats names starting with PUBLIC_ as public and will not
  // store them as sensitive, so the setting is called SITE_URL. PUBLIC_URL
  // still works if it was set earlier.
  const siteUrl = env.SITE_URL || env.PUBLIC_URL;
  if (siteUrl) {
    try { publicUrl = cleanOrigin('SITE_URL', siteUrl); } catch { warnings.push('SITE_URL: not a valid address, for example https://nasrinai.com'); }
  }
  if (isProduction && publicUrl && !publicUrl.startsWith('https://')) {
    warnings.push('SITE_URL: use https://');
    publicUrl = '';
  }
  if (authGoogle && !canSignIn) {
    warnings.push('AUTH_GOOGLE needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Google sign-in is off.');
    authGoogle = false;
  }
  if (authGoogle && !publicUrl) {
    warnings.push('AUTH_GOOGLE needs SITE_URL, for example https://nasrinai.com. Google sign-in is off until it is set.');
    authGoogle = false;
  }

  // Picture routing by tier. Providers own image pricing and billing; this
  // config validates provider credentials and model IDs only. Legacy *_PRICE
  // environment variables are ignored and are not required to enable a route.
  const imageKeys = { gemini: geminiKey, openai: String(env.OPENAI_API_KEY || ''), openrouter: String(env.OPENROUTER_API_KEY || '') };
  const imageSlot = (prefix, d = {}) => {
    const named = String(env[prefix + '_PROVIDER'] || d.provider || '').trim().toLowerCase();
    const provider = named === 'google' ? 'gemini' : named;   // google = gemini
    // Provider overrides must carry a model for that same provider. Previously,
    // selecting e.g. openai while the default route was Gemini could silently
    // pair the OpenAI adapter with a Gemini model ID, making generation fail.
    const defaultModelByProvider = {
      gemini: String(env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image').trim(),
      openai: 'gpt-image-1',
      openrouter: 'openai/gpt-image-2'
    };
    const providerChanged = Boolean(named) && provider !== d.provider;
    const model = String(env[prefix + '_MODEL'] || (providerChanged ? defaultModelByProvider[provider] : d.model) || defaultModelByProvider[provider] || '').trim();
    if (!provider && !model) return null;
    const off = (why) => { warnings.push(`${prefix}: ${why} This picture route is off.`); return null; };
    if (!(provider in imageKeys)) return off('_PROVIDER must be google (gemini), openai or openrouter.');
    if (!imageKeys[provider]) return off(`needs ${provider === 'gemini' ? 'GEMINI_API_KEY' : provider === 'openrouter' ? 'OPENROUTER_API_KEY' : 'OPENAI_API_KEY'}.`);
    if (!(provider === 'openrouter' ? /^[a-z0-9][a-z0-9._-]{0,79}\/[a-z0-9][a-z0-9._:/-]{0,99}$/i.test(model) : /^[a-z0-9][a-z0-9.-]{1,79}$/i.test(model))) return off('_MODEL: use the exact model ID from the provider catalog.');
    if (provider === 'openai' && !/^gpt-image/.test(model)) return off('_MODEL: use the GPT Image model name from OpenAI, for example gpt-image-….');
    // Avoid a stale local image-model allowlist. The adapter verifies the model
    // against the live image catalog and validates task-specific capabilities.
    // OpenAI's quality setting controls image output quality (default high).
    const quality = String(env[prefix + '_QUALITY'] || '').trim().toLowerCase() || null;
    if (quality && (provider !== 'openai' || !['low', 'medium', 'high', 'xhigh', 'max', 'auto'].includes(quality))) return off('_QUALITY: low, medium, high, xhigh, max or auto (OpenAI only).');
    return Object.freeze({ provider, model, ...(quality ? { quality } : {}) });
  };
  const imageTiers = {};
  // A configured provider key is sufficient to enable image routing. Never
  // require a locally verified price: providers own model availability and
  // billing. OpenRouter resolves this preferred ID against its live image
  // catalog and may select another compatible image model when it is retired.
  const defaultImageRoute = geminiKey
    ? { provider: 'gemini', model: env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image' }
    : openrouterApiKey
      ? { provider: 'openrouter', model: 'openai/gpt-image-2' }
      : env.OPENAI_API_KEY
        ? { provider: 'openai', model: 'gpt-image-1' }
        : {};
  const defaultImageFallback = defaultImageRoute.provider === 'gemini'
    ? (openrouterApiKey ? { provider: 'openrouter', model: 'openai/gpt-image-2' } : env.OPENAI_API_KEY ? { provider: 'openai', model: 'gpt-image-1' } : {})
    : defaultImageRoute.provider === 'openrouter'
      ? (env.OPENAI_API_KEY ? { provider: 'openai', model: 'gpt-image-1' } : geminiKey ? { provider: 'gemini', model: env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image' } : {})
      : defaultImageRoute.provider === 'openai' && geminiKey
        ? { provider: 'gemini', model: env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image' }
        : {};
  for (const n of [1, 2, 3, 4]) {
    // Quick's image lane is intentionally paid even when Quick text chat is
    // free-only. Prefer OpenRouter's low-cost GPT Image 2 for tier 1, with
    // Flare as a same-modality, speed-oriented paid fallback. This is isolated
    // to tier 1 so higher-quality tiers retain their own route configuration.
    const tierDefaultImageRoute = n === 1 && openrouterApiKey
      ? { provider: 'openrouter', model: 'openai/gpt-image-2' }
      : defaultImageRoute;
    const tierDefaultImageFallback = n === 1 && openrouterApiKey
      ? { provider: 'openrouter', model: 'openai/gpt-image-2.5-flare' }
      : defaultImageFallback;
    const primary = imageSlot(`IMAGE_TIER_${n}_PRIMARY`, tierDefaultImageRoute);
    const legacy = n === 1 && env.IMAGE_FALLBACK_MODEL
      ? { provider: 'openai', model: env.IMAGE_FALLBACK_MODEL } : tierDefaultImageFallback;
    const fallback = imageSlot(`IMAGE_TIER_${n}_FALLBACK`, legacy);
    if (primary) imageTiers[n] = Object.freeze({ primary, fallback });
    else if (fallback) warnings.push(`IMAGE_TIER_${n}_FALLBACK is set without a primary. Tier ${n} pictures are off.`);
  }

  // Connectors (Phase 6): the key that encrypts businesses' API credentials.
  // 32 bytes as 64 hex characters or base64 (e.g. `openssl rand -hex 32`).
  let connectorKey = null;
  if (String(env.CONNECTOR_SECRET_KEY || '').trim()) {
    connectorKey = parseConnectorKey(env.CONNECTOR_SECRET_KEY);
    if (!connectorKey) warnings.push('CONNECTOR_SECRET_KEY: 64 hex characters (openssl rand -hex 32). Connectors with a key are off.');
  }

  // Facebook Messenger (Phase 6): one NasrinAI Meta app for every business
  // Page. On with the app secret, a verify token and CONNECTOR_SECRET_KEY
  // (Page tokens are stored encrypted with it).
  let facebook = null;
  const fbSecret = String(env.FACEBOOK_APP_SECRET || '').trim();
  const fbVerify = String(env.FACEBOOK_VERIFY_TOKEN || '').trim();
  const fbVersion = String(env.FACEBOOK_GRAPH_VERSION || '').trim();
  if (fbSecret || fbVerify) {
    if (!/^[0-9a-f]{32}$/i.test(fbSecret)) warnings.push('FACEBOOK_APP_SECRET: the 32-character App Secret from the Meta app (App settings > Basic). Messenger is off.');
    else if (fbVerify.length < 16 || fbVerify.length > 200) warnings.push('FACEBOOK_VERIFY_TOKEN: a random text of 16 or more characters, the same as in the Meta webhook setup. Messenger is off.');
    else if (fbVersion && !/^v\d{1,3}\.\d$/.test(fbVersion)) warnings.push('FACEBOOK_GRAPH_VERSION: like v23.0 (from the Meta app dashboard). Messenger is off.');
    else if (!connectorKey) warnings.push('Messenger needs CONNECTOR_SECRET_KEY (Page tokens are stored encrypted). Messenger is off.');
    else facebook = Object.freeze({ appSecret: fbSecret, verifyToken: fbVerify, graphVersion: fbVersion || null });
  }

  // GitHub (coding chat): one NasrinAI GitHub App. People install it on the
  // repositories they choose and authorize it (user access tokens). Tokens are
  // stored encrypted with CONNECTOR_SECRET_KEY. docs/github.md
  // GitHub for the coding chat (docs/github.md). githubOff says why it is off
  // (a short code, shown by /v1/status so the owner can check the settings).
  let github = null;
  let githubOff = 'not_set';
  const unquote = (v) => String(v || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  const ghId = unquote(env.GITHUB_APP_CLIENT_ID);
  const ghSecret = unquote(env.GITHUB_APP_CLIENT_SECRET);
  // The slug may be pasted as the whole public link (https://github.com/apps/<slug>) or with capitals.
  const ghSlug = unquote(env.GITHUB_APP_SLUG).replace(/^https?:\/\/github\.com\/apps\//i, '').replace(/\/+$/, '').toLowerCase();
  if (ghId || ghSecret) {
    if (!/^[A-Za-z0-9.]{8,40}$/.test(ghId)) { githubOff = 'client_id'; warnings.push('GITHUB_APP_CLIENT_ID: the Client ID from the GitHub App settings (starts with Iv). GitHub is off.'); }
    else if (ghSecret.length < 20 || ghSecret.length > 100 || /\s/.test(ghSecret)) { githubOff = 'client_secret'; warnings.push('GITHUB_APP_CLIENT_SECRET: a client secret generated in the GitHub App settings. GitHub is off.'); }
    else if (ghSlug && !/^[a-z0-9][a-z0-9-]{0,99}$/.test(ghSlug)) { githubOff = 'slug'; warnings.push('GITHUB_APP_SLUG: the app name in its github.com/apps/<slug> address. GitHub is off.'); }
    else if (!connectorKey) { githubOff = 'connector_key'; warnings.push('GitHub needs CONNECTOR_SECRET_KEY (tokens are stored encrypted). GitHub is off.'); }
    else { github = Object.freeze({ clientId: ghId, clientSecret: ghSecret, slug: ghSlug || null }); githubOff = null; }
  }

  // Render and test in a browser (docs/github.md): the prepared agent-browser
  // snapshot (scripts/create-browser-snapshot.mjs). Unset: the tool says it is not set up.
  const browserSnapshot = String(env.AGENT_BROWSER_SNAPSHOT_ID || '').trim();
  if (browserSnapshot && !/^[A-Za-z0-9_-]{4,100}$/.test(browserSnapshot)) warnings.push('AGENT_BROWSER_SNAPSHOT_ID: the snapshot id printed by scripts/create-browser-snapshot.mjs. Render and test is off.');
  const artifactSnapshot = String(env.ARTIFACT_BROWSER_SNAPSHOT_ID || '').trim();
  const codingBrowser = Object.freeze({ artifactSnapshotId: /^[A-Za-z0-9_-]{4,100}$/.test(artifactSnapshot) ? artifactSnapshot : null, snapshotId: /^[A-Za-z0-9_-]{4,100}$/.test(browserSnapshot) ? browserSnapshot : null });

  // The founder's public portfolio, read for questions about Nasrin Abubakar
  // (for example https://nasrinai.com/api/knowledge). Empty: off.
  let founderUrl = String(env.FOUNDER_KNOWLEDGE_URL || '').trim();
  if (founderUrl && !/^https:\/\/[^\s/?#@]+(\/[^\s]*)?$/.test(founderUrl)) {
    warnings.push('FOUNDER_KNOWLEDGE_URL: an https address, for example https://nasrinai.com/api/knowledge. It is off.');
    founderUrl = '';
  }

  // MCP connections (docs/mcp.md): remote MCP servers the owner lists in
  // MCP_SERVERS (JSON array). Each server's bearer token, if any, lives in its
  // own env var named by token_env. A bad entry is skipped with a warning.
  const mcpServers = [];
  if (String(env.MCP_SERVERS || '').trim()) {
    let list = null;
    try { list = JSON.parse(env.MCP_SERVERS); } catch { list = null; }
    if (!Array.isArray(list)) warnings.push('MCP_SERVERS: a JSON array like [{"name":"docs","url":"https://example.com/mcp"}]. MCP is off.');
    else for (const raw of list.slice(0, 10)) {
      const name = String(raw?.name || '');
      const url = String(raw?.url || '');
      const tokenEnv = raw?.token_env === undefined ? '' : String(raw.token_env);
      const access = raw?.access === undefined ? 'owner' : String(raw.access);
      const readOnly = Array.isArray(raw?.read_only) ? raw.read_only.filter((t) => typeof t === 'string' && /^[A-Za-z0-9_.\-/]{1,64}$/.test(t)).slice(0, 100) : [];
      const problem = !/^[a-z][a-z0-9_]{1,20}$/.test(name) ? 'name: 2-21 lowercase letters, digits or _'
        : !/^https:\/\/[^\s/?#@]+(\/[^\s#]*)?$/.test(url) ? 'url: an https address'
        : tokenEnv && !/^MCP_[A-Z0-9_]{1,40}$/.test(tokenEnv) ? 'token_env: an env var name starting with MCP_'
        : tokenEnv && String(env[tokenEnv] || '').trim().length < 8 ? tokenEnv + ' is not set'
        : !['owner', 'users'].includes(access) ? 'access: owner or users'
        : mcpServers.some((x) => x.name === name) ? 'name is repeated' : '';
      if (problem) { warnings.push('MCP_SERVERS (' + (name || 'unnamed') + '): ' + problem + '. That server is off.'); continue; }
      mcpServers.push(Object.freeze({ name, url, token: tokenEnv ? String(env[tokenEnv]).trim() : '', access, readOnly: Object.freeze(readOnly) }));
    }
  }

  // Tools in chat (Phase 5): on by default; TOOLS_ENABLED=false turns them off.
  const toolsEnabled = softFlag('TOOLS_ENABLED', env.TOOLS_ENABLED, 'true');
  // Professional AI: on by default; PROFESSIONAL_AI=false turns it off (Universal AI only).
  const professionalEnabled = softFlag('PROFESSIONAL_AI', env.PROFESSIONAL_AI, 'true');
  // Projects (migration 013): on by default; PROJECTS_ENABLED=false hides them.
  const projects = Object.freeze({
    enabled: softFlag('PROJECTS_ENABLED', env.PROJECTS_ENABLED, 'true'),
    max: toInt('PROJECTS_MAX', env.PROJECTS_MAX, 50, 1, 500),
    maxTasks: toInt('PROJECT_TASKS_MAX', env.PROJECT_TASKS_MAX, 100, 1, 1000)
  });
  // NCC (Nasrin Client Connect, migration 040, docs/ncc.md): off by default.
  // For enterprises only: the team turns it on per account by listing the
  // account's sign-in email in NCC_ACCOUNTS (comma-separated).
  const nccAccounts = String(env.NCC_ACCOUNTS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (nccAccounts.some((e) => !/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,63}$/.test(e))) warnings.push('NCC_ACCOUNTS: use sign-in email addresses separated by commas. Addresses that are not valid are ignored.');
  // NCC's own address (its app): https://ncc.nasrinai.com unless set.
  let nccUrl = 'https://ncc.nasrinai.com';
  if (env.NCC_URL) { try { nccUrl = cleanOrigin('NCC_URL', env.NCC_URL); } catch { warnings.push('NCC_URL: not a valid address, for example https://ncc.nasrinai.com'); } }
  const ncc = Object.freeze({
    enabled: softFlag('NCC_ENABLED', env.NCC_ENABLED, 'false'),
    url: nccUrl,
    // Meta Graph API version for NCC channels (FACEBOOK_GRAPH_VERSION, like v23.0); none: Meta's default.
    graphVersion: /^v\d{1,3}\.\d$/.test(String(env.FACEBOOK_GRAPH_VERSION || '').trim()) ? String(env.FACEBOOK_GRAPH_VERSION).trim() : null,
    accounts: Object.freeze(nccAccounts.filter((e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,63}$/.test(e))),
    maxContacts: softInt('NCC_CONTACTS_MAX', env.NCC_CONTACTS_MAX, 2000, 10, 20000),
    maxDeals: softInt('NCC_DEALS_MAX', env.NCC_DEALS_MAX, 2000, 10, 20000)
  });
  // Library (migration 012): on by default; LIBRARY_ENABLED=false hides it.
  const library = Object.freeze({
    enabled: softFlag('LIBRARY_ENABLED', env.LIBRARY_ENABLED, 'true'),
    maxFiles: toInt('LIBRARY_MAX_FILES', env.LIBRARY_MAX_FILES, 100, 1, 500),
    maxTotalChars: toInt('LIBRARY_MAX_TOTAL_CHARS', env.LIBRARY_MAX_TOTAL_CHARS, 2_000_000, 10_000, 20_000_000)
  });

  // Storage (migration 014): photos and files a signed-in person sent, kept for
  // them in the Library. Per person: STORAGE_MAX_MB in all, each file up to 8 MB.
  const storage = Object.freeze({
    maxBytes: toInt('STORAGE_MAX_MB', env.STORAGE_MAX_MB, 100, 1, 2000) * 1024 * 1024,
    maxFileBytes: 8_000_000
  });

  // Plans (Max, Ultra) for signed-in users. Prices are whole pesos; a plan
  // without a price is shown as "coming soon" and cannot be bought.
  const plansEnabled = softFlag('PLANS_ENABLED', env.PLANS_ENABLED, 'true');
  const price = (name, value) => {
    if (value === undefined || String(value).trim() === '') return null;
    const n = Number(String(value).trim());
    if (Number.isInteger(n) && n >= 20 && n <= 100000) return n;
    warnings.push(`${name}: a whole number of pesos from 20 to 100000. The plan is not for sale until this is fixed.`);
    return null;
  };

  // PayMongo: on when both keys and SITE_URL are set. A wrong or partial
  // setup turns payments off (logged); the rest of the site keeps working.
  const PAY_METHODS = new Set(['card', 'gcash', 'paymaya', 'grab_pay', 'qrph']);
  let paymongo = null;
  const pmKey = String(env.PAYMONGO_SECRET_KEY || '').trim();
  const pmHook = String(env.PAYMONGO_WEBHOOK_SECRET || '').trim();
  if (pmKey || pmHook) {
    const methods = String(env.PAYMONGO_METHODS || 'gcash,paymaya,card').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    if (!/^sk_(test|live)_[A-Za-z0-9]{8,}$/.test(pmKey)) warnings.push('PAYMONGO_SECRET_KEY: use the secret key (sk_test_… or sk_live_…). Payments are off.');
    else if (!pmHook) warnings.push('PAYMONGO_WEBHOOK_SECRET is missing. Payments are off.');
    else if (!publicUrl) warnings.push('Payments need SITE_URL (where PayMongo sends people back). Payments are off.');
    else if (!methods.length || methods.some((x) => !PAY_METHODS.has(x))) warnings.push('PAYMONGO_METHODS: use card, gcash, paymaya, grab_pay, qrph. Payments are off.');
    else paymongo = Object.freeze({ secretKey: pmKey, webhookSecret: pmHook, methods: Object.freeze(methods) });
  }

  const videoProviderName = String(env.VIDEO_PROVIDER || 'gemini').trim().toLowerCase();
  if (!['gemini', 'openrouter'].includes(videoProviderName)) throw new ConfigError('VIDEO_PROVIDER: use gemini or openrouter');
  // HeyGen Video 1 is the primary OpenRouter video model. Per-tier model
  // overrides remain available, but must pass live capability checks.
  const openRouterVideoModel = String(env.OPENROUTER_VIDEO_MODEL || 'heygen/heygen-video-1').trim();
  const videoTierRoutes = Object.freeze(Object.fromEntries(['pro', 'max', 'ultra'].map((tier) => {
    const prefix = 'OPENROUTER_VIDEO_' + tier.toUpperCase();
    const model = String(env[prefix + '_MODEL'] || openRouterVideoModel).trim();
    const allowedResolutions = tier === 'pro' ? ['480p', '360p'] : ['4k', '1080p', '720p', '480p', '360p'];
    const allowedFrameRates = [60, 30];
    return [tier, Object.freeze({ model: model || null, tier, allowedResolutions: Object.freeze(allowedResolutions), allowedFrameRates: Object.freeze(allowedFrameRates), resolution: null, allow4kAddon: tier === 'max' || tier === 'ultra' })];
  })));
  const hasTierVideoRoute = videoProviderName === 'gemini' ? Boolean(geminiKey) : Boolean(env.OPENROUTER_API_KEY);
  if (videoProviderName === 'openrouter' && String(env.VIDEO_ENABLED ?? 'false').toLowerCase() === 'true') {
    const missingVideoLimits = ['VIDEO_PRO_WEEKLY_SECONDS', 'VIDEO_MAX_WEEKLY_SECONDS', 'VIDEO_ULTRA_WEEKLY_SECONDS']
      .filter((name) => env[name] === undefined || String(env[name]).trim() === '' || Number(env[name]) < 1);
    if (missingVideoLimits.length) throw new ConfigError('OpenRouter video requires positive weekly seconds limits in Vercel: ' + missingVideoLimits.join(', '));
  }
  const video = Object.freeze({
    provider: videoProviderName,
    enabled: hasTierVideoRoute && softFlag('VIDEO_ENABLED', env.VIDEO_ENABLED, videoProviderName === 'openrouter' ? 'false' : 'true'),
    // Primary OpenRouter model, with per-tier overrides above.
    model: videoProviderName === 'openrouter' ? openRouterVideoModel : String(env.VIDEO_MODEL || 'veo-3.1-generate-preview').trim(),
    weeklySeconds: Object.freeze({
      pro: toInt('VIDEO_PRO_WEEKLY_SECONDS', env.VIDEO_PRO_WEEKLY_SECONDS, 0, 0, 1000000),
      max: toInt('VIDEO_MAX_WEEKLY_SECONDS', env.VIDEO_MAX_WEEKLY_SECONDS, 0, 0, 1000000),
      ultra: toInt('VIDEO_ULTRA_WEEKLY_SECONDS', env.VIDEO_ULTRA_WEEKLY_SECONDS, 0, 0, 1000000)
    }),
    costPerSecondUsd: null,
    tierRoutes: videoTierRoutes,
    resolution: String(env.VIDEO_RESOLUTION || (videoProviderName === 'openrouter' ? '720p' : '1080p')).trim().toLowerCase(),
    perHour: toInt('VIDEO_PER_HOUR', env.VIDEO_PER_HOUR, 1, 1, 10),
    maxSeconds: 60
  });

  const effort = String(env.OPENAI_REASONING_EFFORT || 'low').trim().toLowerCase();
  if (!EFFORTS.includes(effort)) throw new ConfigError(`OPENAI_REASONING_EFFORT: one of ${EFFORTS.join(', ')}`);

  const ownerEmails = String(env.OWNER_ALLOWED_EMAILS || '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
  const ownerIpEntries = String(env.OWNER_ALLOWED_IPS || '').split(',').map((value) => value.trim()).filter(Boolean);
  const ownerIps = ownerIpEntries.map(normalizeOwnerIp);
  const ownerSessionSecret = String(env.OWNER_SESSION_SECRET || '');
  const ownerEmailValid = (value) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[A-Za-z]{2,63}$/.test(value);
  const ownerConsoleEnabled = ownerEmails.length > 0 && ownerEmails.every(ownerEmailValid)
    && ownerIpEntries.length > 0 && ownerIps.every(Boolean) && ownerSessionSecret.length >= 32;
  const ownerVercelToken = String(env.OWNER_VERCEL_READONLY_TOKEN || '').trim();
  const ownerVercelProjectId = String(env.OWNER_VERCEL_PROJECT_ID || '').trim();
  const ownerVercelTeamId = String(env.OWNER_VERCEL_TEAM_ID || '').trim();
  const ownerVercelEnabled = ownerVercelToken.length >= 20 && /^prj_[A-Za-z0-9]+$/.test(ownerVercelProjectId) && /^team_[A-Za-z0-9]+$/.test(ownerVercelTeamId);
  const ownerConsole = Object.freeze({
    enabled: ownerConsoleEnabled,
    emails: Object.freeze(ownerConsoleEnabled ? [...new Set(ownerEmails)] : []),
    ips: Object.freeze(ownerConsoleEnabled ? [...new Set(ownerIps)] : []),
    sessionSecret: ownerConsoleEnabled ? ownerSessionSecret : '',
    // Organization-level billing keys are optional, read-only, and never sent to the browser.
    openaiAdminKey: ownerConsoleEnabled ? String(env.OPENAI_ADMIN_KEY || '').trim() : '',
    anthropicAdminKey: ownerConsoleEnabled ? String(env.ANTHROPIC_ADMIN_KEY || '').trim() : '',
    cloudflareBillingApiToken: ownerConsoleEnabled ? String(env.CLOUDFLARE_BILLING_API_TOKEN || '').trim() : '',
    cloudflareAccountId: ownerConsoleEnabled ? String(env.CLOUDFLARE_ACCOUNT_ID || '').trim() : '',
    githubActions: Object.freeze({
      enabled: ownerConsoleEnabled && String(env.OWNER_GITHUB_ACTIONS_TOKEN || '').trim().length >= 20,
      token: ownerConsoleEnabled ? String(env.OWNER_GITHUB_ACTIONS_TOKEN || '').trim() : ''
    }),
    vercel: Object.freeze({
      enabled: ownerVercelEnabled,
      token: ownerVercelEnabled ? ownerVercelToken : '',
      projectId: ownerVercelEnabled ? ownerVercelProjectId : '',
      teamId: ownerVercelEnabled ? ownerVercelTeamId : ''
    })
  });

  return Object.freeze({
    nodeEnv,
    isProduction,
    port: toInt('PORT', env.PORT, 10000, 1, 65535),
    // How many proxies sit in front of the server (Vercel or Render = 1).
    trustProxyHops: toInt('TRUST_PROXY_HOPS', env.TRUST_PROXY_HOPS, 1, 0, 5),
    ownerConsole,
    maxBodyBytes: jsonMaxBodyBytes,
    supabaseUrl,
    supabasePublishableKey,
    supabaseSecretKey,
    guestSecret,
    retentionCronSecret,
    ownerDiagnosticsToken,
    deploymentEnvironment: String(env.VERCEL_ENV || (isProduction ? 'production' : nodeEnv)),
    publicUrl,
    auth: Object.freeze({ email: authEmail, google: authGoogle }),
    turnstile: Object.freeze({ siteKey: turnstileSiteKey, secretKey: turnstileSecretKey }),
    plans: Object.freeze({
      enabled: plansEnabled,
      periodDays: 30,
      prices: Object.freeze({ max: price('PLAN_MAX_PRICE', env.PLAN_MAX_PRICE), ultra: price('PLAN_ULTRA_PRICE', env.PLAN_ULTRA_PRICE) }),
      annualPrices: Object.freeze({ max: price('PLAN_MAX_ANNUAL_PRICE', env.PLAN_MAX_ANNUAL_PRICE), ultra: price('PLAN_ULTRA_ANNUAL_PRICE', env.PLAN_ULTRA_ANNUAL_PRICE) })
    }),
    paymongo,
    research: Object.freeze({ enabled: researchEnabled, maxPages: researchMaxPages, perHour: researchPerHour }),
    uploads: Object.freeze({
      enabled: uploadsEnabled,
      bucket: 'chat-uploads',
      maxBytes: uploadsMaxMb * 1024 * 1024,
      perHour: uploadsPerHour
    }),
    video,
    // Legal documents: versions people accept, and whether signed-in people
    // must accept the current Terms before using the service.
    legal: Object.freeze({
      terms: String(env.LEGAL_TERMS_VERSION || '2026-10-13').trim().slice(0, 40),
      privacy: String(env.LEGAL_PRIVACY_VERSION || '2026-12-05').trim().slice(0, 40),
      requireTerms: String(env.LEGAL_REQUIRE_TERMS ?? 'true').toLowerCase() !== 'false'
    }),
    // Pictures (Phase 4.2): Gemini image model, one image per request.
    images: Object.freeze({
      model: String(env.IMAGE_MODEL || 'gemini-3.1-flash-lite-image').trim(),
      perGuest: toInt('IMAGES_PER_GUEST', env.IMAGES_PER_GUEST, 1, 0, 20),
      perUserDay: toInt('IMAGES_USER_DAY', env.IMAGES_USER_DAY, 2, 0, 200),
      // Signed-in users on a plan, per day.
      perMaxDay: toInt('IMAGES_MAX_DAY', env.IMAGES_MAX_DAY, 20, 0, 1000),
      perUltraDay: toInt('IMAGES_ULTRA_DAY', env.IMAGES_ULTRA_DAY, 50, 0, 1000),
      // All guests together, per day: a ceiling on what guests can spend.
      guestDayTotal: toInt('IMAGES_GUEST_DAY_TOTAL', env.IMAGES_GUEST_DAY_TOTAL, 50, 0, 10000),
      // Signed-in users' pictures are deleted after this many days (owner's
      // decision: 30; 0 keeps them). Guests' go with their chats (24 hours).
      retentionDays: toInt('IMAGE_RETENTION_DAYS', env.IMAGE_RETENTION_DAYS, 30, 0, 3650),
      // Picture routes by tier: { n: { primary, fallback } } (see above).
      tiers: Object.freeze(imageTiers),
      // Tier 1's fallback (kept for older code and tests), or null.
      fallback: imageTiers[1]?.fallback ?? null
    }),
    // The internet: reading links people share, and web search for questions
    // that need fresh information (OpenAI web search tool).
    web: Object.freeze({
      links: String(env.WEB_LINKS ?? 'true').toLowerCase() !== 'false',
      searchModel: webSearchModel(),
      // Optional: a non-free search model for paid plans (never a :free model). Blank = use searchModel.
      paidSearchModel: (() => { const v = String(env.OPENROUTER_WEB_SEARCH_PAID_MODEL ?? '').trim(); return v && !/:free$/i.test(v) && openrouterApiKey ? v : ''; })(),
      // Optional official Google Custom Search API. Configure both values
      // to enable a failure-only fallback for the primary OpenRouter web search.
      googleApiKey: String(env.WEB_GOOGLE_API_KEY || '').trim(),
      googleEngineId: String(env.WEB_GOOGLE_CX || '').trim(),
      // Optional Python link reader (ADR-005). Off unless all three are set.
      python: pythonReader,
      // Optional Python citation lookup (PY_CITE); src/web/cite.js stays the fallback.
      pythonCite,
      pythonPagePreviews
    }),
    weather: Object.freeze({ googleApiKey: String(env.GOOGLE_WEATHER_API_KEY || env.GOOGLE_MAPS_PLATFORM_API_KEY || env.GOOGLE_MAPS_API_KEY || '').trim() }),
    maps: Object.freeze({ serverApiKey: String(env.GOOGLE_MAPS_SERVER_API_KEY || env.GOOGLE_MAPS_PLATFORM_API_KEY || env.GOOGLE_MAPS_API_KEY || '').trim(), browserApiKey: String(env.GOOGLE_MAPS_BROWSER_API_KEY || '').trim() }),
    // runCode: the run_code tool (an isolated, offline sandbox for short programs).
    tools: Object.freeze({ enabled: toolsEnabled, runCode: String(env.RUN_CODE_ENABLED ?? 'true').trim().toLowerCase() !== 'false', codeRunsPerHour: softInt('CODE_RUNS_PER_HOUR', env.CODE_RUNS_PER_HOUR, 60, 1, 1000) }),
    mcp: Object.freeze({ servers: Object.freeze(mcpServers) }),
    professional: Object.freeze({ enabled: professionalEnabled }),
    library,
    storage,
    projects,
    ncc,
    founderKnowledgeUrl: founderUrl || null,
    connectors: Object.freeze({ key: connectorKey }),
    facebook,
    github,
    githubOff,
    codingBrowser,
    // Settings that were wrong but only switched an optional feature off.
    warnings: Object.freeze(warnings),
    guestTtlSeconds: toInt('GUEST_SESSION_TTL_HOURS', env.GUEST_SESSION_TTL_HOURS, 24, 1, 168) * 3600,
    ai: Object.freeze({
      provider: aiProvider,
      openaiApiKey: String(env.OPENAI_API_KEY || ''),
      openrouterApiKey: String(env.OPENROUTER_API_KEY || ''),
      // OpenRouter data policy for chat: allow (default) or deny. Private requests always use deny.
      openrouterDataCollection: (() => {
        const v = String(env.OPENROUTER_DATA_COLLECTION ?? '').trim().toLowerCase();
        return v === '' || v === 'allow' ? 'allow' : 'deny';
      })(),
      // The OpenAI provider's default model (usage records, health check).
      openaiModel: tiers.nasrinai.provider === 'openai' ? tiers.nasrinai.model : (fallback ? fallback.model : 'gpt-4o-mini'),
      // MOVO server-to-server chat: direct OpenAI first, then GPT-6 Luna through
      // OpenRouter only if OpenAI is unavailable. No other provider or model is
      // ever used for MOVO financial context. MOVO_OPENAI_MODEL picks the OpenAI model.
      movoRoute: Object.freeze([
        ...(has('openai') ? [{ provider: 'openai', model: String(env.MOVO_OPENAI_MODEL || (tiers.nasrinai.provider === 'openai' ? tiers.nasrinai.model : 'gpt-4o-mini')).trim(), effort: null }] : []),
        ...(openrouterApiKey ? [{ provider: 'openrouter', model: 'openai/gpt-6-luna', effort: null }] : [])
      ].map((s) => Object.freeze(s))),
      // NasrinAI's own model server (AI_PROVIDER=local or auto), or null.
      local,
      // AUTO: the GPT model used when the own model cannot answer, or null.
      fallback,
      geminiApiKey: geminiKey,
      anthropicApiKey: anthropicKey,
      anthropicMaxTokens,
      freeProviders: Object.freeze(freeProviderSettings
        .filter((p) => QUICK_FREE_DIRECT_PROVIDER_IDS.has(p.id) || p.id === 'openrouter')
        .map((p) => Object.freeze({ ...p, freeModels: Object.freeze(p.freeModels) }))),
      routing,
      temperature,
      // AI_MAX_REPLY_TOKENS is retired: per-level ROUTE_LEVEL_n_MAX_REPLY_TOKENS are authoritative.
      maxMessageChars,
      historyChars: aiHistoryChars,
      // Reply tokens a file or long-document answer gets at least (Vercel); 0 = none.
      fileReplyMinTokens: toInt('FILE_REPLY_MIN_TOKENS', env.FILE_REPLY_MIN_TOKENS, 0, 0, Number.MAX_SAFE_INTEGER),
      // Strip emails, phone and card numbers from what is sent to a model
      // outside this server. On by default.
      redactExternal: redact === 'true',
      // Thinking allowance for reasoning models (o-series, GPT-5), and effort.
      reasoningMaxTokens: toInt('OPENAI_REASONING_MAX_TOKENS', env.OPENAI_REASONING_MAX_TOKENS, 4000, 500, 32000),
      reasoningEffort: effort,
      // All realtime voice tiers use Gemini Live. Never silently route voice
      // sessions to another provider if Gemini credentials are unavailable.
      realtime: Object.freeze({
        tokensPerMinute: toInt('REALTIME_TOKEN_RESERVE_PER_MINUTE', env.REALTIME_TOKEN_RESERVE_PER_MINUTE, 10000, 1, 1000000),
        enabled: String(env.REALTIME_VOICE_ENABLED ?? 'true').toLowerCase() !== 'false'
          && Boolean(geminiKey),
        tiers: Object.freeze({
          nasrinai: Object.freeze({ dailySeconds: 300, provider: 'gemini', model: 'gemini-3.8-live', effort: 'low', maxSeconds: toInt('REALTIME_QUICK_MAX_SECONDS', env.REALTIME_QUICK_MAX_SECONDS, 300, 60, 3600) }),
          pro: Object.freeze({ dailySeconds: 900, provider: 'gemini', model: 'gemini-3.8-live', effort: 'low', maxSeconds: toInt('REALTIME_PRO_MAX_SECONDS', env.REALTIME_PRO_MAX_SECONDS, 900, 60, 3600) }),
          max: Object.freeze({ dailySeconds: 1200, provider: 'gemini', model: 'gemini-3.8-live', effort: 'medium', maxSeconds: toInt('REALTIME_MAX_MAX_SECONDS', env.REALTIME_MAX_MAX_SECONDS, 1800, 60, 3600) }),
          ultra: Object.freeze({ dailySeconds: 1800, provider: 'gemini', model: 'gemini-3.8-live', effort: 'high', maxSeconds: toInt('REALTIME_ULTRA_MAX_SECONDS', env.REALTIME_ULTRA_MAX_SECONDS, 3600, 60, 3600) })
        })
      }),
      // Natural voices. SPEECH_PROVIDER: auto (OpenAI when it is used, else
      // Gemini when GEMINI_API_KEY is set), openai or gemini.
      speech: Object.freeze({
        provider: speechProvider,
        enabled: speechProvider !== 'none' && String(env.SPEECH_ENABLED ?? 'true').toLowerCase() !== 'false',
        model: String(env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts').trim(),
        // The quick voice model used in the hands-free voice conversation
        // (lower delay, a little less expressive). OPENAI_TTS_FAST_MODEL=off uses the normal one.
        fastModel: /^(off|none|false)$/i.test(String(env.OPENAI_TTS_FAST_MODEL || '').trim()) ? '' : String(env.OPENAI_TTS_FAST_MODEL || 'tts-1').trim(),
        // Gemini speech. GEMINI_TTS_FAST_MODEL is optional (empty: same model).
        openrouterModel: String(env.OPENROUTER_TTS_MODEL || 'google/gemini-3.8-flash-lite-tts').trim(),
        // Pin speech generation to the owner's requested provider. Provider routing is strict (only/no fallback)
        // in the OpenRouter adapter, so an unavailable provider fails closed rather than silently changing vendors.
        openrouterProvider: String(env.OPENROUTER_TTS_PROVIDER || 'Google AI Studio').trim(),
        geminiModel: String(env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-tts').trim(),
        geminiFastModel: /^(off|none|false)$/i.test(String(env.GEMINI_TTS_FAST_MODEL || '').trim()) ? '' : String(env.GEMINI_TTS_FAST_MODEL || 'gemini-3.8-flash-lite-tts').trim(),
        responsive: String(env.SPEECH_RESPONSIVE ?? 'true').toLowerCase() !== 'false',
        responsiveTimeoutMs: toInt('SPEECH_RESPONSIVE_TIMEOUT_MS', env.SPEECH_RESPONSIVE_TIMEOUT_MS, 3000, 800, 15000),
        rate: speechRate,
        maxChars: 4000
      }),
      // Files sent with a message: count, total size (decoded) and text length.
      attachments: Object.freeze({
        maxCount: attachmentsMaxCount,
        // In total per message. Files sent inside the request itself stay
        // within maxInlineBytes; direct uploads may reach the larger limit.
        maxTotalBytes: (uploadsEnabled ? uploadsMaxMb : attachmentsMaxMb) * 1024 * 1024,
        maxInlineBytes: attachmentsMaxMb * 1024 * 1024,
        maxTextChars: 30000
      }),
      // Tiers and who may pick them. NasrinAI (the default) is open to everyone.
      tiers,
      guestTiers,
      userTiers
    }),
    // Abuse and cost limits. Hourly counts are shared by every server instance.
    limits: Object.freeze({
      guestSessionsPerIpHour: toInt('LIMIT_GUEST_SESSIONS_PER_IP_HOUR', env.LIMIT_GUEST_SESSIONS_PER_IP_HOUR, 10, 1, 1000),
      guestMessagesHour: toInt('LIMIT_GUEST_MESSAGES_HOUR', env.LIMIT_GUEST_MESSAGES_HOUR, 20, 1, 1000),
      userMessagesHour: toInt('LIMIT_USER_MESSAGES_HOUR', env.LIMIT_USER_MESSAGES_HOUR, 60, 1, 5000),
      serviceMessagesHour: toInt('LIMIT_SERVICE_MESSAGES_HOUR', env.LIMIT_SERVICE_MESSAGES_HOUR, 600, 1, 100000),
      ipMessagesHour: toInt('LIMIT_IP_MESSAGES_HOUR', env.LIMIT_IP_MESSAGES_HOUR, 120, 1, 10000),
      // Weekly paid-plan allowances; 0 means no per-user token ceiling (Quick remains available).
      userDailyTokens: toInt('USER_DAILY_TOKEN_LIMIT', env.USER_DAILY_TOKEN_LIMIT, 100000, 0, 100000000),
      proWeeklyTokens: toInt('PRO_WEEKLY_TOKEN_LIMIT', env.PRO_WEEKLY_TOKEN_LIMIT, 1000000, 0, 100000000),
      maxWeeklyTokens: toInt('MAX_WEEKLY_TOKEN_LIMIT', env.MAX_WEEKLY_TOKEN_LIMIT, 5000000, 0, 100000000),
      ultraWeeklyTokens: toInt('ULTRA_WEEKLY_TOKEN_LIMIT', env.ULTRA_WEEKLY_TOKEN_LIMIT, 10000000, 0, 100000000),
      maxDailyTokens: toInt('MAX_DAILY_TOKEN_LIMIT', env.MAX_DAILY_TOKEN_LIMIT, 500000, 0, 100000000),
      ultraDailyTokens: toInt('ULTRA_DAILY_TOKEN_LIMIT', env.ULTRA_DAILY_TOKEN_LIMIT, 2000000, 0, 100000000),
      guestSpeechHour: toInt('LIMIT_GUEST_SPEECH_HOUR', env.LIMIT_GUEST_SPEECH_HOUR, 20, 0, 1000),
      userSpeechHour: toInt('LIMIT_USER_SPEECH_HOUR', env.LIMIT_USER_SPEECH_HOUR, 120, 0, 5000),
      guestWebHour: toInt('LIMIT_GUEST_WEB_HOUR', env.LIMIT_GUEST_WEB_HOUR, 6, 0, 1000),
      userWebHour: toInt('LIMIT_USER_WEB_HOUR', env.LIMIT_USER_WEB_HOUR, 40, 0, 5000),
      // Citation lookups (docs/citations.md): their own hourly allowance, so citing sources never uses up web search.
      guestCiteHour: toInt('LIMIT_GUEST_CITE_HOUR', env.LIMIT_GUEST_CITE_HOUR, 20, 0, 1000),
      userCiteHour: toInt('LIMIT_USER_CITE_HOUR', env.LIMIT_USER_CITE_HOUR, 120, 0, 5000),
      userLibraryHour: toInt('LIMIT_USER_LIBRARY_HOUR', env.LIMIT_USER_LIBRARY_HOUR, 60, 1, 5000),
      userProjectsHour: toInt('LIMIT_USER_PROJECTS_HOUR', env.LIMIT_USER_PROJECTS_HOUR, 300, 1, 10000),
      userNccHour: toInt('LIMIT_USER_NCC_HOUR', env.LIMIT_USER_NCC_HOUR, 600, 1, 20000),
      // Sign-in: codes emailed per IP and per address, code tries per address, refreshes per IP.
      signInCodesIpHour: toInt('LIMIT_SIGNIN_CODES_IP_HOUR', env.LIMIT_SIGNIN_CODES_IP_HOUR, 10, 1, 1000),
      signInCodesEmailHour: toInt('LIMIT_SIGNIN_CODES_EMAIL_HOUR', env.LIMIT_SIGNIN_CODES_EMAIL_HOUR, 4, 1, 100),
      signInTriesHour: toInt('LIMIT_SIGNIN_TRIES_HOUR', env.LIMIT_SIGNIN_TRIES_HOUR, 10, 1, 100),
      signInRefreshIpHour: toInt('LIMIT_SIGNIN_REFRESH_IP_HOUR', env.LIMIT_SIGNIN_REFRESH_IP_HOUR, 300, 10, 10000)
    })
  });
}
