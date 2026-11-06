# Smart routing: the cheapest model that can do the job

## Shared provider-gateway failure handling (PR #727, 2026-11-06)

One OpenRouter account/gateway can serve many model IDs. When an explicit HTTP 401 or 403 indicates an authentication problem, or when two distinct models in the same turn experience the same class of explicit HTTP 402, 429 or 5xx errors, smart routing skips the remaining models on that gateway **for that turn**. It then tries only independently configured providers that pass the existing plan, data-policy, attachment, capability, and budget gates. A model-specific HTTP 400/404 can still move to another model on the same gateway. Explicit Stop is never retried.

Quick Free can continue to separately allowlisted free direct-provider models, with a bounded attempt budget that counts those independent options. Paid Quick restrictions and MOVO-specific approved-model restrictions remain unchanged; if no eligible independent option exists, the request fails explicitly instead of inventing a new route. Provider health signals are local to a turn, not a cross-instance distributed outage monitor; full failover cannot be guaranteed when every configured provider is unavailable. Safe telemetry includes failure kind and upstream HTTP status where known, never secrets or request text.

These changes affect server routing only. The separately vendored `.agents/skills` collection is for coding agents and does not automatically run as product chat tools.


Each message goes through **NasrinAI Auto** by default: it chooses the cheapest
eligible model that can answer well, preferring configured direct providers and
using OpenRouter as an additional gateway/fallback. Strong models are used when
the task needs them, never just because they exist. Explicit provider modes remain
available for operators who intentionally want to pin a provider. The user still
sees one assistant, Nasrin.

```
message ─▶ can code answer it? ──yes──▶ answer (no model, no cost)
              │ no
              ▼
           what does it need? (task, level 1–5, private data?)
              ▼
           cheapest candidate at that level that is allowed:
             • within the tier's range (Quick 1–2, Pro 1–3, Max 1–4, Ultra 1–5)
             • private data never goes to a service that trains on it
             • the model is compatible with task, privacy, tools, and attachments
              ▼
           call ─▶ answer empty or cut off? ─▶ one level up (bounded)
              │      model down? ─▶ next candidate at the same level, or the same
              │                     model once more after 1.5 s (bounded by MAX_RETRIES)
              ▼
           answer + telemetry (task, level, model, tokens, cost; no text)
```

## Levels and models

| Level | Meant for | Default candidates (cheapest first) |
| --- | --- | --- |
| 0 | Arithmetic, percentages, email-format checks | Code, no model |
| 1 | Chat, translation, short writing, simple support | own model (auto/local), `gemini-3.1-flash-lite`, `gpt-5.4-nano` |
| 2 | Simple code, analysis, longer writing | `gpt-5.4-nano` (low reasoning) |
| 3 | Debugging, careful technical work | `gpt-5.4` (medium) |
| 4 | Architecture, security design, big refactors | `gpt-5.4` (high) |
| 5 | Whole-system redesigns, long-horizon planning | `gpt-5.4` (high) |

**Coding specialist lane:** Claude is not part of the general levels. In Auto mode, direct Anthropic is preferred for the specialist lane when configured; otherwise OpenRouter can supply the approved specialist model. **Max** uses Claude Sonnet 5.5 for coding/debugging. **Ultra** uses Sonnet 5.5 for levels 2-3 and upgrades to Claude Opus 5.5 only for levels 4-5. If the specialist route is unavailable, routing falls back to the normal same-level provider pool. This is a hard tier/task gate, so `ROUTE_LEVEL_n` overrides cannot expose Claude to Quick/Pro or to non-coding work.

Model ids were checked against OpenAI's and Google's model pages on
2026-10-05. `gpt-5` and `gpt-5-mini` are marked deprecated there, so they
are no longer defaults. Change any level with `ROUTE_LEVEL_n`; ids appear
nowhere else in the code.

The tier a person picks sets **how high** routing may go, not where it starts.
"hi" on Ultra is still answered by a level-1 model.

## Provider billing and usage limits

Provider accounts are the source of truth for model operating costs. NasrinAI does
not gate model, image, speech, realtime voice, or video requests using local
per-model price snapshots or estimated USD reservations. If a provider response
includes an actual billable cost, usage telemetry records it; otherwise cost is
unknown (`null`), not a guessed amount or zero.

Keep provider-side billing alerts and spend caps enabled for every configured
provider. Provider dashboards and invoices may update asynchronously and are
authoritative for final charges.

Application safeguards remain separate from money: authenticated ownership and
plan checks, token allowances/reservations, hourly caller/IP abuse limits,
per-plan image-generation quotas, supported model/media capabilities, video
duration and quality restrictions, and the account-scoped realtime daily/token
allowances. These controls limit access and exposure but are not an exact USD
spending cap.

### Media and realtime

- Web search remains subject to caller/IP limits and the normal token allowance.
- Generated speech remains limited per caller and IP; provider billing applies.
- Video remains asynchronous and restricted to eligible plans and supported provider capabilities. If a provider does not return a final cost, NasrinAI leaves the cost unknown and does not invent a fallback estimate.
- Realtime voice keeps its shared daily allowance across sessions/devices, resetting at Manila midnight: Quick 5 minutes, Pro 15, Max 20, Ultra 30. It also reserves `REALTIME_TOKEN_RESERVE_PER_MINUTE` token-quota units per started minute against the applicable paid actor allowance and business-tenant ceiling. These are conservative quota units, not provider-reported token counts. Sessions can be shortened or refused by plan, token, or abuse controls. Provider account controls govern actual USD spend.

## Saving tokens

- History sent per level: 6k characters at level 1, up to 32k at level 5.
- Reply allowance per level: 700 tokens at level 1, up to 3,200 at level 5.
- The system prompt is the same first block every time, so providers that
  cache prompts can reuse it; cached tokens are recorded.
- The same first, public, simple question is answered from memory for
  `RESPONSE_CACHE_MINUTES` (never with contact details, files or history).

## Watching it

Run [migration 003](../db/migrations/003_routing.sql), then in the Supabase
SQL Editor:

```sql
select * from public.routing_daily order by day desc, cost_usd desc;
```

It shows calls, successes, escalations, cache hits, tokens, cost and cost per
successful answer by day, level, task and model. If one task category
fails or escalates often at a level, move it up; if a cheap model handles a
category well, keep it there. The 90 / 7 / 2.5 / 0.5 % split is a goal to
watch, not a rule to force.

## Cost simulation

`node scripts/simulate-routing.js` runs a synthetic workload (1,000 simple,
100 moderate, 25 complex, 5 extreme messages) through the real classifier,
ranges and prices with assumed token sizes. The token sizes are guesses;
compare them with `routing_daily` once there is real traffic.

## Turning it off

`ROUTING=fixed` goes back to one model per tier (`TIER_*`).


## Multi-provider routing baseline (2026-10-09)

NasrinAI is capability-first and provider-agnostic. The routing order is:

1. classify intent/task complexity
2. constrain by the caller's Quick/Pro/Max/Ultra tier range
3. apply privacy and provider-policy constraints
4. choose the cheapest capable configured candidate
5. fail over or escalate within bounded limits
6. validate the result and record telemetry/cost

Current candidate family:

- General Level 1: Gemini 3.1 Flash-Lite, GPT-6 Luna
- General Level 2: GPT-6 Luna
- General Level 3: GPT-5.6 Terra
- General Level 4: GPT-6.1 Sol
- General Level 5: GPT-6 Astra
- Max coding/debugging: Claude Sonnet 5.5
- Ultra coding/debugging: Claude Sonnet 5.5 at levels 2-3; Claude Opus 5.5 at levels 4-5

The exact general candidates remain configuration-driven through `ROUTE_LEVEL_1` through `ROUTE_LEVEL_5`. Claude is a separate capability route, not a general fallback.

Privacy is a routing constraint, not a pricing optimization. Sensitive content must not be routed to a provider whose configured policy indicates training on submitted data. Tool-dependent requests are kept off the current Anthropic adapter until its tool-format bridge is explicitly enabled.

Image and video are separate capability routes. Image generation keeps its own tier/budget controls. Video remains asynchronous and is available only on Max and Ultra plans and uses Gemini Veo 3.1 Standard by default for final quality; Veo 3.1 Fast is the lower-cost operator choice. OpenAI's Sora 2 API is not a production option because OpenAI removed the Sora 2 API/Videos API on September 24, 2026.

Provider-side billing dashboards and invoices are authoritative for actual costs. Do not add per-model USD prices to runtime routing policy; model availability is governed by explicit route configuration, capabilities, privacy policy, plan, token quotas and abuse controls. Keep `config/model-prices.json` out of production runtime imports.


## OpenRouter chat model pools

With `OPENROUTER_API_KEY` configured, the requested DeepSeek V4/V4.1 Flash, GLM 5.3 Flash, MiMo V2.6 Flash/Pro, GPT-6 Luna/Luna Pro, Claude Haiku 5.5, Qwen3.8 Flash/27B, and Ling 3.1 Flash models are active default candidates for paid tiers. Task-aware ordering and existing capability, privacy, tier, and quota checks still apply. Provider-reported usage and billing remain authoritative.

Quick/guest prefers a separately configured direct-provider model only when the exact model is explicitly listed in that provider's `*_FREE_MODELS` allowlist. Eligible OpenRouter `:free` models are the next fallback, and the single `openai/gpt-6-luna` OpenRouter route remains the final emergency fallback. Luna Pro, MiMo Pro, and other paid-tier candidates are never eligible for Quick, including with a `ROUTE_LEVEL_n` override. Catalog presence is not proof of account-level availability; authenticated live smoke tests are required before each endpoint can be called verified.


## Live OpenRouter model discovery

When OpenRouter is configured, paid-tier routing supplements the maintained shortlist
with models discovered from OpenRouter's live `/models?output_modalities=all`
catalog. Discovery is capability-filtered: general routes require text output,
vision requests require image input, tool-using requests require advertised tool
support, and specialized Decisions, image, video, audio, embedding, reranking, and
PDF tasks are not treated as ordinary chat routes. Quick/guest remain on the
explicit Nemotron-first and emergency allowlist.

Live discovery means a model is eligible to be attempted; it does **not** mark the
model as live-tested or guarantee account access, provider uptime, or quota. Catalog
failures do not interrupt configured static routes.


## OpenRouter endpoint verification

Run `npm run verify:openrouter` with `OPENROUTER_API_KEY` set in the local environment
to make authenticated, minimal-cost text-generation probes against every model in
the live catalog that advertises text output. Use `--model <provider/model-id>` to
probe one model or `--json` to emit machine-readable results for CI artifacts or
the owner monitoring pipeline. The verifier reports catalog metadata, the exact
endpoint used, returned model ID, latency, usage fields, and provider error
classification; it never prints the API key.

A model is marked live-verified by this probe only after a successful non-empty
text response. Catalog presence, advertised capabilities, and configured routes
are separate from endpoint verification. Models requiring specialized media,
embeddings, reranking, or decision endpoints are explicitly reported as not tested
by the text probe and must be verified with their task-specific request fixtures
before being advertised as verified. The script is opt-in because each probe sends
a real provider request and may incur usage charges.

## Failover until an eligible model answers (2026-10-29)

A request keeps moving to the next eligible model while candidates remain, so it does not fail just because a few models are down or out of credits:

- Every failure kind except the person pressing Stop moves on: outages, timeouts, rate limits and no-credit responses (`busy`), and refusals (`config`: 400/401/403/404, a retired model, a key a provider rejects). A refused model is cooled down for 10 minutes and never retried for the same request; transient failures keep the 30-second cooldown and the one same-model retry.
- An adapter bug or malformed provider response (any non-`ProviderError`) is treated as that provider being unavailable, so failover runs instead of the request failing.
- Limits: up to `ROUTE_MAX_FAILOVERS` failed calls (default 6, 0–12; at least `MAX_RETRIES`), and no new attempt after `ROUTE_FAILOVER_BUDGET_MS` (default 60 s). When every eligible model has failed, the error is the last real provider failure, not a generic one.
- Unchanged: tier, privacy, capability and Quick-free rules still decide which models are eligible; spending reservations are settled per attempt; provider billing stays authoritative.


## Quick Free live-pool failover budget (2026-11-06)

The Quick Free candidate pool includes vetted live-listed OpenRouter free models and independently configured direct free providers; it is larger than the static `ROUTE_LEVEL_n` list in some deployments. Its bounded retry allowance is based on the actual eligible distinct pool (maximum 24 failed calls and still subject to `ROUTE_FAILOVER_BUDGET_MS`), so a series of retired OpenRouter IDs does not starve an eligible independent provider. Every candidate remains subject to tier, privacy, attachment/tool, token and USD budget controls. Paid tiers keep the existing configured retry cap, and repeated upstream failure is still surfaced clearly if no valid candidate succeeds.


## Independent Quick Free fallback priority (2026-11-06)

If two distinct OpenRouter free models return confirmed HTTP 404 or 429 errors within one Quick Free/guest reply, the next selection prefers already-configured and allowlisted independent free providers. An isolated model failure still tries another OpenRouter model normally. If the direct provider fails, other eligible routes remain available up to the existing per-request attempt limit and time deadline. This does not authorize paid models, bypass privacy restrictions, or defeat token and USD budget controls.


## Quick Free fallback after status-less upstream errors (2026-11-06)

Some failing OpenRouter free-model requests do not include an upstream HTTP status. For Quick Free/guest traffic, three distinct transient model failures (including status-less timeout, unavailable, and busy errors), or two confirmed HTTP 404/429 failures, prioritize configured and explicitly allowlisted independent free providers. One transient failure or two status-less failures do not preempt the next healthy OpenRouter model. This only changes priority among already eligible candidates, within the same per-request retry, deadline, attachment, privacy, token-quota and spend limits.
