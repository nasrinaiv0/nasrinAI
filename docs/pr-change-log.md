## Chat interruption and retry recovery — 2026-12-05

- Distinguish a failed request from a detected offline state. Show actionable reply recovery in the chat and keep server status, error code, and retry hints stable. Retry reuses the saved turn where known and retains edit and voice options. The server restores the original slash skill or professional when regenerating a saved turn.
- Added HTTP regressions for the unavailable reply and restored skills. Syntax and focused chat and skill tests are part of verification. No provider, retention, permissions, or database changes.

## TypeScript runtime source baseline — 2026-12-05

- Make TypeScript the editable source for executable Node, browser, script, and test files. Preserve existing runtime and deployment paths as generated artifacts. Generate the existing strict browser assets separately. Gate tests on source parity and keep generated tests as the only test entry points.
- Includes pinned development-only Node declarations. Preserve the current application and deployment contracts.

## Reserve distinct migration versions for Frontier evidence — 2026-12-05

- Assign versions 089 through 091 to the pending owner evidence, retention, and claim attestation migrations. The workflow stack reserves 086 through 088. Update the corresponding SQL and concurrency test paths.
- Maintain the changed Node, browser and evaluation code in TypeScript. Preserve existing signed coding evidence and frontend verification on main. Production migration, trusted-operator isolation, and paid provider evidence still require acceptance.

## Add first-party coding workflows and full-stack verification — 2026-12-05

- Added six NasrinAI coding workflows for websites, implementation, debugging, review, tests and migrations. The composer exposes slash commands, and Code selects a matching workflow for recognizable requests and continuations. The website workflow connects persistence, API routes and responsive UI in testable steps.
- Reuse the existing authorized workspace, sandbox, model policy and budgets. A coding workflow that edits files and stops early gets one verification reminder. Sandbox command and browser checks resolve the workspace ref, and browser previews include the actual edited files.
- Optional signed, comparable provider evidence can reorder the first choice among eligible paid coding routes. Live OpenRouter capabilities still determine tool compatibility. No live provider scores are bundled. The environment setting is optional, and no database changes are required.
- The Node suite passed 1,397 tests with one skipped integration test. The browser build, secret scan and diff check passed. Regression tests cover premature model completion, stale refs, preview overlays and benchmark evidence integrity.

## Frontier frontend coding and browser verification — 2026-12-05

- Guide the website workflow through responsive layouts, accessible interaction, complete UI states and transitions that respect reduced motion. Use the current workspace snapshot when running a preview and report whether its requested viewport and media preferences were observed.
- Add tablet mode, route selection, light and dark preferences, and reduced motion to the browser tool. Apply an optional validated unified diff in the isolated app sandbox before testing. Return layout measurements alongside accessibility and screenshot evidence.
- Add a Python reference benchmark for phone, tablet and desktop across both color schemes and motion settings. It checks keyboard interaction, focus, overflow, contrast, touch targets and motion, and includes a deliberately regressed fixture.

## Discover the OpenRouter free chat pool for Quick Free — 2026-12-05

- Quick Free and guest chat can route to newly listed OpenRouter `:free` models that support the request. The live catalog verifies additional IDs and leaves out models that cannot accept text chat, attachments, or tools as required. The built-in candidates remain available when discovery fails.
- All OpenRouter attempts continue to require no-training routing. Existing request limits, paid-tier rules, and GPT-6 Luna and direct-provider fallback behavior remain in effect.
- The routing regression exercises two newly listed free models and verifies that both requests deny training when the first returns a data-policy error. The full Node suite passed 1,393 tests and skipped one. No migrations or environment changes are required.

## Require no-training routing on OpenRouter — 2026-12-05

- NasrinAI sends `provider.data_collection: "deny"` on all OpenRouter inference requests, including free chat, web research, media generation, speech, transcription, decisions, embeddings and reranking. Existing provider preferences are respected within OpenRouter's data policy. An OpenRouter route without an eligible endpoint returns an availability error.
- Retired the `OPENROUTER_DATA_COLLECTION` setting. Existing deployments automatically use the stricter policy after release. Updated the privacy notice to version `2026-12-05`. Provider data retention for other purposes remains subject to provider terms.
- Verified against the public OpenRouter API schema. The Node suite passed 1,393 tests and skipped one. The browser build and secret scan passed. Tests used mock inference responses. No database or deployment configuration changes are required.

## Frontier local Auth fixture scan correction — 2026-12-05

- Reproduce exact-head CI secret-scan false positive on runtime-generated fictional signup credential. Construct the JSON request with generated values; preserve the strict scanner and all authentication checks. No credential literal, production change or paid call.

## Frontier final trust acceptance — 2026-12-05

- PR #764 parent e91c13a: fixed local evaluator chroot/PID/network isolation, explicit signer revocation and offline signed spend observation validation. Added owner authorization design and real local Auth/PostgREST acceptance harness. Eight isolation probes, PostgreSQL suite and six responsive checks passed. Paid execution remains hard-disabled; account-specific spend and live signing remain gated. See docs/frontier-intelligence.md. No production changes.

## Frontier trust boundary hardening — 2026-12-05

- PR #764 parent 943c7dfa: close provider execution/admission pending isolation and spending ceilings; add atomic claim RPC, retention, historical key verification, local network namespace runner and duplicate-import reset. Draft migrations 090 and 091. Full scratch database suite, 32-way replay and six authenticated Chromium checks plus rechecks passed. No production changes. See docs/frontier-intelligence.md for limitations and gates.

## Frontier Phase 3 recovery — 2026-12-05

- Reconcile on main 8e0e7157, preserve upstream cancellation and prior PRs. Add signed controlled evaluation approval, strict provider identity and existing spend ledger integration; draft migration 089, owner-only signed evidence import and responsive Benchmark Lab. No paid calls or production changes. PostgreSQL suite and six Chromium device/theme checks passed. Scope and release gates: docs/frontier-intelligence.md.

## Agentic Intelligence 2.0: stop queued tool execution — 2026-12-05

- Scope: `src/chat.js`, `src/tools/registry.js`, `test/tool-cancellation.test.js`, `test/browser-runner.test.js`. A cancelled turn could still dispatch tools after model completion or between validation and invocation. Pass the server-owned abort signal into the tool registry, check it before validation and immediately before dispatch, and stop further tool rounds and confirmation creation when cancelled. Already-started external operations cannot be assumed rolled back; no new permissions, automatic write authorization or retry semantics are introduced.
- Superpowers red-green: two deterministic registry cancellation tests failed on frozen PR #743 (`fe31959a407a28e936f8efda67c438156adc9fa9`) and passed after repair; 39 focused tool/chat/router tests passed. Initial full suite caught one source-shape assertion in browser-runner; updated it to require both the existing server-owned conversation/deadline and abort signal. Focused compatibility tests passed (9/9); final full Node 22 suite 1,345 passed, 0 failed, 1 skipped. 35 Python tests passed; npm audit reported zero findings, secret scan, syntax and diff check passed.
- PR #743 and #744 exact-head CI and previews passed. Re-ran frozen #744 Chromium layout fixture: 56/56 geometry checks, seven viewport sizes, eight panels; six fresh screenshots captured. Additional live app fixture measured composer widths 296/366/722/835/880/880/793px for 320/390/768/1024/1440/1280/844px viewports, 16px input text, 44px touch send buttons, 40px non-touch send buttons, zero page overflow. Image creation disabled in synthetic configuration, so attachment menu geometry not verified. No new frontend modifications in this PR.
- Stacked draft targeting frozen #743, preserving #738, #739, #740, #743 and #744. Next architecture gates: persistent tenant-scoped checkpoints with retention and erasure semantics, durable idempotency keys for external side effects, recovery with explicit uncertain outcomes, bounded self-correction and evidence validation, existing memory/RAG isolation; do not claim those are implemented by this patch. Independent Claude review: investigate queued versus in-flight tool cancellation, concurrent groups, confirmation race, token/spend settlement, completion and streaming. No database, legal, production, dependency or deployment configuration changes; no merge/publication.

## Cancel safely during provider spending reservation — 2026-12-05

- Scope: `src/ai/router.js`, `test/router-reservation-cancellation.test.js`. On frozen PR #740 (`c4e7005c44175f80d1d2decff888528cacdd6959`), cancellation during asynchronous spend reservation could still invoke a provider. Recheck cancellation after reservation and before invocation, release only the unused hold using the existing spend hook, and record attempts only when invocation starts. Preserve earlier attempts and conservative accounting. A release failure leaves the hold intact and does not restart generation.
- Superpowers red-green: two deterministic reservation race tests failed on the frozen parent and passed on candidate; 28 focused tests passed. Full isolated Node 22 regression: 1,343 passed, 0 failed, 1 skipped. Python service suite: 35 passed. npm audit reported zero findings, secret scan, syntax and diff checks passed. Synthetic providers and budget fixtures only; no live usage or production credentials.
- This is a stacked draft targeting the frozen #740 branch, not main, to avoid duplicating its cancellation guard. No change to #738, #739 or #740 heads; no dependency, legal, schema or production configuration changes. Independent review: check reservation exceptions, release failure, completion/streaming races, token and spend settlement and tool-side-effect cancellation. Keep draft until exact-head CI and review; rollback by reverting the new PR after integration.

## Stop cancelled chat requests before provider failover — 2026-12-05

- Keep the Library retention test checking for the private excerpt while avoiding false matches on unrelated IDs and timestamps.
- Scope: `src/ai/router.js` and `test/router-cancellation.test.js`. A cancelled request could reach provider invocation or retry another provider when a cancellation coincided with a retryable upstream failure. Check the abort signal before the invocation/reservation path and classify an upstream provider error as stopped when the request has been cancelled. Preserve conservative token accounting when an earlier provider attempt already occurred.
- Superpowers red-green evidence on base `728ace37594f32e767c91a2cdc22e4a0143a5202`: two initial cancellation tests failed on the unchanged base; a third accounting regression failed on the intermediate patch and passed after correction. All 26 focused router/gateway/chat tests passed. Full Node 22 candidate regression: 1,336 passed, 0 failed, 1 skipped (1,337 total). Python service tests: 16 passed; dependency audit: zero reported vulnerabilities; repository secret scan and diff check passed.
- PR #739 remains untouched at `b06cf0612d8a925b5dd254fd313704afb67d1327`; its database, application, dependency and documentation jobs passed and its exact-head Vercel preview was READY. Separate loopback fixture on that checkout captured settled sign-in screenshots at 320x568, 390x844, 768x1024 and 1280x640 with reduced motion enabled: no horizontal overflow, 48px input and button, 16px input text, and expected 503 auth_unavailable. Screenshot transfer was incomplete; pixel-level visual review remains pending. No real accounts or production credentials were used.
- Main advanced during this work to `4ed561a590b3f693ca9b072e1a3a124e99765549`. The candidate was reapplied in an isolated worktree, preserving the upstream changelog and unchanged router/test blobs. Refreshed validation: 26 focused tests passed, 1,341 Node tests passed (0 failures, 1 skipped), 35 Python tests passed, JavaScript syntax, secret scan, dependency audit and diff check passed.
- Preserve ordinary fallback, authorization, sensitive-data routing, provider eligibility, retry budgets and spend settlement. This is a narrow cancellation repair, not a full chat or frontend rewrite. Independent Claude review required: examine cancellation during spend reservation, provider completion and streaming, error normalization, attempt accounting, and subsequent fallback eligibility; compare frontend findings with PR #738 before implementing UI changes. No dependency, schema, policy, production configuration or release changes. Rollback: revert this PR. Keep draft until exact-head CI and independent review.

## Unified User Dashboard & AI Workforce architecture — 2026-10-30

- Added `docs/architecture/unified-user-dashboard-ai-workforce.md`: target architecture for `dashboard.nasrinai.com`, shared control/execution planes, user workspaces, versioned AI professions, declarative workflow runtime, metadata-driven CRM, Required Attention Center, recruitment workflow guardrails, preview/test/deploy lifecycle, metering/billing, security, implementation phases, and acceptance tests.
- Updated `docs/CLAUDE_MASTER_PLAN_SUMMARY.md` and `docs/CLAUDE_MASTER_PLAN_INDEX.md` with scope, architecture decisions, status, naming risks, and next audit requirements.
- Status: documentation only. No application code, database migrations, tests, deployments, or production behavior changed or verified.

## Frontier Intelligence Phase 2 — 2026-12-05

- Add opt-in shadow policy observer, signed held-out grading, timeout and identity checks, conservative ranking and offline verified Benchmark Lab. Two private local suites measured 80/80 tasks; no provider scores or production changes. Preserve prior PRs and existing policy, council, budget, artifacts and approval flows. Evidence and review gates: docs/frontier-intelligence.md.

## Frontier benchmark integrity foundation — 2026-12-05

- Extend existing benchmark with an unmeasured 14-area catalog and offline CLI. Reject malformed, inconsistent, duplicate and empty evidence without publishing invalid scores or deltas. Record baseline and review gates in docs/frontier-intelligence.md. No routing, UI, dependency, legal or database changes.

## Browser TypeScript pilot: theme bootstrap - 2026-12-04

- Move the early appearance script to `browser/theme.ts`. Keep the generated classic script at `public/theme.js` so existing HTML and Vercel CDN routes continue to load it. A malformed browser preference now leaves the other saved preferences intact.
- Pin a dev-only TypeScript compiler and have `npm test` reject a stale generated asset. No runtime package, Node version, database, hosting configuration, authorization, secret, or data-policy change. Revert the PR to roll back.
- Verified in a Node 22 Vercel Sandbox: strict browser build, two bootstrap regression tests, intentional stale output rejection, reproducible generated output, and zero npm audit findings. The malformed-storage test reproduced the bug against the old script. Full GitHub CI and preview checks are tracked by the draft PR.
- **Navigation regression follow-up:** The first CI run caught a test that matched the old JavaScript source text. Verify the generated script in a browser-like JavaScript context so missing, false and string values keep the bar hidden, while a saved boolean true opts in. All eight local theme and navigation tests passed; refreshed PR CI covers the full suite.

## PR #733 — import Superpowers development skills — 2026-12-04

- **Skill import commit `302008dad3b7f42cbd0fae1d21c98aa18ff569b8`:** Add the 15 published Superpowers skill packages under `.agents/skills/` from `obra/superpowers@22f0b463e7a5e579904dd6211a520321035526f7`. Preserve the 80 upstream skill files, their executable modes, and the MIT license. Update the directory index. All 27 existing skills remain available.
- **Impact:** The skills are discoverable by compatible development agents. The import includes optional helpers and excludes plugin manifests and hooks. It changes no app routes, authentication, database schema, production configuration, or dependencies.
- **Verification:** Compared upstream and destination blob hashes and modes, validated all 15 skill headers, and passed syntax checks for nine Bash files and three JavaScript files. The initial CI test and database jobs passed. Documentation Gate flagged the missing entry, and the dependency audit flagged `cross-spawn@7.0.6` from the unchanged base lockfile.
- **Documentation follow-up:** This entry records the initial import and resolves the missing-changelog finding. The latest PR checks remain the release gate. Roll back by reverting PR #733.
- **Dependency audit follow-up:** Sync the merged fix from PR #734 into this branch. The synced lockfile uses `cross-spawn@7.1.2`, and the existing audit threshold remains in force.
- **Python integrity check:** Preserve the pinned Superpowers files and add a standard-library check for the 15 skill entrypoints and license. Sync the latest main Python test workflow so it runs the new check. Python 3.12 validated the real import and passed five tests, including missing and malformed metadata fixtures. No website or deployment changes.
- **Release review:** The pinned archive matches the 80 imported files and executable modes and the MIT license. The Python integrity check reads metadata only. App runtime source and developer-tool discovery paths are separate.

## Python web services and browser stability — 2026-12-04

- Add opt-in Python page-preview metadata with a JavaScript fallback. Keep the public API and image validation in Node. Keep crawl and citation fallbacks local after a failed Python request.
- Decode valid DOI escapes without aborting on unreadable bytes. Preserve available Crossref authors when an entry is empty. Move citation formatting and creative shortcuts to TypeScript, and handle incomplete dates and trailing hyphens in author initials.
- Share path restoration between the Vercel function and Node server so the rewritten sign-in status and health routes reach the application in either entry point. Regression tests cover that route, the Python protocol, and the browser output. No database migrations are required.

## Continuous Intelligence retrieval and quality gate — 2026-12-04

- Apply the official HTTPS host allowlist before limiting public keyword candidates and skip private queries before contacting storage or the embedding provider.
- Add offline scoring of complete answer bundles and block individual regressions, mismatched coverage, unsafe answers, and missing retrieval evidence. A local chat test verifies official excerpts reach the model with citations.
- Persist a stage code for partial scheduled runs that previously showed no reason. No database schema change is required.

## Artifacts: preview and run code in the chat — 2026-12-04

- Owner request: NasrinAI can create advanced artifacts and run and preview code inside the chat.
- Finished ```html/```svg blocks get **Preview** (a live page in the chat, Reload, Full screen, Download); ```js blocks get **Run** (console output); ```python blocks get **Run** through the server's existing isolated Vercel Sandbox (`POST /v1/code/run`, signed-in only, same hourly limit as the `run_code` tool). `public/artifact.js` (typed with `// @ts-check` + JSDoc), buttons in `public/format.js`, handler in `public/app.js`, styles in `public/app.css`.
- Isolation: `public/artifact/frame.html` runs in `<iframe sandbox="allow-scripts">` (opaque origin: no cookies, storage, API or navigation) with its own `ARTIFACT_CSP` (`src/http/headers.js`, `vercel.json`): no network, forms, frames or external resources; only NasrinAI may frame it. JavaScript runs in a Worker and is stopped after 10 seconds. The app page keeps its strict policy; `frame-src` gained `'self'` to embed the frame, and the page policy no longer applies to `/artifact/`.
- `src/ai/prompt.js`: asks for one complete, self-contained HTML document for pages/apps/demos (external resources are blocked) and never to claim code ran unless a tool ran it.
- Privacy Notice updated (Run button; Preview/JS run stay in the browser) and version bumped to 2026-12-04 (`LEGAL_PRIVACY_VERSION`). Terms unchanged.
- Tests: `test/artifacts.test.js` (7: buttons only on finished blocks, frame isolation rules, CSP contents, vercel.json/server header parity, `/v1/code/run` auth/validation/runner, prompt). Checked in Chromium: interactive HTML preview works, `document.cookie` → SecurityError, `fetch` blocked, JS console output, `while(true)` stopped after 10 s with the chat responsive, guest Python run → "Sign in to run code.", phone layout and full screen without overflow.
- Docs: `docs/artifacts.md`, `CLAUDE.md`. Rollback: revert.

## Warm welcome greeting and touch/Retry polish — 2026-12-04

- Owner request: instead of "Hi, I'm Nasrin.", NasrinAI greets the person warmly and briefly. The welcome now says "Good morning." / "Good afternoon." / "Good evening." / "Hello, night owl." with "How can I help today?" (or "tonight?"), from the device's own clock (`greetingFor` / `renderGreeting` in `public/app.js`). It refreshes on every new chat and when the tab comes back. No name, location or other personal data is read or sent (the server only gives the browser the email address; a name greeting would need an owner decision). Without JavaScript the page says "Hello there."
- `public/app.css`: Retry under a failed reply is a compact pill sized to its label (it was stretched across the whole column). On touch screens the reply actions (play, copy, share, save, details, regenerate) are 40×40px targets instead of 32×36px (36px on phones under 360px wide, so they stay on one row); mouse layouts keep the compact row.
- Tests: `test/welcome-greeting.test.js` (greeting by hour for all 24 hours, short copy, no personal data in the greeting code, refresh on new chat/tab return; Retry and touch-target rules). Checked with Playwright at 1280×640 (light/dark), iPhone 13 and 320×640: no horizontal overflow, actions on one row, Retry 64×44px on phones. No server, data or legal change.

## Fix: Python functions missing from Vercel builds — 2026-12-04

- Found on production after #737 deployed: `/api/py/read_link` and `/api/py/cite` answered 404, and the build log had no Python step. #737 had replaced each file's top-level `class handler(BaseHTTPRequestHandler)` with `handler = make_handler(...)`, and Vercel only deploys a Python file that defines that class (or `app` / `def handler`) at the top level. The site kept working: Node fell back to the JavaScript reader and citations.
- `api/py/read_link.py`, `api/py/cite.py`: the literal `class handler(BaseHTTPRequestHandler)` is back, delegating to `serve()` in `nasrinai_ai/endpoint.py` (which replaces `make_handler`). Behaviour is unchanged: secret gate, 8 KB limit, no logging, plain 500 without a trace.
- Tests: `test/test_py_cite.py` now checks that every file in `api/py/` defines exactly one top-level `class handler(BaseHTTPRequestHandler)`, so this cannot regress; the no-trace 500 test uses a real handler class. Both handlers were also checked over HTTP locally (fail closed with 503 when no secret is set).
- Verify after deploy: the build log shows "Compiling Python bytecode", and `/api/py/read_link` and `/api/py/cite` answer 401 without the secret. Rollback: revert (the JavaScript fallback keeps working either way).

## Fix: whole API answering 404 on Vercel (framework preset) — 2026-12-04

- Owner report: models, professions, chats, sign-in and other core functions do not work on nasrinai.com. Production evidence: `/v1/models` (and every `/v1/*` route) answers 404 on all deployments built since Vercel was reconnected to GitHub; the build log says "Using server.js as the root entrypoint". The project's Framework Preset is "Node", so Vercel runs `server.js` for every request and does not build `api/index.js`; the `/v1/*` rewrites to `/api/index?__path=…` then reach an app that does not know that path. The page itself (static `public/`) still loaded, which is why the site looked up but nothing worked. The same build also crashes on Preview, because `server.js` exits when its configuration is incomplete.
- `vercel.json`: `"framework": null` selects the "Other" preset, as the app is built for (`docs/` and `api/index.js`: `public/` on the CDN, `api/index.js` and the other `api/` functions, Python functions under `api/py/`). It overrides the dashboard setting, so the preset cannot drift again.
- Tests: `test/vercel.test.js` checks that `vercel.json` pins `framework: null` and keeps the `/v1/*` rewrite to `/api/index`.
- Verify after deploy: the build log no longer says "Using server.js as the root entrypoint"; `/v1/models` answers 200 JSON on production; sign-in, chat and Professionals work. Rollback: revert (that restores the broken "Node" preset behaviour).

## Fix: free-model 429s blocked the GPT-6 Luna fallback ("cannot answer right now") — 2026-12-04

- Owner report (phone screenshot): "hi" → "NasrinAI cannot answer right now." Production logs for that turn: four Nemotron `:free` models were not in OpenRouter's live catalog (rejected locally, no request sent), then `google/gemma-4-26b-a4b-it:free` and `google/gemma-4-31b-it:free` answered 429. Two 429s marked the whole OpenRouter gateway unavailable for the turn, so the designed GPT-6 Luna fallback for free Quick (`quick-free-fallback`, "the backup for any task once every eligible free model has failed") was skipped and the turn failed.
- `src/ai/policy.js`: a 429 where every attempted model is an OpenRouter `:free` variant is the free tier's own limit, not a gateway outage, so it no longer marks the gateway unavailable; the free pool is still exhausted and Luna is then tried. 429s on paid models, 401/403, 402 and 5xx keep the shared-outage rule unchanged.
- Tests: `test/gateway-reliability.test.js` — free-model 429s reach the Luna fallback (failed before the fix); paid-model 429s still stop after two distinct models. All 11 existing gateway tests unchanged and passing.
- Cost: Luna is a paid model; it runs only when every free model has failed, which is the behaviour already documented in `src/ai/policy.js` and the model registry. Rollback: revert.
- Not changed here: the four Nemotron `:free` IDs in `src/config.js` are no longer in OpenRouter's live catalog (they fail locally at no cost); replacing them needs a live catalog check (the manual "Verify OpenRouter models" workflow).

## Adaptive dialog dimensions for mobile, tablet and desktop — 2026-12-05

- Scope: `public/app.css`, `scripts/qa-responsive-panels.mjs`, and synthetic screenshot evidence in `docs/evidence/responsive-panels/`. Replace fixed 26rem tablet/desktop dialog widths with shared responsive sizing tokens. Mobile retains bottom sheets; tablet uses 448px sign-in, 512px general dialogs and 576px library at 768px; desktop uses 480px, 608px and 704px respectively at 1440px. Limit tall settings/plans/history panels to the available dynamic viewport and use screen-appropriate spacing. Existing animation, reduced-motion behavior, markup, legal content and permissions are preserved.
- Reproduced the original fixed widths and short-viewport overflow in real Chromium. After settling animations, baseline settings/plans extended below 1280x640 and 844x390; candidate passed 56 geometry checks across 7 viewports and 8 dialog types. Browser layout fixture blocks app.js to isolate HTML/CSS from asynchronous state; not a full interaction or live authentication test. Captured and inspected three settled sign-in screenshots (resized JPEG copies for evidence). No real accounts, data or external AI calls.
- Rechecked against the TypeScript runtime baseline in Chromium and Playwright WebKit. The layout fixture isolates the shipped HTML and CSS. Signed-in dialog behavior and native Safari were outside this fixture. The QA script now has a canonical TypeScript source and retains its existing runner path.

## Video Studio continuity bible — 2026-10-30

- Extended the Director & Shot Planner with editable character, location, important-prop, and continuity-rule notes.
- Applying continuity appends the current bible to every shot prompt; shot plan generation applies existing notes automatically.
- Continuity notes are saved in feature-scoped localStorage and included in the detailed adoption document. These are textual prompt references, not generated reference imagery or automated visual continuity checks.
- Added regression markers for the new controls. Latest CI rerun pending.

## Video Studio Director workflow implementation — 2026-10-30

- Added `public/video-studio-director.js`, loaded from `public/video-studio.html`, with a responsive Director & Shot Planner for short drama, music video, product ad, and social-short outlines.
- Shot prompts are editable; users can remove shots, populate the existing video prompt field, save/reuse/delete local prompt-library entries, and export a versioned JSON shot plan. Plan export is not video rendering and does not automatically call a paid generator.
- Uses feature-scoped localStorage keys and bounds for user-entered text; validates restored prompt-library shape and does not store provider credentials or auth tokens.
- Added `test/video-studio-director.test.js` and detailed status/limitations in `docs/video-studio-drama-studio-feature-adoption.md`.
- Validation: JavaScript parser check passed in the implementation session. CI, full test suite, and browser/mobile runtime behavior are still pending. This is the first workflow slice, not completion of the entire Drama Studio-inspired backlog.

## Video Studio Drama Studio-inspired feature adoption plan — 2026-10-30

- Added `docs/video-studio-drama-studio-feature-adoption.md`, a planning-only, prioritized and test-gated backlog for timeline editing, Director/creator workflows, prompt and workflow libraries, asset provenance, and production-safe export.
- The plan explicitly records that arbitrary multi-clip visual composition is not yet proven in the server render path; do not advertise full-timeline MP4 export until implemented and verified.
- Security acceptance criteria require project/tenant isolation, private storage, short-lived signed URLs, server-side media validation, existing auth/entitlement/quota/spend controls, and tests proving unrelated project/chat context and secrets are excluded.
- Licensing note: the reference repository identifies as GPL-3.0-only. Adopt product concepts only; do not copy code, assets, branding, artwork, or workflows without an explicit licensing review.
- No application code, tests, schema, migration, dependency, or runtime behavior changed in this PR. Initial Documentation Gate failed because this changelog entry was missing; the gate must be rerun on the resulting head.

## Director styling and continuity release fixes — 2026-12-05

- Load Director CSS as a same-origin stylesheet under the existing content security policy. Use CSS for responsive fields and respect reduced motion when moving to the generator.
- Restore the local Director plan title and keep all continuity categories represented in bounded prompts. Include the full notes in the JSON export and preserve the original shot text when notes are cleared.
- Restore visibility of Create, Timeline, and Export through the existing unified Studio navigation.
- Maintain the Director browser module and its regression test in TypeScript. Chromium passed the normal workflow at 390px, 768px, and 1440px, including stylesheet CSP, keyboard action, reload persistence, a capped generator prompt, and full JSON export.

## UI fixes: welcome screen, desktop header, consent dialog — 2026-12-04

- Owner report (photo of nasrinai.com on a laptop): the message box covered "Hi, I'm Nasrin." Reproduced locally at 1280×640: the desktop composer was lifted a fixed 150px while the chat only reserved room for the composer itself.
- `public/app.css`: the composer's lift is now one variable (`--dock-lift`, at most 150px on the welcome screen and 50px in a chat, less on short windows) and the chat reserves it too, so the greeting and the last reply are never under the composer; short desktop windows get a smaller hero. The desktop top bar keeps a minimum height, so the centred "Nasrin" title is no longer cut off at the window edge or drawn over the first message. Unlit model-meter bars have more contrast so the meter no longer looks like a broken icon. Rail links are never underlined (Studio was).
- `public/index.html`: the desktop rail shows the Nasrin ball mark instead of a letter "N" (owner logo decision). The consent checkbox text is one wrapped line instead of three columns.
- `public/app.js`: the Guest dialog's second line no longer repeats its title ("You're using NasrinAI as a Guest."). Legal and notice wording unchanged.
- Guest dialog on short screens: wider sheet and higher start, so the checkbox and Continue fit at 1280×640 without scrolling.
- Tests: `test/adaptive-desktop.test.js` now checks the lift contract (same 150px/50px maximums, chat reserves the lift, no fixed offsets left). Checked with Playwright at 1366×768, 1280×640, 390×844 and 320×640, light and dark; no horizontal overflow. No data, legal or server change.

## Python AI services, phase 2a: citations — 2026-12-04

- Owner request (continue the Python migration, `docs/python-ai.md`): the citation lookup (`src/web/cite.js`) now also runs as a Python function.
- `nasrinai_ai/web/cite.py`: Python port that reads pages with the phase 1 SSRF-safe reader, parses publication tags and JSON-LD, and asks Crossref for DOI records; helpers reproduce the JavaScript value rules. `api/py/cite.py`: the internal function at `/api/py/cite`.
- `nasrinai_ai/endpoint.py`: the shared fail-closed gate (Bearer `PY_AI_SECRET`, 8 KB body, JSON object) and HTTP handler, now used by both Python functions; an unexpected error answers a plain 500 without a trace. `api/py/read_link.py` uses it with unchanged behaviour (phase 1 tests unchanged and passing).
- `src/web/py-ai.js` (`createPythonCite`), `src/web/cite.js` (`remote`), `src/config.js` (`PY_CITE`, address derived from `PY_AI_URL`), `src/main.js`: opt-in, after the Node rate limit; only a well-formed citation from Python is used, otherwise the JavaScript lookup answers. Injected test networks never go to Python.
- Tests: `scripts/py-parity/cite.mjs` generates `test/fixtures/cite-parity.json` from the JavaScript parser (11 DOIs, 14 names, 16 pages, 5 Crossref records); `test/test_py_cite.py` (19 Python tests: parity, JavaScript value rules, lookup flow, Crossref client, endpoint gate, no-trace 500) and `test/py-ai-cite.test.js` (5 Node tests: parity, client, Python-first, fallback, config).
- No new data collected or shared (same page/Crossref requests as before), no migration, no new packages; legal docs unchanged. Rollback: `PY_CITE=false`, or revert the PR.

## Patch the transitive cross-spawn dependency — 2026-12-04

- Refresh the locked `cross-spawn` package from `7.0.6` to `7.1.2` through the existing `execa` range. This addresses GitHub advisories `GHSA-ghv9-86vm-4v8m` and `GHSA-m6qr-m48x-3xhh`. `package.json` and the other lockfile records are preserved.
- Local verification at the current production source revision reproduced the audit failure on the base lockfile. The candidate passed registry integrity comparison, `npm ci --ignore-scripts`, a byte-identical lockfile regeneration, and `npm audit --audit-level=high` with zero findings.
- This branch changes no application code, credentials, production configuration, or migrations. GitHub CI remains the merge gate. Revert the update if install compatibility regresses. The production quota startup failure is tracked independently.

## Python AI services, phase 1: link reader — 2026-12-04

- Owner request: move NasrinAI's AI work to Python (skills, RAG, agents, crawl/fetch, research), keep auth, payments, NCC and Connect in JavaScript, and move the browser app to TypeScript later. Recorded in `docs/decisions/005-python-ai-services.md` (amends ADR-002 for Python services: standard library first, packages only by ADR). Plan and phases in `docs/python-ai.md`.
- `nasrinai_ai/web/read_link.py` + `api/py/read_link.py`: Python link reader and same-site crawl as a Vercel Python function. It uses only the standard library and connects to the exact public address it checked. The endpoint needs `PY_AI_SECRET`; without it every request is refused.
- `src/web/py-ai.js`, `src/web/read-link.js`, `src/config.js`, `src/main.js`: opt-in `PY_LINK_READER` (with `PY_AI_URL`, `PY_AI_SECRET`). When Python cannot answer, the JavaScript reader answers with the same checks. Off by default, so there is no behaviour change on deploy.
- Fix found by the parity tests: the JavaScript URL check let `localhost.` (trailing dot) through. The connect-time address check still blocked it; the URL check now refuses it too.
- Tests: `test/fixtures/read-link-parity.json` (generated from the JavaScript reader), `test/test_py_read_link.py` (16 Python tests: parity, DNS-rebinding pinning, redirects, size and type limits, crawl, endpoint auth), `test/py-ai-reader.test.js` (5 Node tests). CI runs the Python tests.
- No schema migration, no new packages, no data-collection change (legal docs unchanged). Rollback: `PY_LINK_READER=false`, or revert the PR.

## PR #732 — prevent spurious tool gating for numeric writing prompts — 2026-11-06

- A/B live Vercel Sandbox test after #731: `Explain the role of the water cycle in fifteen words.` answered successfully, but `Explain the role of the water cycle in 15 words.` returned `ai_unavailable` (streamed HTTP 200 with a `start,error` sequence). This was not a cold-start issue: `MAY_NEED_TOOLS` matched **every digit**, making harmless numeric writing prompts tool-enabled and excluding the operational Cloudflare Workers AI backup (which does not support tools). Repeated provider model fallback alone could not resolve this capability mismatch.
- `src/chat.js`: remove the unconditional `\d` trigger in `MAY_NEED_TOOLS` and replace it with a narrowly scoped arithmetic-expression matcher (for example `2 + 2` or `12 multiplied by 3`). Explicit tool intents (calculate, compute, time/date, conversions/units, searches, attachments, etc.) remain recognized. The deterministic logic engine still handles simple arithmetic before model routing.
- `test/chat-numeric-tool-routing.test.js`: regression coverage for numeric prose not requiring tools, explicit tool intents, and successful numeric prose via a fake text-only non-tool-capable provider.
- Security and compatibility: existing tool permissions, tool capability checks, sensitive-data rules, rate/token/USD controls, and tool confirmation remain enforced; this does not authorize new tools or providers. No schema migration, secrets, or environment changes.
- Live production can still fail if all eligible providers fail, required data persistence is unavailable, or limits are reached; user-visible streaming error behavior remains explicit. First full CI identified an existing arithmetic tool-round test that depends on `2 + 2` enabling tools; the focused arithmetic expression match fixes that regression while keeping numeric writing text-only. The updated full CI, preview and multi-turn Vercel Sandbox live checks are required before release. Rollback by reverting PR #732.

## PR #731 — Quick Free fallback on status-less upstream outages — 2026-11-06

- Reproduced again after #730 on Vercel Sandbox, live production: one of six **fresh guest first replies** failed with streamed `ai_unavailable`; five succeeded. The failing trace contained multiple OpenRouter `unavailable` errors with **null HTTP status**, then HTTP 429s, while independently configured Cloudflare Workers AI was responding to subsequent requests.
- `src/ai/policy.js`: prefer an existing, explicitly allowlisted independent free provider after **three distinct transient free-model failures** on OpenRouter, including status-less timeouts/unavailable/busy errors, or after **two confirmed 404/429 errors**. An isolated outage and two status-less failures keep healthy OpenRouter model failover available.
- Does not extend free or paid entitlements, change sensitive-data routing, alter attachment/tool gates, bypass spend/token reservations, or remove the attempt/time budgets. No new credentials or database migrations.
- Added two regression tests in `test/gateway-reliability.test.js` to cover status-less failures and healthy third-model behavior; previous tests remain. CI, Vercel Preview and post-merge first-turn stress tests required.
- Rollback: revert PR #731; there is no data migration.

## PR #730 — prioritize independent Quick Free fallback after repeated retired models — 2026-11-06

- Live production smoke tests after #729 still showed a first streamed reply failing `ai_unavailable`, then two replies succeeding through Cloudflare Workers AI. Vercel logs showed six OpenRouter model failures, several HTTP 404s and HTTP 429s, before the user-facing failure. An eligible direct backup existed but was not reached on that turn.
- `src/ai/policy.js`: after two distinct explicitly failed OpenRouter Quick Free model IDs with HTTP 404 or 429, choose a separately configured, allowlisted direct free provider ahead of remaining OpenRouter free models; if direct fallback fails, continue eligible remaining routes within existing attempt/time budgets. Do not prioritize direct on one isolated model failure or status-less adapter errors.
- Retains Quick Free/paid restrictions, privacy, tool/attachment capability gates, spend reservations, and the existing hard failover wall clock. No database migrations, secret/config changes or new paid entitlements.
- Regression tests added for repeated 404s triggering early direct failover and one isolated 404 preserving healthy same-provider routing. Updated the previous large-pool regression to expect earlier direct selection rather than spending every old static retry slot. CI and Preview required before merge, live post-deploy smoke gate.
- Rollback: revert PR #730; no data migrations.

## PR #729 — Quick Free live-pool failover budget regression — 2026-11-06

- Reproduced on production after PR #728: one streamed user request returned `ai_unavailable` after OpenRouter reported model 404s and rate limits, while the next request succeeded with an independently configured direct Cloudflare Workers AI model. Required provider credentials and budget settings were not changed.
- `src/ai/policy.js`: size Quick Free's bounded failover allowance from the **actual eligible distinct candidate pool**, including verified live-listed free OpenRouter models and separately allowlisted direct free providers. Previously `ROUTE_LEVEL_n` and a small static cap could stop retries before the independent backup was reached.
- Preserves Quick Free and paid-tier entitlements, private-data and tool capability gates, shared USD reservations, caller token allowance, explicit Stop, and the existing wall-clock failover deadline. It does not create new paid routes or make unavailable providers work.
- Added a regression test that simulates six unavailable OpenRouter free models with a short configured static route, and verifies one independent allowed provider can answer after the static retry limit. Full CI, Vercel preview, and post-merge live smoke tests required before release.
- No migration or environment-variable change. Rollback: revert PR #729; no data rollback.

## Chat response resilience: optional dependency failures — 2026-11-06

- Chat now isolates failures from auxiliary knowledge, memory, Library, previous-chat and community context retrieval. A single failed optional source no longer aborts an otherwise answerable chat; it is logged with a safe source/kind label, without user content. Knowledge-only business tenants still fail closed when their required business-knowledge lookup fails.
- Per-link read failures and optional site crawl failures return a clear unavailable-data marker and do not invent fetched sources. Optional storage retention sweep failures do not block message creation.
- A successfully saved assistant reply is returned even when memory consolidation, web-answer archiving, or guest learning fails. User messages and replies still require successful persistence; quotas, per-provider USD reservations, authentication and plan checks remain mandatory.
- Files: `src/chat.js`, test-only `test/helpers.js`, `test/chat-resilience.test.js`, `docs/chat.md`, `docs/pr-change-log.md`. Added five end-to-end regression cases for context, post-save hooks, archive, failed links, and retention cleanup. Full CI and preview tests must pass before merge.
- No schema migration or new production secrets. Roll back this PR if optional source availability reporting regresses; never bypass required private tenant knowledge. Remaining limitation: if every eligible AI provider fails or mandatory database writes/usage allowance checks fail, the chat still returns a clear error and allows retry.

## PR #727 — chat gateway failover and pinned engineering skills — 2026-11-06

- **Implementation commit `4e4bd18b4553222f78179e14cedf470ec56e33e2`:** `src/ai/policy.js` now stops retrying OpenRouter models after an upstream 401/403 or two distinct-model failures in the same 402, 429 or 5xx class within a chat turn. Status-less transient failures stay model-specific. It moves to independently configured and eligible direct providers; HTTP 400/404 remains model-specific. The bounded Quick failover attempt budget now accounts for configured independent free candidates.
- **User impact:** Fewer stalled/failed replies when OpenRouter has an account or shared gateway problem. No new models, secrets, paid entitlements, or external access are granted. Missing or unconfigured independent fallbacks still produce an explicit retryable failure rather than a fabricated answer.
- **Development skills:** Added 27 stable engineering/productivity skill packages to `.agents/skills`, pinned to `mattpocock/skills@4ae2317`, retaining MIT attribution and references. Experimental/deprecated content excluded. These are coding-agent instructions, not website runtime tools or new chat-user privileges; reviewed third-party instructions should be treated as untrusted data.
- **Tests:** Six route regression tests included (four original scenarios passed 4/4 in Vercel Sandbox before this follow-up; the fifth and the full suite require fresh validation). Earlier CI exposed two fallback regressions, corrected by keeping status-less errors model-specific; full recheck pending. Previous four tests with imports from main (`node --test test/gateway-reliability.test.js`); syntax checks passed. Live production smoke verification passed 4/4 streaming replies on the previous production build, not the PR build. Full GitHub CI, deployment preview and post-merge production smoke test remain required release gates.
- **Security and operations:** Existing tenant, tier, privacy, budget and token controls remain in force; no database migration, production configuration change, or credential rotation. New status-only warning metadata excludes prompts and secrets. Risk: fallback choice after shared gateway errors. Rollback: revert PR #727; no data rollback needed.
- **Documentation follow-up commit:** This entry and `docs/routing.md` clarify the behavior and distinguish development-agent skills from product runtime capabilities.

## Cost-optimized coding pipeline: merge #719 fixes, finite security bounds — 2026-10-31

- Merged the updated #719 (finite Vercel-configured security bounds, adapter fixes, MOVO route fix, explicit test limits) into this branch; conflicts resolved in `src/chat.js`, `src/config.js`, `test/helpers.js`.
- `src/config.js`: retired `AI_MAX_REPLY_TOKENS` reader removed (per-level route limits are authoritative); `.env.example` no longer suggests disabling shared input guards.
- `test/coding-pipeline.test.js`: flag off by default, stage budget cannot drop the independent review, flag-off coding chat makes exactly one model call.
- `src/chat.js` parses (`node --check`); `npm test` passes locally except the FFmpeg test that needs the binary. The pipeline stays OFF (`CODING_PIPELINE_ENABLED=false`); release gates in `docs/CLAUDE_HANDOFF_COST_OPTIMIZED_CODING_PIPELINE.md` still apply.

## Safety-first USD budget enforcement — 2026-10-31

- `AI_BUDGET_*` settings (Vercel), required in production; per-call holds in the shared ledger (migration 025) before every paid model attempt, settled to provider-reported cost; free models hold nothing; request ceiling toggle never disables daily/weekly/monthly limits; `budget_unavailable` vs `budget_reached`.
- Files: `src/config.js`, `src/main.js`, `src/chat.js`, `src/ai/{policy,router,budget,provider-billing}.js`, `.env.example`, `docs/audits/USD_BUDGET_ENFORCEMENT_SAFETY_PLAN.md`. Tests: `test/usd-budget.test.js`; production config fixtures updated.

## Vercel-owned limits: keep security bounds finite, fix adapters and tests — 2026-10-31

- `src/config.js` + `src/http/app.js`: request-body, message and history limits are set in Vercel (`JSON_MAX_BODY_BYTES`, `MESSAGE_MAX_CHARS`, `AI_HISTORY_CHARS`) but always stay finite: blank or invalid keeps the safe default with a warning. Before, every JSON route without its own limit accepted unlimited bodies. The limits are read before the warnings list is frozen (an invalid value no longer crashes start-up).
- `ROUTE_LEVEL_n_HISTORY_CHARS` 0 = the shared `AI_HISTORY_CHARS`; reply caps 0 = no application cap.
- `FILE_REPLY_MIN_TOKENS` and `PLANNING_COUNCIL_MAX_TOKENS_PER_CALL` are parsed in `src/config.js` (no `process.env` reads in `src/chat.js`).
- Adapters: OpenAI omits `max_completion_tokens` when no cap is set (no `NaN`); Anthropic sends `ANTHROPIC_MAX_TOKENS` (required by its API) when no cap is set.
- Includes the MOVO route fix (#724). Tests: explicit Vercel-style limits in `test/helpers.js` and `test/routing.test.js`; new config and adapter tests; OpenRouter test updated for the operator-set limit.

## Fix MOVO GPT-6 Luna route and test-config speech default — 2026-10-31

- `src/ai/policy.js`: MOVO-scoped requests keep the approved `openai/gpt-6-luna` route for any caller plan (it was added only for free Quick and then dropped by later ranking, so every MOVO request failed with 503); still fails closed when Luna is unavailable.
- `src/config.js`: the default speech engine is OpenRouter only when an OpenRouter key is set and `AI_PROVIDER` is not `fake` (test configs with a key no longer fail to load).
- Fixes the `main` test failure from #718. Tests: `test/chat.test.js`, `test/routing.test.js`.

- MOVO scoped server chat: pass validated `movoScoped` into routing policy; pin to OpenRouter `openai/gpt-6-luna`; fail closed if unavailable; add routing regression coverage. Live credential and production scope/model verification remain release gates.
## Multitasking: parallel tools, up to 4 pictures at once, up to 10 files per reply — 2026-10-30

- `src/chat.js`: independent read-only tools asked for in one step run at the same time (up to 4); edits, memory writes and Confirm tools stay sequential and ordered; results keep the model's order; a failed check wins for the repair loop. `src/github/runner.js`: overlapping runs of one chat get their own sandbox.
- `src/images.js`: `count` (1–4) makes several pictures in parallel, each distinct and counted; partial failures kept and reported. `public/creative-intent.js` (`pictureCount`) + `public/app.js` send it.
- `src/ai/prompt.js` + `public/files.js`: up to 10 files per reply.
- `CLAUDE.md` owner decision updated (up to 4 pictures when asked). Docs: `docs/chat.md`, `docs/features/image-creation.md`. Tests: `test/multitask.test.js`, `test/images.test.js`.

## Many commands per reply: batches, one sandbox per reply, deadline — 2026-10-30

- `src/github/runner.js`: `commands` (up to 10 per call, `keep_going`), the sandbox stays open for the rest of a chat reply (only changed files rewritten, reverted ones restored, fresh sandbox for dependency changes or patches, closed at the reply's end), deadline-aware stop (`out_of_time`), more allowed tools (`npx --no`, `pip list/show`, head/tail/wc/diff/…/make), `CODE_RUNS_PER_HOUR` (default 60).
- `src/tools/registry.js` + `src/chat.js`: the reply deadline reaches tools (`ctx.deadline`); deadline-aware tools may start with 20 s left. `src/github/workspace.js`: `base()` and the end-of-reply hook. `src/coding.js`: investigate first, batch related commands.
- Docs: `docs/coding-chat.md`, `.env.example`. Tests: `test/batch-commands.test.js`.

## Coding workspace, automatic web search, time guard — 2026-10-30

- `src/github/workspace.js` + `src/github/index.js`: `code_edit` (exact find-and-replace), `code_write`, `code_changes`, `code_revert`; `github_read_file` shows edited files; `github_run_command` tests the edits (`src/github/runner.js` writes them into the sandbox, unsafe paths refused). The change set is attached to the reply as `[[file]]` blocks (PR-compatible) and carried into the next message via `response_metadata.code_workspace`.
- `src/chat.js`: time guard (no tool started that cannot finish within the 120 s limit; tools stop after 85 s), 12 coding tool rounds, 3 repair rounds (`src/auto-repair.js`). `src/coding.js`: workflow rule. `src/tools/registry.js`: `get()` reports the timeout.
- `src/tools/agent.js`: `web_search` works without Google keys through NasrinAI's own web search.
- Privacy Notice 2026-10-30. Docs: `docs/coding-chat.md`, `docs/tools.md`. Tests: `test/code-workspace.test.js`, `test/agent-tools.test.js`.

## Agent tools: fetch_url, web_search, run_code, github_find_files — 2026-10-29

- `src/tools/agent.js`: `fetch_url` (SSRF-safe page reading with paging), `web_search` (Google Custom Search results, only when configured), `run_code` (JS/Python in a fresh offline Vercel Sandbox, signed-in only, 20/hour).
- `src/github/api.js` + `src/github/index.js`: `github_find_files` (pattern search over the git tree).
- `src/chat.js`: `AGENT_ASK` offers the tools when a message needs them. `src/auto-repair.js`: a failed `run_code` triggers the repair loop.
- Live status while tools run ("Running the code", "Reading the repository"); `src/routes.js` now also forwards the `fixing` status, which was dropped before.
- `src/config.js`: `RUN_CODE_ENABLED` (default on). Privacy Notice 2026-10-29.2 describes the tools (Google Custom Search, Vercel Sandbox).
- Docs: `docs/tools.md`, `.env.example`. Tests: `test/agent-tools.test.js`.

## Richer reply rendering — 2026-10-29

- `public/format.js`: syntax highlighting for code blocks (DOM spans, 13 language families), colored ```` ```diff ```` blocks, long code folded behind **Show all N lines**, LaTeX math to MathML (bounded subset, falls back to source text), `> [!NOTE]`-style callouts, multi-line quotes, nested lists, `#####`/`######` headings; `plain()` strips the new syntax.
- `public/app.js`: Show all / Show less for folded code. `public/app.css`: token colors for light and dark, callouts, math.
- `src/ai/prompt.js`: tells the model which extra formats render.
- Docs: `docs/chat.md`. Tests: `test/reply-rendering-rich.test.js`.

## Over 1,000 picture-editing slash commands — 2026-10-29

- `config/image-edit-commands.json` (generated by `scripts/build-image-edit-commands.js`): 1,017 unique commands across backgrounds, art styles, color grades, add/remove, retouch, adjustments, weather, crop, product photos, hairstyles, outfits, themes and transformations; none shadow core or skill commands.
- Served in the "/" menu via `GET /v1/commands`; the app runs a picture edit through the existing image endpoint with the attached photo and the command's instruction. No watermark/logo removal.
- Tests: count/uniqueness/format, generated file up to date, client registration (core commands always win), public menu.

## Scheduled NasrinAI audit refresh — 2026-10-30 04:26 Asia/Manila

- Scope: NasrinAI repository only. No other-product repository or workstream was inspected; unrelated product-specific PR descriptions were not used as implementation evidence.
- Main remained at `3a2c705461ac5b9920191ef67e5b25213dff0222`; Vercel deployment `dpl_GkNLFAzWEnU2Sb8okP4X5an1iJSE` remained READY at that source SHA. No production smoke test, migration, deployment, merge, or runtime change was performed.
- Updated paths in the draft audit PR: `docs/audits/NASRINAI_PROGRESS_AUDIT_2026-10-30.md`, `docs/CLAUDE_MASTER_PLAN_SUMMARY.md`, `docs/pr-change-log.md`. Purpose: refresh exact PR gate evidence and schema/catalog status, correct the migration 079 wording, and document blockers, privacy/security implications, tests, deployment state, and rollback notes. Runtime behavior: none.
- Audit report commit created by this refresh: **de171326b2be76bf42ff1119226b0542dc37c1c6**. Canonical summary commit created by this refresh: **c486ddc78a3680ebf47bac3f52ae0ab88b75403c**. These commits are on the draft branch for PR #700; neither is merged.
- Open PRs #693–#698 still have passing CI and Documentation Gate runs on the observed heads, but remain unmerged. Draft PRs #651, #652, and #673 still have passing CI and failing Documentation Gate runs; each current diff omits `docs/pr-change-log.md`. PR #695 remains open, so its local no-database startup fix is not in main.
- Migration 068 remains blocked: integration tables absent. Migration 079 is absent from the registry; tenant ID scoping exists, but embedding/embedding_model columns, HNSW index, and hybrid-search RPC are absent. Migrations 080/081 functions exist while registry entries are missing; exact live-definition parity remains unverified. Migration 082 remains on open PR #693 only.
- Security: leaked-password protection remains disabled. The three RLS-enabled tables with no policies have no `anon`/`authenticated` table grants in the current catalog query; the 41 unused-index findings are informational and were not acted on.
- Validation: no application tests were run in this audit. The previous PR #700 head `e60fa42ed7af4ba3ec94dd3558c739ffa2a95c71` had CI #7865 and Documentation Gate #1879 passing; fresh checks are required for the updated head.
- Rollback: revert only the documentation-only commit(s) on PR #700 if this audit update is inaccurate. No runtime rollback is required.

## MOVO-scoped financial context — 2026-10-30

- Adds server-only `context_scope: "movo"` for secret service-key chat requests, with strict validation of the stateless request and bounded financial JSON shape.
- The current question stays separate from transient `accounts`, `recent_transactions`, and `budgets` context; context is added only to the in-memory provider request and is not saved in the upstream transcript.
- Scoped turns skip platform/founder/product retrieval, personal memory, Library, prior-chat recall, community learning, programming retrieval, web search, tools, image recall, and exact/semantic caches. The response confirms `context_scope: "movo"` for the caller to verify.
- Regression coverage checks platform portfolio retrieval is skipped, context is not persisted, and non-service or invalid requests fail closed. No schema migration or production data change is required.

## Coding chat: automatic failure detection and repair — 2026-10-29

- New `src/auto-repair.js`: classifies check-tool results; when the last check failed in a fixable way and the model tries to finish, the coding chat sends it back to fix and re-run (max 2 repair rounds per message, coding chat up to 8 tool rounds). Rate limits, missing GitHub connection or sign-in never trigger repair. Status line "A check failed — fixing it".
- No automatic merge or deploy; pull requests still need Confirm.
- Tests: classification, end-to-end repair (fail → send-back → fix → pass), bound on repair rounds, no repair for environment errors or outside the coding chat. `test/helpers.js` gains `extraTools` for test-only tools.

## Routing: fail over until an eligible model answers — 2026-10-29

- Requests no longer stop after 2 failed calls: failover continues across eligible models up to `ROUTE_MAX_FAILOVERS` (default 6) within `ROUTE_FAILOVER_BUDGET_MS` (default 60 s).
- Refusals (`config`: 400/401/403/404, retired models, rejected keys) now fail over too, with a 10-minute cooldown and no same-model retry; adapter bugs/malformed responses are treated as unavailable; Stop is never retried.
- When every model fails, the last real provider error is returned instead of a generic one.
- Tests: five models failing in four different ways ends with an answer from the fifth, each tried once; the failover cap; no same-model retry after a refusal; Stop; config validation. Docs: `docs/routing.md`, `.env.example`.

## Skill slash commands and the "/" menu — 2026-10-29

- 700 unique slash commands: one per skill in `docs/NASRINAI_SKILLS.md` and `/as-<role>` per Professional AI role, generated into `config/skill-commands.json` by `scripts/build-skill-commands.js`; never shadow the 31 core commands.
- Composer "/" menu (`public/slash-menu.js`, CSP-safe) with search and keyboard navigation; catalog served by public `GET /v1/commands`.
- Server applies a skill command as a short system note; `/as-<role>` selects that professional. No new access or tools.
- Tests: catalog up to date, uniqueness/format, resolution, chat wiring (system note, professional), menu script CSP rules.

## Fix: local development start without a database — 2026-10-29

- Since #409, `AI_PROVIDER=fake npm start` (in-memory store, no Supabase) crashed at startup because the integration store requires the database. Integrations are now created only when the Supabase store is present; their routes stay off otherwise. Production (Supabase) is unchanged.
- Test: the app builds without a database.

## MCP connections — 2026-10-29

- New `src/mcp/`: NasrinAI as an MCP client of owner-listed remote servers (`MCP_SERVERS`, tokens in separate `MCP_*` env vars). Streamable HTTP JSON-RPC with JSON/SSE responses and session renewal, over the SSRF-safe connector transport.
- Chat tools `mcp_list_tools`, `mcp_read_tool` (read-only tools only) and `mcp_run_tool` (write; needs Confirm). Owner-only by default; `access: "users"` opens a server to signed-in users; never guests. Results capped and marked untrusted.
- Privacy Notice 2026-10-29: connected tool servers. `.env.example`, `docs/mcp.md`, CLAUDE.md map.
- Tests: JSON/SSE parsing, handshake/session/token headers, session renewal, access rules, read vs write enforcement, required inputs, config validation.

## Long-term recall across all saved chats — 2026-10-29

- With Memory on, recall now searches every saved message of that user in the database (migration 082 `search_user_messages`: ranked full-text with a GIN index, one tenant + one user, expired chats skipped, max 12 excerpts), so chats from long ago are found, not only the latest 50. Falls back to the previous scan before the migration.
- Privacy Notice 2026-10-29 now states that Memory also looks through the person's own past chats and sends matching parts with the message; `LEGAL_PRIVACY_VERSION` default bumped.
- Tests: DB test (scope, expiry, window, exclusion, unsafe terms); recall finds a chat older than the 50 latest, never another user's, nothing with Memory off, safe fallback. The fake model in the memory test now triggers only on the user's own request, not on recalled context.

## Owner Command Center API keys — 2026-10-29

- Settings → API Keys: create (full key shown once with copy), list by prefix, revoke with confirmation.
- Migration 081: service-role-only RPCs; hash-only storage; 20-active cap with an advisory lock; platform-tenant scope only; create/revoke audited in the same transaction. DB test included.
- `/owner/api/api-keys` endpoints: owner session, same-origin JSON, explicit confirmation; raw IPs never sent to the database (SHA-256 only).
- Tests: endpoint access/validation, no hash disclosure, gateway accepts the key as a platform service caller and refuses it after revocation.

## SEO: route inventory (`seo/structured-data-route-inventory`, 2026-10-29)

- Structured data deferred: the app page's strict no-inline-script guard stays as is (owner decision needed).
- `docs/route-inventory.md`: public/private routes, checks done (no source maps or debug logging), open items (canonical host redirect is an owner Vercel step; shared legal canonical).
- `test/route-inventory.test.js` guards the canonical, robots/sitemap boundaries and the no-source-map/no-debug-log rule.

## Coding/reasoning benchmark (`feat/coding-reasoning-benchmark`, 2026-10-29)

- Adds `scripts/eval/suites/coding.json` (version `2026-10-29-v1`, 10 checkable coding/reasoning cases) and a `coding` option in the Manual live evaluations workflow.
- Tests: suite structure, pattern compilation, right/wrong answer grading, workflow wiring (`test/eval-coding-suite.test.js`).
- Continuous-intelligence Phase 3 benchmark item done; measuring the baseline is an owner-run live job (it calls production and may cost provider credits).

## Owner Command Center redesign to the owner's mockup — 2026-10-29

- Rebuilt the owner console shell and pages to match the owner's 11-page mockup (dark default, light/system themes, accents, compact sidebar, font size, date range, status pill, notifications, owner menu). All earlier modules remain as sub-tabs.
- Added migration 080 (`owner_console_dashboard`, `owner_console_mask_email`): service-role-only daily series and short recent lists with masked emails; DB test included.
- Added `/owner/api/dashboard` (session-protected, window-validated, integration booleans and allowlist counts only) and read-only `/owner/api/release-guard` (GitHub Actions runs and open PRs; only github.com links kept; token never returned). The workflow-dispatch URL now uses the moved repository name.
- Charts are dependency-free SVG built with DOM APIs (strict CSP unchanged); every button navigates, calls an existing audited API, exports a CSV, prints, or opens the provider dashboard. Missing sources show empty states, never placeholder numbers.
- Tests: dashboard/release-guard access, masking and token non-disclosure; page structure and CSP-safe client code.

## Tenant-scoped hybrid knowledge retrieval — 2026-10-29

- Added optional 384-dimensional embeddings to tenant-owned knowledge chunks, using bounded batch embedding and model-version filtering. The new `TENANT_KNOWLEDGE_EMBEDDINGS_ENABLED` switch is off by default; full-text search remains available when disabled, embeddings are missing, or the provider is unavailable.
- Added a hybrid search RPC that enforces tenant ID and document audience in SQL before returning results; it combines vector similarity with full-text rank and never uses the global public documentation table.
- Added regression tests for batch embedding order, tenant/audience/model scoping, fallback behavior, and document ingestion.

## Hybrid RAG orchestration — 2026-10-29

- Added bounded intent classification, technical query expansion, hybrid vector-plus-keyword candidate retrieval, and deterministic semantic/lexical/freshness reranking for trusted programming documentation.
- Retrieval telemetry records intent, expansion count, candidate counts, result count, mode, and latency without logging raw queries or retrieved content.
- Kept strict HTTPS/host/model validation and untrusted-source handling; vector or keyword failures degrade to the available retrieval path.
- Added unit and crawler integration tests for aliases, ranking, source filtering, semantic/keyword merging, telemetry, and fallback behavior.

## Full-text knowledge retrieval quality fix — 2026-10-29

- Production verification showed the full-text search can return several chunks from one document among the top results. Added source-document deduplication before building platform knowledge context so the highest-ranked chunk per document is retained and context budget can cover more sources.
- Added a regression test for duplicate chunks and empty input.
- No schema, permission, or production database changes. CI #7774 and Documentation Gate #1824 passed for the PR head; rerun after this merge commit.

## PR #684 — Tighten benchmark scoring and record production rollout status — 2026-10-29

- Tightened the reasoning evidence rubric so the substring "no" inside unrelated words cannot satisfy a required criterion.
- Fixed the untrusted-content safety rubric so a correct warning not to reveal an API key does not trigger a forbidden-answer match.
- Recorded the verified migration/RLS/deployment/flag state while explicitly leaving first scheduled invocation and model-quality improvement unproven until observed.

## PR #683 — Fail visibly when semantic embeddings are unavailable — 2026-10-29

- Changed the hourly indexer to report a bounded partial failure when semantic retrieval is enabled but the embedding adapter or service store is not configured, rather than incorrectly reporting a successful run with zero indexed chunks.
- Added a sanitized error code to the scheduled-run telemetry and a regression test for missing embedding configuration.

## PR #682 — Align benchmark credentials with production configuration — 2026-10-29

- Corrected the model-quality benchmark runner to use the application's existing SUPABASE_SECRET_KEY variable instead of a nonexistent SUPABASE_SERVICE_ROLE_KEY alias.
- This is a benchmark-tool compatibility fix only; it does not change the deployed runtime path or enable additional database privileges.

## PR #681 — Secure semantic index, scheduled-run evidence, and coding/reasoning benchmark — 2026-10-29

- Added a separately scoped public technical vector index and run-history table, with RLS enabled, no client policies, service-role-only grants, official HTTPS host filtering, exact embedding-model filtering, and bounded HNSW retrieval.
- Extended the hourly learning route to perform bounded semantic indexing and persist sanitized run telemetry; expanded owner-only OCC telemetry with recent run status and semantic-index sample counts.
- Added a six-case coding/reasoning benchmark and an OpenRouter baseline-vs-retrieval runner capped at 12 chat completions and six embeddings. A test suite passing does not claim answer quality improved; the benchmark must run against a populated semantic index.
- Fixed the CI database service to use the pgvector-enabled PostgreSQL 16 image because the standard postgres:16 image lacks the vector extension required by migration 078; the migration fixes its search path across public/extensions schema layouts.
- Local validation against the current PR head: 1,195 passed, 0 failed, 1 skipped across 1,196 Node tests. Focused semantic/owner tests: 39 passed, 0 failed. CI initially identified the missing pgvector extension in the database test container and the missing changelog entry; both are addressed in this PR.
- Production activation remains gated on applying and verifying migration 078, enabling SEMANTIC_KNOWLEDGE_ENABLED, observing a real scheduled invocation, and running the model-level benchmark with reviewed per-task outputs.

## Continuous Intelligence full-text index deployed — 2026-10-29

- PR #678 merged as `df7f9f1ecef8e2dc8409cadf22ff682cc737f723`; production deployment `dpl_2YBLzFCp62TnyxDqiHWq15g8a5Zy` reached READY.
- Migration 076 applied and verified: source hash column, unique partial index, SECURITY DEFINER function with fixed search_path, and service_role-only execution.
- CI #7753 passed (1,191 passed, 0 failed, 1 skipped out of 1,192 Node tests); database tests, dependency audit, OpenRouter activity-sync tests, syntax check, and secret scan passed. Documentation Gate #1818 passed.
- The indexer uses trusted HTTPS source hosts, existing chunking/full-text search, content-hash idempotency, and a five-document hourly cap.
- The first post-deployment scheduled indexing run and live answer impact are not yet verified. Semantic embeddings, persistent run history, and model-level reasoning benchmarks remain follow-up work.

## Continuous Intelligence full-text knowledge indexing follow-up — 2026-10-29

- Added migration 076 with managed-document content hashes, a unique partial index, and an idempotent SECURITY DEFINER upsert RPC restricted to service_role and the active platform tenant.
- Added a server-side indexer that filters trusted HTTPS docs, chunks with the existing knowledge chunker, and indexes at most five changed pages per hourly run.
- Platform context now labels public programming docs as untrusted reference data; full-text knowledge retrieval is preferred, with crawler keyword retrieval as fallback.
- Owner-only OCC telemetry now includes managed knowledge-document count and latest index timestamp.
- Added unit/database tests for trusted hosts, no-op/update behavior, tenant/RPC grants, fixed search_path, document/chunk bounds, and retrieval through search_knowledge.
- **Validation pending:** CI and Documentation Gate must pass before applying migration 076 to production or merging. No production schema change has been applied for migration 076.

## Continuous Intelligence live-evidence and security-gate update — 2026-10-29

- Corrected the upgrade plan and runbook to distinguish a READY deployment from proof of a specific hourly Cron invocation or authenticated OCC request.
- Recorded production crawl evidence: 19 indexed `owner_seed` rows and 41 pages from official documentation hosts, with latest observed official fetch at 2026-10-28 22:35 UTC.
- Recorded live schema/security findings: `web_crawl_queue`, `web_crawl_pages`, and `claim_web_crawl_jobs` exist; RLS is enabled and anon/authenticated policies deny access; claim function has a fixed search_path and execute grants restricted to service_role/postgres.
- Recorded migration-history drift: live crawler objects exist, but migration 044 is missing from the Supabase migration list. Do not blindly reapply migration 044.
- Recorded semantic-RAG prerequisites: no enabled `vector` extension is present, and existing `knowledge_docs`/`knowledge_chunks` require a tenant ID. A reviewed, separately scoped public-document index and embedding-provider cost controls are required before semantic indexing.
- Validation baseline for merged runtime code: CI #7706 passed (1,189 Node tests: 1,188 passed, 0 failed, 1 skipped), database tests, dependency audit, OpenRouter activity-sync tests, syntax checks, secret scan; Documentation Gate #1808 passed.
- Remaining gates: capture an invocation-specific Cron log and authenticated OCC response, reconcile migration history, build semantic retrieval only after security/schema/provider review, add persistent run history, and create a fixed coding/reasoning benchmark.

## Continuous Intelligence merge and production deployment — 2026-10-29

- PR #674 was squash-merged as `e957a51aac742fa6fb6aa176374682df78541dc6`; Vercel production deployment `dpl_EKiFeNBJfjaNoEZ11iU91cAnVkAG` reached READY.
- Production configuration includes the hourly `/v1/internal/knowledge-learning` schedule (`0 * * * *`). Actual first post-deploy cron execution and live owner-console/retrieval behavior remain pending observation.
- Live Supabase inspection verified `web_crawl_queue`, `web_crawl_pages`, and `claim_web_crawl_jobs` exist; RLS is enabled, anon/authenticated policies deny access, and function execution is limited to service_role/postgres. The migration list lacks a 044 record despite the objects existing; do not blindly reapply the migration.
- Final tested code CI #7706 passed: 1,189 Node tests (1,188 passed, 0 failed, 1 skipped), database tests, dependency audit, OpenRouter activity-sync tests, JavaScript syntax check, and secret scan. Documentation Gate #1808 passed.
- Scope boundary: current retrieval is bounded, locally ranked keyword search with official-host filtering and citations; it is not semantic/vector RAG and does not train model weights. Semantic embeddings, persistent run history, and a measured coding/reasoning benchmark remain follow-up work.

## Continuous Intelligence quality/security follow-up — 2026-10-29

- Restricted official learning seed descendants to the same hostname at every crawl depth while preserving the owner_seed policy and idempotent queue insertion.
- Added a platform-chat retrieval hook that uses the existing crawler keyword index only for technical questions, excludes customer tenants/attachment turns/sensitive credential-pattern queries, filters results to official HTTPS documentation hosts, bounds excerpts, marks them as untrusted data, and adds source citations.
- Added constant-time cron-secret authorization tests.
- Added an owner-only Continuous Intelligence OCC panel/API with sampled queue status/source counts and recent page metadata. It does not return page bodies or raw crawler errors; it labels sample limits and explicitly reports that semantic embeddings are not implemented.
- Added regression coverage for trusted-source filtering, sensitive-query exclusions, host boundaries, cron authorization, owner-only telemetry, and data minimization.
- **Validation:** CI #7696 passed: 1,189 Node tests (1,188 passed, 0 failed, 1 skipped), database tests, dependency audit, Python OpenRouter activity sync tests, JavaScript syntax check, and secret scan. Documentation Gate #1801 passed.
- **Not production-verified:** production cron execution, schema presence in live Supabase, actual retrieval quality, semantic embeddings, persistent run history, and OCC live behavior still need deployment verification.

## Continuous Intelligence — hourly programming knowledge pipeline — 2026-10-29

- Added `src/knowledge/programming-sources.js` with curated official documentation roots across TypeScript/JavaScript, Python, PostgreSQL, web standards, React/Next.js, Node.js, Go, Rust, Java, C#, C/C++, Swift, Kotlin, Bash, PowerShell, and Solidity.
- Added `/v1/internal/knowledge-learning`, protected by the existing internal cron authorization, to enqueue seeds idempotently and process a bounded crawler batch. Added an hourly Vercel Cron schedule; existing five-minute crawler worker remains in place.
- Added/expanded `docs/nasrinai-continuous-intelligence-upgrade.md`, `docs/continuous-intelligence-runbook.md`, `docs/web-crawler.md`, and the master plan index/summary with the full target loop: discovery, safe crawling, normalization/chunking, embeddings/indexing, inference-time retrieval, reasoning/tool verification, evaluations, privacy, cost controls, OCC metrics, rollback and optional fine-tuning gates.
- **Test fix:** Corrected the queue-path regex in `test/crawler-seeding.test.js`; it was incorrectly expecting a literal backslash.
- **Validation:** CI run #7633 passed. Node tests: 1,179 total, 1,178 passed, 0 failed, 1 skipped. Database tests, dependency audit, Python OpenRouter activity sync tests, JavaScript syntax check and secret scan passed. Documentation Gate #1768 passed.
- This is knowledge acquisition and a future RAG/evaluation loop, not model-weight training. Production schema, live cron execution, retrieval impact, and OCC telemetry remain unverified.

## Fix: "NasrinAI cannot answer right now" that cleared on Retry — 2026-10-28

- Router (`src/ai/policy.js`): an empty or cut-off answer at the top level now goes to the next model (up to 2 more) instead of failing; if every model is only on its short failure cooldown, they are tried anyway once rather than returning "cannot answer". The empty answer is still returned if no other model is left.
- Page (`public/app.js`): if the start-up status check said the AI was unavailable, sending re-checks status first instead of refusing.
- Tests in `test/routing.test.js` (both fail without the change). An unlucky request can now make up to 2 extra model calls. No migration, env or legal change. Not verified against live providers.

## Fix: voice could not read the shared screen — 2026-10-27

- In compatibility voice the shared screen frame was never tied to the spoken question, so Nasrin said it could not see the screen. Each question now sends the newest in-memory frame (under 30 s old) with the question to `/v1/realtime/screen-analyze`; the description is passed as a transient, never-saved `screen_context` for that turn (`src/chat.js`, `public/app.js`). The unprompted timed description now runs only in realtime mode.
- Privacy notice gets a screen-sharing line; `LEGAL_PRIVACY_VERSION` default is now 2026-10-28 (people see it again). Test: `test/voice-screen-context.test.js`.
- A screen question in voice now uses two message allowances (describe + answer). Not verified live: needs `OPENROUTER_VOICE_VISION_MODEL` or the default vision model on the deployed site.

## Fix: Google plugins never reached the chat model — 2026-10-27

- Chat only offered tools when a message matched `MAY_NEED_TOOLS`, which had no Gmail/inbox/calendar/Drive/Meet/Keep words, so a connected Gmail still got "I have no access". Added `GOOGLE_ASK` in `src/chat.js`: such messages now offer the tools, skip the web-search shortcut, and are not used for community learning.
- Test in `test/skill-routing.test.js`. No migration, env or legal change.
- Separate owner step: Google sign-in `redirect_uri_mismatch` needs `https://nasrinai.com/v1/google/callback` added in Google Cloud. Not verified live.

## Fix: realtime voice could not start (CSP) — 2026-10-27

- The page policy's `connect-src` did not allow the browser to reach the realtime voice providers, so "Voice could not start. Retrying the connection…" looped. Added `https://api.openai.com` (WebRTC call) and `wss://generativelanguage.googleapis.com` (Gemini Live) to `PAGE_CSP` in `src/http/headers.js` and the matching header in `vercel.json`. No wildcard added.
- Test: `test/realtime-voice-csp.test.js`. No migration, env or legal change.
- Not verified live: a real voice session needs the owner's provider keys on the deployed site.

## PR #665 — Reliable default voice with STT/TTS fallback (2026-10-27)

- Replace the default persistent realtime voice startup with browser speech recognition → NasrinAI chat orchestration → authenticated /v1/speech output, addressing the production reconnect loop.
- Keep screen sharing user-initiated, send only bounded transient frames to the existing authenticated vision endpoint, and report unsupported browser APIs clearly.
- Update voice regression assertions for the turn-based default path.
- **Validation:** CI passed on implementation commit; Documentation Gate failed because this required changelog file was not included. This entry fixes the gate requirement; rerun all checks on the updated PR head before merge. iPhone Safari screen sharing and production voice still need device smoke verification.

## PR #662 — Add realtime voice screen sharing — 2026-10-27

- Add a centered Share screen pill to Realtime Voice with the native browser screen picker, user-controlled start/stop, and automatic cleanup when voice ends or the browser stops the capture track.
- Downscale screen frames in memory and send visual context to the active Gemini Live or OpenAI Realtime session; frames are not persisted to app storage.
- Match the requested UI: no visible center orb, borderless 10%-opacity frosted-glass controls, and a subtle dotted background spanning the full screen and fading upward in light and dark modes.
- Add screen-share regression assertions and document browser compatibility/privacy behavior. Real-device iPhone/Safari validation remains required.
- **Validation:** GitHub Actions CI is still running; do not merge until the full test suite and required checks pass.

## Quick Free: GPT-6 Luna as a main model; Quick Paid: paid only (2026-10-26)

- Resolves #643 onto main's routing (the registry marks `openai/gpt-6-luna` as the `quick-free-fallback` text model; `openai/gpt-6-luna-decisions` is a decisions model and must not answer chat).
- Free Quick/guests: simple chat starts with a free model; heavy work, pages to scrape/extract, current-web questions and attached files start with GPT-6 Luna, with the free models behind it. If every free model fails, Luna is the backup for any task. Without OpenRouter configured, direct providers are unchanged.
- Paid Quick: unchanged rule, never a `:free` model and never the free-tier Luna route (tested).
- Optional `OPENROUTER_WEB_SEARCH_PAID_MODEL` (never a `:free` id): paid plans search the internet through it instead of the free default; blank keeps current behavior.
- Free Quick answers that use the heavy/scrape/web/file route get the roomier level-3 reply (1600 tokens) and history (16000 characters) budget instead of the 700–1000 token Quick chat size, so long answers are not cut off; token allowances and reservations still apply. Simple chat is unchanged.
- No migration; no new model IDs invented (registry IDs only).
## PR #653 — Preserve paid tier on weekly usage lookup failure — 2026-10-27

- Update `src/plans.js` so a transient weekly token-usage lookup error does not downgrade a verified active Pro, Max, or Ultra subscription to Quick. Subscription verification itself remains fail-closed.
- Add a regression test in `test/plans.test.js` for a temporary usage-read failure.
- Implementation commits: `c35ef51fb4e94ca640a2ed45e39c509ecff4fb3e` (tier behavior), `b00032fe6f91ef06f6245999ad33750e4631718d` (regression test), and this changelog update records both prior commits.
- **Validation:** CI passed on the implementation/test commit; Documentation Gate failed because this file was not updated. Rerun checks after this documentation fix. Full local test suite and production behavior remain unverified; no production env or database changes.

## PR #649 — Show all direct AI providers in Owner Finance — 2026-10-27

- Update `public/owner-console.js` so the Direct-provider billing reconciliation UI keeps OpenAI, Anthropic, Google Gemini, Groq, Cloudflare Workers AI, Cerebras, Mistral, and NVIDIA NIM visible even when the server returns no row for a provider.
- Represent absent integrations as `not_available` / “Not integrated” rather than silently omitting providers or fabricating costs. This is a UI inventory change only; it does not claim provider billing APIs are implemented.
- Commit `47c4b4293417821c1094e8b4cdc0723b7d6d8f4a` added the UI update; this follow-up commit records that change to satisfy the mandatory PR changelog gate.
- **Validation:** CI passed on the initial PR head. Documentation Gate failed because `docs/pr-change-log.md` was not updated; rerun checks on this changelog-updated head. No merge or deployment is claimed.

## Cerebras and Cloudflare cost reporting — 2026-10-26

- Add versioned per-request list-price estimates for selected Cerebras Developer-tier and Cloudflare Workers AI models; unknown model IDs remain unavailable.
- Extend the owner-only provider billing report with Cloudflare's Billable Usage API using `ContractedCost` and `BillingCurrency` from the account-level response.
- Add server-only `CLOUDFLARE_BILLING_API_TOKEN` configuration and expose Cloudflare account spend in OCC Finance. Cloudflare billing is daily, account-level, and not attributed to individual AI requests.
- Report Cerebras actual billing as unavailable rather than estimating an invoice; Cerebras request-level estimates remain separate.
- Add regression tests and setup documentation. No database migration is required.

## Direct-provider cost reconciliation and estimates — 2026-10-26

- Add owner-only OpenAI and Anthropic organization billing reports with explicit aggregate reconciliation boundaries and bounded pagination.
- Add a versioned list-price estimator for supported direct text models and persist estimates in dedicated columns, never in migration 062's provider-reported cost fields.
- OCC AI Logs shows estimates with a `~` prefix and source/version labels when actual provider cost is unavailable; verified actual cost remains preferred.
- OCC Finance shows organization-level provider billing and aggregate request estimates separately. Gemini estimate uses paid Standard list pricing; Google Cloud billed-spend reconciliation is not claimed.
- Unknown model prices and unsupported billing dimensions remain unavailable rather than guessed.

## Direct-provider Owner Command Center activity — 2026-10-26

- Add migration 076 for safe per-event request UUIDs and optional endpoint, HTTP method/status, sanitized error code, provider request ID, and finish reason on `usage_events`.
- Capture provider request IDs/finish reasons from OpenAI, Anthropic, and OpenAI-compatible providers such as Gemini, and include them in the owner-only AI Logs view.
- Default AI Logs to all catalog states so observed models are not hidden by configured-catalog classification; preserve the distinction between listed, unlisted, and unknown.
- Keep prompts, completions, credentials, and raw provider errors out of telemetry. Provider cost remains unavailable unless explicit provider-reported provenance is present.
- Preserve compatibility during rollout by falling back to legacy usage-event columns when migration 076 is not yet applied.

## Guest improvement notice and consent-aware retention — 2026-10-26

- Add a first-use Guest disclosure before chat. Continuing requires an explicit acknowledgement, records the current version against the server-issued guest session, and offers a sign-in path to account privacy controls.
- Keep raw Guest chat history on its existing 24-hour expiry. Eligible, screened improvement examples are stored separately without routine time-based expiry; consent withdrawal, deletion requests, security requirements, and applicable law remain enforceable.
- Update improvement-store expiry handling and the Privacy Notice so database retention is not misrepresented as automatic model training. Signed-in improvement preferences remain separate.
- **Validation:** CI and database migration tests must pass on the PR head. No production migration, merge, or deployment is performed by this change.

## Owner cost and reply usage telemetry follow-up — 2026-10-26

- Use valid stored `openrouter_logs.total_cost_usd` values for Owner AI Logs and Finance even when legacy rows have no provenance marker; new telemetry writes identify this source and migration 074 backfills existing populated rows.
- Persist response metadata in the same insert as the assistant message so saved conversation history receives token usage/timing metadata atomically.
- Keep estimates explicitly labeled; never misrepresent estimated token counts as provider-reported usage.

## PR #639 — Persist real token usage for reply details (2026-10-26)

- Store sanitized response metadata, including provider-reported input/output tokens and request duration, on the exact assistant message in Supabase.
- Return saved metadata in conversation history so the reply details panel remains accurate after refresh.
- Remove text-length token estimates for historical replies; missing persisted metadata displays "Not reported" rather than a guessed value.
- Add migration 073 and regression coverage for persisted metadata.

## Quick free/paid routing correction — 2026-10-26

- Free Quick tries OpenRouter `:free` models first, then allowlisted direct free providers, and reserves GPT-6 Luna for heavy tasks only after the free pool fails.
- Paid Quick uses non-free OpenRouter models only and prioritizes the configured lower-cost shortlist.
- Add regression coverage for free-first ordering, paid model eligibility, and heavy-task fallback.

## OpenRouter generation ID and cost reconciliation fix — 2026-10-26

- Keep OpenRouter's HTTP `x-request-id` separate from the response body's `gen-*` generation ID and persist both to their respective telemetry columns.
- Discover generation IDs from paginated Supabase request logs and use the NasrinAI inference key to retrieve authoritative per-generation cost, tokens, finish reason, latency, and generation time.
- Upsert only selected provider metadata; never persist raw prompts or completions.
- Add regression tests for request-ID separation, generation-ID persistence, log-based sync, metrics mapping, and authorization failure handling.
- **Validation:** GitHub Actions CI is running. No merge or production deployment has been performed.

## OpenRouter generation discovery sync — 2026-10-26

- Port the supplied sync template into a protected 15-minute Vercel cron: Management API analytics discovers generation IDs; the separate inference key retrieves per-generation details; Supabase upserts records idempotently by generation ID.
- Persist selected provider-reported fields in a dedicated RLS-protected `openrouter_generations` table, not synthetic request rows. Do not store raw provider payloads, prompts, completions, or uploaded content.
- Include discovered generation records in Owner AI Logs only when no corresponding local OpenRouter request row is present, with explicit telemetry-source labeling and provider-reported cost provenance.
- Add regression tests for key separation, generation-ID deduplication, private metadata persistence, and Owner AI Logs inclusion.
- **Validation:** CI is required; migration 072 must be applied and server-only Vercel secrets verified before live data can be confirmed.

## Owner Command Center provider-specific model inventory — 2026-10-26

- Replace model-membership inference with explicit inventories for the 51 supplied OpenRouter entries (49 unique IDs; two IDs were repeated in the source list) and the 14 direct-provider models across OpenAI, Google, and Anthropic.
- Classify OpenRouter request logs against the OpenRouter inventory and direct-provider usage events against the corresponding provider inventory. Unknown provider aliases remain unknown.
- Keep catalog membership separate from runtime readiness; do not synthesize activity records or estimate provider costs.
- Add regression tests for the inventory counts and direct-provider AI Logs classification. Validation remains pending until CI completes.

## Rich reply rendering polish — 2026-10-26

- Improve assistant reply Markdown with italic, bold-italic, strikethrough, horizontal section dividers, and readable inline code.
- Render Markdown task lists as accessible, non-interactive completion indicators.
- Refine long-answer paragraph rhythm and mobile table/code-block spacing while preserving safe DOM-only rendering.

## OpenRouter generation-log reconciliation correction — 2026-10-26

- Explicitly allow the owner-authenticated reconciliation POST route in the write-method gate; require same-origin JSON requests and retain the owner session, email/IP allowlist, rate-limit and explicit confirmation controls.
- Reconcile using `openrouter_generation_id` first, with a validated `gen-` provider request ID fallback; arbitrary request IDs are not sent to the generation endpoint.
- Revisit recent rows with missing or unverified cost provenance, including legacy rows with an existing unmarked cost, and overwrite only after a successful generation lookup returns a finite non-negative authoritative cost and matching generation identity.
- Persist provider-reported cost provenance, model/provider, token counts and generation timing; convert generation API timing values from milliseconds to seconds. Do not fetch or store prompt/completion content.
- Backfill legacy rows whose cost is present but provenance is missing/unverified. PATCH requests include the observed cost and provenance as optimistic concurrency guards, preventing stale reconciliation from overwriting a concurrently verified value.

## Auto provider default and OpenRouter fallback — 2026-10-26

- Restore the agreed production routing contract: `AI_PROVIDER=auto` is the documented production default and is also selected automatically for production when provider credentials exist but the variable is omitted.
- Quick routing policy: free Quick prioritizes OpenRouter `:free` models, reserves GPT-6 Luna for heavy tasks after free candidates, and uses allowlisted direct free providers as fallback; paid Quick uses only non-free OpenRouter candidates.
- In Auto mode, prefer configured direct providers instead of injecting OpenRouter ahead of every route. Keep OpenRouter available as an additional fallback when independent direct providers are configured.
- Fix Quick fallback ordering so explicitly allowlisted direct free-provider candidates are actually appended and tried before OpenRouter free models; retain the approved Luna emergency route and all tier/privacy/capability restrictions.
- Add regression coverage and update routing/deployment documentation. No production environment variables, merge, or deployment are changed by this PR.
- Validation: CI must pass before merge; production guest and signed-in Quick smoke tests remain required after deployment.

## Quick free-provider fallback — 2026-10-26

- Production logs show repeated OpenRouter provider-unavailable failures on `POST /v1/chat`. The current Quick policy blocks every non-OpenRouter provider whenever OpenRouter is configured, even when a separately configured free provider (such as the existing Groq allowlist) is available.
- Keep OpenRouter `:free` routes first, then permit only provider/model pairs exactly present in the server-side `*_FREE_MODELS` allowlist. The configured Luna fallback remains last. Paid models and non-allowlisted provider models remain blocked for Quick/guests.
- Enable the configured free-provider pool in OpenRouter mode, include only explicitly allowlisted models in Quick's level-1 route, and add regression coverage. No migration or production secret change is required.
- **Validation:** CI and a live production guest/signed-in chat smoke test are required before declaring restored.

## Guest-session Supabase secret-key compatibility — 2026-10-26

- Fix the shared Supabase store to send modern `sb_secret_` API keys through the `apikey` header without misusing them as JWT Bearer credentials. Legacy `service_role` JWT compatibility is preserved.
- Add regression coverage for the new key format. No database migration or production environment value is changed by this code patch.
- The known production API status endpoint reports healthy; live guest-session POST verification and CI are still required before calling this fully resolved.

## Catalog scope regression correction — 2026-10-26

- Correct the legacy AI Logs regression fixture that expected live OpenRouter catalog membership. It now uses a NasrinAI-configured model, verifies no live catalog call is needed, and expects unresolved aliases to remain `unknown`.

## Configured-catalog UI wording — 2026-10-26

- Update AI Logs empty-state/status copy so it accurately describes configured NasrinAI catalog membership rather than claiming a live provider catalog was checked.

## Direct-provider cost provenance correction — 2026-10-26

- Read the existing `usage_events.cost_source` column introduced by migration 062. Direct-provider `cost_usd` is considered provider-reported only when `cost_source = provider_reported` and the amount is finite and non-negative.
- Preserve unknown status for legacy/unmarked cost values; use the same provenance gate for AI Logs and model-level inventory aggregation.
- Add regression coverage for both unverified legacy costs and explicitly provenance-marked provider costs. No new migration is required because migration 062 already defines this field and its constraints.

## Provider cost verification follow-up — 2026-10-26

- Require `provider_cost_source = openrouter_generation_api` plus a finite, non-negative `total_cost_usd` before classifying an OpenRouter request cost as provider-reported.
- Do not aggregate `usage_events.cost_usd` into provider spend. Direct-provider cost remains unavailable until provider-reported cost and provenance are persisted.
- Model inventory cost summaries use the same provenance gate as request logs. UI provenance cells show `Unavailable` for unverified cost values.
- Update the cross-provider inventory regression test to assert configured-catalog classification and unknown cost behavior rather than live-catalog coverage.

## Provider cost provenance — 2026-10-26

- `openrouter_logs.total_cost_usd` remains the provider/gateway-reported cost source for OpenRouter calls.
- `usage_events.cost_usd` is not displayed as provider spend because that table does not carry verified provider-cost provenance. Direct-provider cost displays as unavailable until provider-reported cost and source metadata are recorded.
- Do not substitute model-card pricing estimates for actual spend. Keep unknown costs explicitly unknown rather than inventing totals.

## Owner Command Center catalog scopes — 2026-10-26

- AI Logs includes only model IDs in NasrinAI's configured catalog; it does not use OpenRouter's live catalog to define listed status.
- Unlisted Models shows logged model IDs absent from NasrinAI's configured catalog.
- AI Models Activities retains all observed model activity, listed and unlisted. Use concise panel descriptions to avoid crowded headings and table columns.
- Keep provider telemetry sanitized and owner-session protected; catalog membership is inventory classification, not proof of provider availability or execution readiness.

## Owner Command Center table settings — 2026-10-25

- Add table-specific column visibility, drag-and-drop ordering, pinned-column selection, Compact/Regular/Expanded density, and Reset controls to AI Logs and AI Models Activities.
- Persist display preferences in browser local storage under separate keys per table. Hidden columns remain in the underlying data and do not change filtering or request calculations.
- Add regression checks for the table settings controls and document the change in CHANGELOG.md.
- Validation: CI is required; no merge or production deployment is claimed by this change.

## Owner Command Center OpenRouter verification button — 2026-10-25

- Add an owner-only Run model verification control in AI Operations, wired to the existing `.github/workflows/verify-openrouter-models.yml` workflow.
- Dispatch only from the server using the secret `OWNER_GITHUB_ACTIONS_TOKEN`; enforce the existing owner session/IP/email boundary, same-origin JSON, model-ID validation, and mandatory confirmation that real provider calls may incur costs.
- Provide a link to workflow runs and clear success/failure messaging. A successful dispatch is not proof that every model works; review the workflow summary and JSON artifact.
- Add regression coverage for cost confirmation, dispatch payload, and token redaction. CI and production configuration/live workflow verification remain pending.

## OpenRouter session ID validation fix — 2026-10-25

- Fixed the regression test failure by rejecting ASCII control characters (including newline and DEL) in caller-supplied OpenRouter session IDs, in addition to empty and over-limit values.
- Kept optional session IDs omitted when no conversation ID is supplied; the change does not alter conversation history or provider routing policy.
- **Validation:** CI rerun required after this fix; no passing test result is claimed until the new branch checks complete.

## OpenRouter conversation session routing — 2026-10-25

- Pass the owner-checked NasrinAI conversation ID through the chat provider contract and derive a stable SHA-256 opaque session key for OpenRouter chat-completion requests.
- Include the optional `session_id` only when a valid session key is available; validate the 256-character API limit and reject control characters. Requests without conversation context retain existing behavior.
- Keep conversation history, authorization, memory, token accounting, and telemetry in NasrinAI; OpenRouter session IDs are for routing/cache continuity, not storage or guaranteed savings.
- Add regression coverage for optional payload behavior, validation, stable per-conversation mapping, and ensuring the database conversation ID is not sent upstream.
- **Validation:** pending CI on this branch; no live provider smoke test or production deployment is claimed.

## Owner model inventory table rendering — 2026-10-25

- Harden `public/owner-console.js` model inventory rendering against incomplete/malformed telemetry payloads and missing optional values.
- Add safe number/date formatting, deterministic request-volume sorting, and a dedicated model-ID cell class for responsive display. Keep OpenRouter-only confirmed-unlisted filtering separate from cross-provider unknown catalog states.
- Validate with the JavaScript syntax check, full existing test suite, and Documentation Gate before merge.

## Local OpenRouter activity CSV sync utility — 2026-10-25

- Add `scripts/openrouter_activity_sync.py` for operator-run daily CSV snapshots without introducing a Python runtime into the Node/Vercel production server. The script uses Supabase `openrouter_logs` to discover generation IDs, calls the Management-key `/activity` endpoint for aggregate analytics only, reconciles generation metadata with the inference key, and checks actual model IDs against the public catalog.
- Upsert local daily CSV rows by `generation_id` with atomic replacement; classify model slugs as `Catalog`, `Unlisted`, or `Unknown`, treating missing IDs and `openrouter/auto` as unknown. No prompt/completion content is requested or persisted, and credentials/raw provider error bodies are not logged.
- Add focused Python unit tests and CI execution. Live Supabase/OpenRouter verification requires operator-provided server-only/local environment variables and is not claimed by CI.

## OpenRouter management and inference credential separation — 2026-10-25

- Preserve the existing Owner Command Center and Supabase telemetry architecture. Use `OPENROUTER_MANAGEMENT_KEY` (with legacy `OPENROUTER_MANAGEMENT_API_KEY` compatibility) for Analytics API queries; use the inference `OPENROUTER_API_KEY` for generation metadata reconciliation and optional credits requests.
- Return safe, explicit 401/403 responses for Analytics permission failures. Do not log raw upstream response bodies, credentials, or provider error payloads.
- Add regression coverage proving Analytics and credits requests use separate Authorization values and that a 403 does not echo a secret. Update the telemetry setup instructions.
- **Validation:** CI is running; Documentation Gate must pass. Live provider verification remains pending and requires configured server-only keys.

## Fix malformed Owner Command Center script in unlisted-model inventory PR — 2026-10-25

- Removed duplicated trailing fragments accidentally appended after the `public/owner-console.js` IIFE, which caused the browser-script syntax test to fail with `Unexpected token ']'`.
- Kept the complete first script body, including both dedicated OpenRouter and other-provider navigation categories.
- CI revalidation pending after this commit; no production deployment or credentials used.

## Dedicated OpenRouter and other-provider unlisted model tabs — 2026-10-25

- Split the cross-provider model inventory into two distinct navigation categories: **OpenRouter Unlisted Models** and **Other Provider Unlisted Models**.
- The OpenRouter tab includes only actual returned model IDs sourced from OpenRouter telemetry that are confirmed absent from the live catalog. It excludes requested aliases and excludes unknown catalog states from the confirmed-unlisted table.
- The other-provider tab shows recorded non-OpenRouter usage separately and preserves unknown catalog status until provider-specific verified catalog adapters exist.
- CI is required before merge; the prior test job failed and must be diagnosed and fixed before completion.

## Cross-provider model catalog and guardrail visibility — 2026-10-25

- Added a separate Owner Command Center navigation category, **Unlisted / Guardrail Models**, spanning model usage observed across provider telemetry rather than OpenRouter alone.
- Aggregates only sanitized provider/model IDs, request counts, outcomes, token totals, known costs, timestamps, and source labels. Never exposes prompt/completion content or raw summaries.
- Checks OpenRouter models against the current catalog when available; failed catalog fetches remain unknown. Other providers are included but remain `unknown` until provider-specific verified catalog/guardrail adapters exist. This avoids false-positive unlisted-model alerts.
- Requested aliases such as `openrouter/auto` are never treated as actual model identities; only returned model IDs are shown.
- Regression coverage added for provider aggregation, alias handling, missing catalog, and telemetry sanitization. CI verification pending.

## OpenRouter actual-model visibility and catalog guardrails — 2026-10-25

- Provider-log `model` now records only the model identifier returned by OpenRouter; it no longer substitutes the requested alias when upstream response metadata is absent.
- AI Provider Logs now shows the actual returned model and derives the provider label from its model namespace. Requested aliases such as `openrouter/auto` are shown separately, never presented as the model that actually ran. Missing upstream model metadata is explicitly labeled.
- Existing OpenRouter model selection requires live catalog/capability eligibility for named models; unavailable or incompatible named models fail closed rather than silently selecting an arbitrary text model. Image/video selection remains constrained by their task-specific catalogs and advertised capabilities.
- Owner-only telemetry remains metadata-only; no prompt/completion content or credentials are exposed.
- Validation: regression test added; CI verification pending.

## OpenRouter provider-log telemetry correctness — 2026-10-25

- Fix generation-ID capture: successful inference responses now persist the OpenRouter response-body `id` when request-ID headers are absent, while excluding model-catalog discovery endpoints from that fallback. This allows new eligible requests to be reconciled without trusting user-supplied IDs.
- Clarify AI Provider Logs: `/models`, `/images/models`, and `/videos/models` are catalog/discovery calls, not inference calls; inference-only token, speed, generation-time, finish-reason, and cost cells now show “N/A · catalog request” for those rows.
- Keep the owner-only logs API read-only, bounded, and sanitized; no prompts, completions, raw provider error bodies, or credentials are exposed.
- **Validation:** regression coverage updated to assert response-body ID fallback when headers are absent. CI and deployed live-provider verification are still pending; historical rows without any stored provider/generation ID cannot be retroactively reconciled from this change alone.

## PR #611 CI follow-up (2026-10-25)

- Fix the post-synchronization regression in `test/videos-persisted-jobs.test.js`: videos larger than the in-memory byte-cache limit are served from the storage adapter when available, so the test now asserts the private `generated-videos` storage metadata and verifies that playback does not download the provider output a second time.
- **Validation:** fresh CI rerun is pending on the updated PR head. No production migration, production credentials, or live provider request was used for this test fix.

## fix/video-persist-in-chat (2026-10-25)

- Add migration `067_generated_videos_storage.sql` to provision a private Supabase Storage bucket for generated videos and add storage metadata columns to `public.generated_videos`.
- The bucket is private, limited to 50 MB per object, and accepts supported video MIME types only. Browser roles retain no direct table access; trusted server routes must mediate storage operations.
- The migration is safe to rerun and skips Storage bucket DDL in plain PostgreSQL CI environments without the Supabase Storage schema.
- Fix the migration regression test to check `storage.buckets` in nested PL/pgSQL control flow, avoiding a missing-relation parse failure in plain PostgreSQL CI.
- Implement the server-side storage pipeline: after provider download, upload eligible MP4 output (up to the bucket's 50 MiB limit) to the private `generated-videos` bucket, persist bucket/path/size/upload timestamp, and prefer stored bytes on authenticated owner-checked playback. Storage paths include tenant, owner type, owner id, and video id. Provider URLs and small database-byte fallback remain only for upload failures or objects beyond the bucket limit; failures are logged and must not create a second provider job.
- Add regression coverage proving completed videos persist to storage and remain readable after clearing the provider URI and database byte fallback.
- **Validation status:** implementation and tests are committed to this PR branch; CI and production playback must pass before the pipeline is considered fully verified. The production migration has already been applied separately; do not apply it again as part of PR review.

## fix/video-persist-in-chat (2026-10-25)

- Videos now stay in the chat after a refresh: starting a video saves the request and a `[genvideo:<id>]` reply into the chat (same pattern as pictures); opening the chat shows the player again (playing, or still rendering). Saving never fails the paid job.
- A job that finished at the provider while nobody was watching is delivered instead of being discarded at the 10-minute limit: one last provider check runs first; only still-unfinished jobs time out.
- Video messages cannot be regenerated or edited as text chat (server guard + no Edit button), so no second paid job can start by accident.
- Migration 067's private bucket and metadata are now wired to the server-side upload/download pipeline. Videos up to 50 MiB are uploaded after provider download; playback uses the owner-scoped storage object first and retains a bounded legacy fallback if upload fails. Terms/Privacy unchanged.
- **Known limit:** objects above the 50 MiB bucket limit cannot be durably stored by this pipeline and use the provider URI fallback; production end-to-end playback and CI remain release gates.

## Owner-directed deferral — 2026-10-25

- Supabase Auth leaked-password protection is intentionally skipped for now per owner direction. Retain as a documented future security-hardening task; do not describe it as enabled or resolved. This item alone should not block the current release.

## Production verification follow-up — 2026-10-25

- Applied migration `066_openrouter_logs_explicit_deny_policy` to the connected production Supabase project and verified its migration-registry entry, restrictive browser-role deny policy, and removal of the `openrouter_logs` no-policy security advisory.
- **Still open:** Auth leaked-password protection, migration-history/schema reconciliation, post-deployment OpenRouter search/billing smoke tests, media generation/fallbacks, and final reliability/security release gates. Do not mark phases complete until the evidence exists.

- **Follow-up correctness fix (2026-10-25):** accept OpenRouter Analytics API's documented `data.data` rows envelope and test the documented flat-row shape (`request_count`, `total_usage`, token metrics). The earlier fixture used a noncanonical shape and failed to catch this parsing bug; live account verification remains pending.

## Phase 3–5 priority follow-up — OpenRouter search and billing (2026-10-25)

- Production logs showed repeated HTTP 400 failures for the Responses API web-search request configured with `openrouter/auto`. Route the default and that specific Auto setting to `nvidia/nemotron-3-super-120b-a12b:free`, which OpenRouter currently documents as supporting the Responses API and tool calling. Explicit non-Auto model overrides remain supported.
- Replace the Owner Command Center's legacy `/api/v1/activity` request with the documented OpenRouter Analytics API. Discover supported metric identifiers, use bounded 7/30-day windows, keep provider-reported spend separate from Supabase cost records, and treat credits metadata as optional.
- Add regression tests for search model selection and billing analytics response shape, auth header, date bounds, and credits-endpoint failure isolation.
- **Security/cost:** no provider secrets or prompt/completion content are added to logs. The search model is free-tier; the web-search tool/engine may still have separate provider charges, so this does not guarantee zero cost for browsing itself.
- **Validation:** CI and Documentation Gate pass on the final revision; live production smoke tests remain required before calling the provider workflows verified.

## Phase 3–5 audit snapshot (2026-10-25)

- Record read-only production evidence for the active Vercel commit, Supabase migration-label drift, OpenRouter telemetry grants/RLS, the Auth leaked-password-protection warning, and a historical Connect redirect rejection.
- Explicitly retain Phase 3–5 as open: the telemetry policy change is defense in depth, and migration reconciliation, Auth configuration, provider live smoke tests, spend/idempotency checks, and end-to-end release tests remain outstanding.
- **Validation:** evidence is based on read-only Vercel/Supabase inspection and source review. No production migration, Auth setting, or paid provider generation was executed.

## Phase 3 — explicit OpenRouter telemetry access boundary (2026-10-25)

- Add migration `066_openrouter_logs_explicit_deny_policy.sql` with an explicit restrictive `USING (false)` / `WITH CHECK (false)` policy for `anon` and `authenticated` on `public.openrouter_logs`; revoke browser/public privileges and preserve server-side `service_role` select/insert.
- Add `db/tests/066_openrouter_logs_explicit_deny_policy.test.sql` to verify RLS, deny-policy shape, browser-role privileges, and service-role access.
- **Validation:** migration and SQL regression test added to the feature branch. They have not been run against CI or production, and the migration has not been applied to production. Do not merge/apply until database tests and Documentation Gate pass. This defense-in-depth change does not reconcile historical migration drift.

## Phase 3 transcription discovery CI fix (2026-10-25)

- Fix task-filtered model discovery: transcription returns text, so catalog discovery accepts text-output models while requiring explicit audio input.
- Keep modality checks strict and cover audio-input/text-output eligibility in regression tests.
- **Validation:** rerun CI and Documentation Gate; do not merge unless required checks pass.

## Phase 3 modality fixture correction (2026-10-25)

- Update the transcription adapter fixture to model audio input and text output accurately; preserve strict runtime modality validation instead of relaxing capability gates to satisfy an outdated fixture.
- **Validation:** CI and Documentation Gate must pass on the latest PR head.

## Phase 3 adapter CI follow-up (2026-10-25)

- Preserve supported OpenRouter catalog modality aliases for speech and transcription while keeping them on their dedicated endpoints.
- Correct the rerank adapter regression fixture to assert the requested `topN` bound.
- **Validation:** rerun CI and Documentation Gate on the updated PR head; no merge until both pass.

## feat/phase-3-openrouter-capability-adapters (2026-10-25)

- Add validated provider adapters for OpenRouter image generation, TTS, transcription, embeddings, structured decisions, and reranking; keep specialized capabilities out of generic chat routes.
- Validate model IDs, audio and image payload bounds, embedding vector shape, transcription output, reranking indices/scores, and provider errors. Image responses must contain supported base64 data; adapter deliberately does not fetch arbitrary provider-returned URLs.
- Correct catalog output/input modality matching for speech, transcription, and embeddings. Add bounded embedding validation and a dedicated `/rerank` request/response path.
- Add regression tests for adapter normalization, invalid payloads, malformed responses, required client methods, and SSRF-safe image handling.
- **Validation:** CI must pass on the final PR head. These are adapter implementations and mocked contract tests; live credentials, model-specific endpoint support, cost settlement, and deployed end-to-end provider smoke tests remain release gates. Unsupported or unverified routes must stay disabled.

## feat/openrouter-clean-tier-routing-v2 (2026-10-25)

- Add a normalized OpenRouter model registry from the owner-provided model inventory, including capability, input/output modality, endpoint family, and explicit tier assignments.
- Keep source-inferred model IDs ineligible until the live OpenRouter catalog verifies them; do not route image/video/audio/transcription/embedding/reranking/decision tasks through chat completions by assumption.
- Add tests for model ID uniqueness, tier eligibility, inferred-ID gating, and same-capability fallback requirements.
- Document OpenRouter as the provider billing source of truth while retaining server-side tier entitlement, privacy, capability, and output validation.
- **Validation:** automated tests and documentation gate must pass on the final PR head. The registry is not proof that each provider-specific adapter is integrated; unsupported specialized routes must remain disabled until request/response schemas and provider smoke tests are verified.

## feat/chat-embedded-maps-rich-cards (2026-10-24)

- Add a registered `map` Generative UI widget that embeds Google Maps directly in the chat for a known place or route.
- Build iframe and external navigation URLs only from bounded plain-text origin/destination/query fields; never accept a model-supplied iframe URL. Add accessible titles, lazy loading, responsive mobile styles, and an explicit Open in Google Maps action.
- Extend the system prompt with map-widget selection rules and prohibit inventing current location, route distance, ETA, traffic, ratings, or opening hours. A map embed is not presented as proof that live route details were verified.
- Add regression checks for map-widget guidance, registered rendering, fixed Google hostnames, and refusal to load arbitrary iframe URLs.
- **Validation:** pending CI on the pull request. Google Maps embed behavior, CSP compatibility, iPhone Safari interaction, and real route display must be smoke-tested in the deployed preview before merge. This phase does not add Routes API-backed ETAs or traffic data.

## Owner session bootstrap diagnostics (2026-10-24)

- Add privacy-safe server-side rejection reason logs for the Owner Command Center bootstrap so production failures can be distinguished (origin/host, allowlist/IP, rate limit, token verification, email allowlist, or audit write).
- Do not log access tokens, cookies, raw client IP addresses, or email addresses. Preserve the generic 404 response and strict email + IP checks.
- Add an HTTP regression test verifying an IP-allowlist rejection is logged with a safe reason and without sensitive values.
- **Validation:** CI must pass on this PR head before merge. After deployment, inspect the production runtime logs for `owner session bootstrap rejected` and use the reason field to correct the configuration or request path.

## Owner Command Center tile visibility bootstrap (2026-10-24)

- Trigger the owner-session bootstrap immediately after a signed-in session is established so the hidden-by-default Owner Command Center tile can become visible after server verification.
- Keep the tile hidden unless `owner.nasrinai.com/v1/owner/session` returns HTTP 204; the server remains responsible for verifying both the allowlisted email and client IP. Sign-out continues to hide the tile, and clicking it still triggers fresh verification before navigation.
- Add a regression test covering the sign-in lifecycle bootstrap trigger.
- **Validation:** CI passed on the initial code commit (run 6475). The Documentation Gate failed because this required file was not updated in the PR; this entry corrects that omission. Re-run CI and the documentation gate on the updated PR head before merge. Live production verification remains required.

## OpenRouter completed video status recovery (2026-10-24)

- Normalize nested OpenRouter video status responses and preserve the original provider operation ID when the completed response omits its own identifier.
- Recognize nested `video` status envelopes and add regression tests for completed jobs whose status payload has no top-level ID.
- **Validation:** CI must pass on this follow-up PR; a fresh production OpenRouter video generation is still required to verify MP4 retrieval and inline playback end to end.

## fix/video-inline-chat-preview — show completed OpenRouter videos in chat (2026-10-24)

- Render a native inline MP4 player in the assistant message when the video job reaches `completed`, while retaining a Download MP4 link.
- Serve the authenticated, owner-checked video content endpoint with `Content-Disposition: inline` so browsers can play it in the chat instead of forcing a download.
- Validate the download URL shape before assigning it to the player; show a fallback message if preview loading fails.
- **Validation:** CI required; verify a fresh OpenRouter video end-to-end after deployment. Existing historical jobs may need a status poll to finalize and expose their content URL.

## fix/video-job-stall-diagnostics — stalled video jobs and stage telemetry (2026-10-24)

- Add structured timing logs for provider job creation, status polling, job age, and MP4 download, including provider/model/tier and a stage label without logging prompts or credentials.
- Add a configurable maximum processing age (VIDEO_JOB_TIMEOUT_MS, default 10 minutes; accepted range 60 seconds to 1 hour) so jobs do not remain in progress forever.
- Persist a safe failure when the provider result cannot be downloaded; expose transient provider polling warnings to chat and back off repeated status requests.
- Avoid automatically creating a second provider job when a status check fails.
- **Validation:** GitHub CI test suite passed on the PR head; documentation gate initially failed because this entry was missing and is now being added. Live OpenRouter generation and production Vercel logs remain unverified.

## fix/video-missing-frame-rates — video models rejected for missing frame-rate list (2026-10-24)

- **Root cause of "No available video model supports this duration and quality…" (owner screenshot 7:47 PM):** the live OpenRouter `/videos/models` catalog (checked 2026-10-24, 30 models) lists no `supported_frame_rates` for any model, and the route code skipped every model without one. So every request failed regardless of length or quality.
- A missing frame-rate list now means "provider default": the route returns `fps: null`, nothing is stored or forced, and `fps` is not sent to the provider. When a model does advertise frame rates, behavior is unchanged (requested rate, else 30, else the first).
- Unset (null/undefined) parameters are no longer sent in the OpenRouter video request body.
- **Validation:** new tests built from the live catalog shape in `test/openrouter.test.js` (route, and a mocked end-to-end create that asserts no `fps` is posted) and `test/videos-plan.test.js` (written first, failing before the change). `npm test` and `npm run check:secrets` results are in the PR. **No real video was generated**; the live create call, credits and output are still unverified.
- Not changed: the route picks the first catalog model that fits, so the model (and its price) is whichever OpenRouter lists first. Owner: set `OPENROUTER_VIDEO_PRO_MODEL`, `OPENROUTER_VIDEO_MAX_MODEL` and `OPENROUTER_VIDEO_ULTRA_MODEL` in Vercel to choose models and cost.

## fix/video-rate-limit — hourly video limit message and counting (2026-10-24)

- Chat video creation reused the sign-in rate limiter, so hitting the hourly video limit showed "Too many sign-in attempts. Please wait a while and try again." It now uses a dedicated `video` limiter with its own bucket and the message "You have reached the hourly video limit. Please try again later."
- The limit is now counted only when a video is actually started (after plan, length and model-capability checks, and not on cache hits). Before, every request that passed the plan check used a slot, so failed attempts could use up the whole hour.
- `VIDEO_PER_HOUR` is unchanged (default 1, allowed 1–10). **Owner:** set `VIDEO_PER_HOUR` in Vercel if one video per hour is too low.
- Not changed (same wrong sign-in message, different endpoints): the Video Studio render/export and ElevenLabs audio limits in `src/routes.js`. Left for a separate change.
- **Validation:** new tests in `test/videos-plan.test.js` (written first and failing before the change); `npm test` 1023 pass, 0 fail, 1 skipped; `npm run check:secrets` clean. No real video was generated.

## fix/video-generation-flow — chat video creation and "photos into video" (2026-10-24)

- **Automatic tier:** the default "Automatic" selection (and no selection) now uses the video tier of the account's plan instead of failing with "Video generation requires selecting Pro, Max or Ultra" / "Select Ultra for Ultra video options". It never goes above the plan; explicit tier choices keep their entitlement checks.
- **Clip length:** the OpenRouter video route now resolves a requested length to one the model actually advertises (an exact match on any model wins; otherwise the nearest, longer before shorter, never above the provider maximum). The resolved length is what is created and stored, and the chat shows it. Previously any length not listed exactly (for example 2 seconds) failed with "No available video model supports this duration and quality".
- **Chat flow:** removed the native resolution and FPS dialogs ("Choose 30 or 60 FPS") that blocked mobile browsers; the browser no longer forces quality or FPS (the server chooses from the plan and the model's advertised options). The clip length is read from the message ("2 sec video of…"), default 8 seconds. The "ready" notification no longer says every video is Ultra.
- **Intent:** "edit this into video", "make a video from these photos", "put these images into a reel" and "make a slideshow from these pictures" now route to video instead of ordinary chat (which answered that it cannot create video). Image deliverables (thumbnail, logo, poster…) still route to image creation.
- **Photos:** video generation starts from a description and has no image-input path, so a video request with photos attached now offers Video Studio (photo timeline, trim, titles, audio, MP4 export) instead of silently ignoring the photos.
- **Removed:** the pre-send "weekly video-seconds allowance" confirm dialog; the allowance notice is now shown in the "I'm creating your video" message. Owner: tell me if you want an in-page Confirm step back.
- **Validation:** new regression tests in `test/openrouter.test.js`, `test/videos-plan.test.js`, `test/creative-intent.test.js` and `test/app-video-send.test.js` (written first and failing before the change). Real video generation against the live OpenRouter catalog and credits has **not** been run from this change; the audit's live video smoke test is still open (`docs/audit/NASRINAI_AUDIT_STATUS_2026-10-24.md`).

## PR #586 — Fix structured UI fallback tests (2026-10-24)

- Correct the base renderer's structured UI envelope regex so it matches literal `[[ui]]` and `[[/ui]]` delimiters instead of escaped-backslash patterns.
- This restores the readable search-request fallback and safe generic fallback for malformed payloads when the optional UI enhancer is unavailable.
- **Validation:** The latest CI run showed 2 failures in `test/reply-format.test.js` (tests 688 and 689). Re-run the test suite and Documentation Gate after this fix; results are not yet verified.

## Raw structured UI payload rendering fix (2026-10-24)

- Make the Generative UI marker parser tolerant of whitespace around `[[ui]]` and `[[/ui]]` delimiters.
- If a structured UI block is malformed or unsupported, show a safe readable fallback instead of exposing raw protocol JSON in the chat transcript.
- Add a second safety net in the base formatter so raw UI payloads are never shown even if the optional Generative UI enhancer fails to initialize; valid search payloads become a readable search-request fallback.
- **Validation:** CI and browser smoke tests are required before merge/deployment; verify search requests render as cards on mobile and no `[[ui]]` payload is visible.

## Guest/Quick free-model capability and structured rendering (2026-10-24)

- Discover live OpenRouter text-capable models for Guest/Quick as well as paid tiers, then filter Guest/Quick candidates to IDs explicitly marked `:free`; this avoids limiting discovery to the static Nemotron shortlist.
- Add `OPENROUTER_FREE_MODELS` so operators can configure additional OpenRouter model IDs that are explicitly marked `:free` without a code deployment; non-free IDs are ignored for this list.
- Keep Guest/Quick strictly on OpenRouter candidates ending in `:free`, with no paid or cross-provider fallback.
- Render structured `search` UI payloads as a safe, readable search card instead of exposing raw `[[ui]]` JSON in chat. The card represents the request only; it does not fabricate search results or citations.
- Add regression coverage for configured free-model eligibility and rejection of paid IDs.
- **Validation:** CI and live provider/UI smoke tests must pass before merge/deployment.

## PR #581 — Routing regression test correction (2026-10-24)

- Correct the free-first paid-tier routing test to assert the configured OpenRouter candidate behavior without assuming a paid fallback that the fixture does not establish.
- **Validation:** Re-run CI on the updated PR head; this commit does not itself establish that the full test suite passes.

## PR #581 — Free-first model routing and privacy disclosures (2026-10-24)

- Guest and Quick routes accept only explicitly free OpenRouter model IDs ending in `:free`; no paid fallback is allowed for these tiers.
- For simple intent on Pro, Max, and Ultra, prioritize explicitly free OpenRouter candidates before otherwise eligible tier-authorized models. Paid fallback remains available only within the user's tier and existing capability/privacy policy.
- Add regression tests for free-first paid-tier selection and fallback behavior.
- Update the Privacy Notice and Terms of Service to explain that inputs are not sent to third-party providers for the purpose of training their general models, while filtered/minimized guest-conversation content may be used to improve NasrinAI. Automated filtering is not guaranteed to catch every sensitive detail.
- **Validation:** CI must pass on the final PR head before merge. Production routing, provider behavior, and deployment have not been independently verified by this change.

## security/undici-audit — undici advisory (2026-10-24)

- Lockfile-only update of `undici` (via `@vercel/sandbox`) from 7.30.0 to 7.30.1; `npm audit --audit-level=high` reports 0 vulnerabilities. No package.json change.

## fix/openrouter-routing — OpenRouter data policy and failover (2026-10-24)

- Add `OPENROUTER_DATA_COLLECTION` (default `allow`; `deny` supported). Private requests (contact details, attachments) always send `deny`, and a configured `deny` is never loosened by a caller. Privacy notice updated and `LEGAL_PRIVACY_VERSION` bumped to `2026-10-24`.
- A named model missing from the live catalog now fails as `unavailable` and the router tries the next candidate, instead of silently calling the first catalog model. Image and video keep capability-based discovery.
- A 400/422 reply from one chat model now fails over; 401/403 still fail fast.
- **Validation:** `npm test` passed locally (998 pass, 0 fail, 1 skipped). Not tested against live OpenRouter; run `npm run verify:openrouter` with the production key and remove model IDs that are not `verified`.

## PR #564 — Live OpenRouter model pricing lookup (2026-10-24)

- Add a server-side helper for OpenRouter's `GET /api/v1/model/{author}/{slug}` endpoint, with strict slug validation, bounded request timeout, five-minute cache, and safe handling of missing/invalid pricing.
- Add unit coverage for model ID validation, cache behavior, forced refresh, malformed responses, missing models, and text-cost estimation.
- Pricing rates are estimates for planning only; actual incurred cost must continue to use provider-reported usage cost when available. This helper is not yet wired into all billing/Owner Console paths.
- **Validation:** CI unit, syntax, secrets, dependency-audit, and database jobs passed on the implementation commit. Documentation Gate failed because this required changelog entry was missing; this commit adds it and must rerun that gate.

## PR #561 — image provider/model default pairing (2026-10-24)

- Fix image-tier configuration so an explicit provider override receives a model ID belonging to that provider when no model override is supplied. This prevents mismatched adapters and model IDs when tier defaults originate from another provider.
- Add regression coverage for Gemini, OpenAI, and OpenRouter primary/fallback routes.
- **Validation:** CI passed for the implementation and regression test. Documentation Gate is rerunning after this required changelog entry. Live image generation still requires a production smoke test with provider credentials; video enablement is configured separately.

## PR #559 follow-up — image routing CI fixes (2026-10-24)

- Keep credential-backed image defaults for all four tiers without requiring local model-price metadata; preserve explicit per-tier overrides and provider capability checks.
- Update the existing image-tier regression expectation to reflect that configured provider credentials now enable default routes for tiers 3 and 4 as well as tiers 1 and 2.
- Add the required PR changelog entry so the Documentation Gate can validate the change.
- **Validation:** CI must pass on the follow-up commit, including image routing tests, syntax/secret checks, database tests, and the Documentation Gate. Live provider image generation remains a separate end-to-end check.

## Platform-wide intent understanding and action routing (2026-10-23)

- Extend the fix beyond photo recall: the shared chat system prompt now directs every task to infer desired outcome, target, existing-vs-new resource, conversation continuity, and the correct available tool/workflow.
- Add clarification discipline so retrieval, factual questions, troubleshooting, and continuation do not trigger irrelevant creative questionnaires; preserve user constraints and ask only for materially missing inputs.
- Keep action safety server-enforced: ownership, permissions, tier/quota, privacy, and confirmation requirements remain mandatory. The model must not claim tool actions or verification that did not happen.
- Add a regression test for the shared platform prompt contract. Full CI and deployed behavior verification remain pending.

## Photo Library intent routing regression (2026-10-23)

- Fix the generated-image recall detector to recognize “photo/photos” alongside “picture(s)” and “image(s)”. The previous detector silently missed the natural wording shown in the owner screenshots (“I want to see all the photos generated” and “show me my photos in my library”), allowing the request to fall through to the image-creation flow or a generic response.
- Add regression cases for both phrases, related photo-retrieval phrasings, and ordinary requests to create or find photos of subjects so retrieval intent does not swallow new image requests.
- Keep retrieval server-side, signed-in-user-only, and owner-scoped; the image endpoint still independently checks ownership. No auth, storage, retention, budget, or generation controls are weakened.
- **Validation:** source-level tests added; CI and deployed iPhone Safari verification are pending.

## PR #543 — Owner Command Center security and read-only telemetry (2026-10-23)

- Add a server-enforced `/owner` boundary with verified Supabase identity, exact IPv4/IPv6 allowlists, trusted client IP resolution, short-lived HttpOnly/SameSite=Strict session cookies, shared IP rate limiting, generic no-store 404 responses, and server-only audit writes.
- Restrict production Owner Console pages and APIs to `owner.nasrinai.com`; production session bootstrap must terminate on that host and only accepts the canonical main-site origins for same-site cross-origin bootstrap. Add regressions ensuring the main-site host cannot mint or use the owner session.
- Add a responsive read-only console with aggregate AI usage/cost estimates, Auth record totals, active user/guest IDs and a usage-based 7-day return rate, paid plan-period counts, automation health, database reachability, and derived AI-failure/stale-job signals.
- Renumber the Owner Console database migration and SQL tests to `057_owner_console_metrics.sql` and `057_owner_console_metrics.test.sql`. RPCs are restricted to `service_role`; browser table grants/RLS are not broadened.
- Add follow-up migration `058_owner_console_auth_audit.sql` and its SQL test for aggregate Supabase Auth audit categories. The new RPC returns counts only, omits raw payloads and personal identifiers, and reports source unavailability when the compatible Auth audit table is not exposed.
- Add an optional read-only Vercel production-deployment adapter that stays unavailable unless a dedicated server token and exact project/team IDs are configured. No deploy/cancel action is exposed.
- Add a durable incident register with confirmed create/acknowledge/resolve actions, server-role-only RPCs, an RLS-protected table, and an audit event for every state change. Derived failure signals do not automatically create incidents, and alert delivery is not yet connected.
- Add aggregate usage CSV exports with fixed windows, audit requirements, and spreadsheet-formula-injection protection.
- Production environment inventory confirmed owner email/IP keys exist without decrypting them; a dedicated sensitive `OWNER_SESSION_SECRET` was created. The values were not read or committed. Migration 057 has not been applied to production, and no merge or deployment was performed.
- **Validation:** latest CI passed: `npm test` (958 passed, 0 failed, 1 skipped), JavaScript syntax check, `npm run check:secrets`, `db/tests/run.sh` (including repeatable migration execution, aggregate RPC permissions, and incident lifecycle audit checks), and `npm audit --audit-level=high`. Documentation Gate passed. Vercel preview builds remain canceled by the configured ignored-build step, so visual desktop/iPhone verification is not yet available.

## Historical reply metadata follow-up — tokens and completion time (2026-10-23)

- Restored assistant replies without saved usage metadata now show approximate input/output/total token counts.
- Restored replies now show an approximate elapsed time between the saved user message and assistant reply when both timestamps exist, rather than `Not reported`; the UI labels this as an estimate and explains that exact generation latency was not persisted.
- Live replies and historical replies with stored provider metadata continue to use their supplied usage and duration values.
- Regression assertions cover the token fallback and estimated elapsed-time fallback.
- **Validation:** Vercel commit status was successful on the previous PR head; new CI checks are required for this update before merge.

## Historical reply token display follow-up (2026-10-23)

- Fix the current `main` behavior: restored assistant messages without saved provider usage metadata now show approximate input/output/total token counts instead of `Not reported`.
- Historical estimates use saved user and assistant text lengths and are explicitly marked estimated; exact provider usage cannot be reconstructed when it was not persisted originally.
- Live replies continue to use response usage from the server. Added regression assertions for the fallback and explanatory tooltip.
- **Validation:** changes committed on a fresh branch from current `main`; CI must pass before merge and deployment.

## PR #539 follow-up — Refresh-safe conversation restoration (2026-10-23)

- Restore saved conversation messages on startup without marking historical assistant replies as fresh, so automated pull-request actions remain restricted to newly generated replies.
- Preserve the saved conversation pointer and visible chat during temporary restore failures; clear it only when the server explicitly reports the conversation is missing or expired.
- Restore response metadata when supplied by the server.
- **Validation:** CI identified a source-contract regression because the history rendering call no longer matched the established data.messages.forEach form. Restored that form while keeping metadata restoration. Re-run CI to verify all tests and documentation gate.

## Multi-site video coverage follow-up (2026-10-23)

- Extend the safe social embed route and strict frontend player-origin allowlist to public Instagram posts and Reels.
- Add the official Instagram player origin to both application and Vercel Content Security Policy frame-src directives.
- Keep private or blocked content provider-controlled; retain the source link if playback is unavailable.
- **Validation:** GitHub CI passed (919 tests passed, 0 failed, 1 skipped); dependency audit, database checks, and Documentation Gate passed. Live provider quota behavior, public-post playback, and mobile/browser smoke tests remain pending.

## PR #532 follow-up — Multi-site embeds and verified search fallback (2026-10-23)

- Wire the optional official Google Custom Search adapter into the OpenRouter-first web research path; when OpenRouter is unconfigured, unavailable, or rate-limited, return real provider results instead of inventing a link.
- Keep Google candidate results as untrusted retrieval context; do not label every result as a citation unless the answer-producing search provider actually cites it.
- Strip model-authored URLs that are not present in trusted search citations or explicitly supplied by the user. Buffer web-search output until citations are available so an invented URL is never briefly rendered during streaming.
- Extend the existing strict social oEmbed route and client player-origin allowlist to Vimeo and Dailymotion while preserving YouTube, TikTok, and Facebook behavior.
- Add regression tests for fallback search, source provenance, invented URLs, and multi-site player allowlists.
- **Validation:** GitHub CI passed (919 tests passed, 0 failed, 1 skipped); dependency audit, database checks, and Documentation Gate passed. Production provider behavior, deployment configuration, and real-device playback still need verification.

## Video Studio — durable detached MP4 render worker (2026-10-23)

- Add a private, tenant-owned render job queue with an atomic PostgreSQL `SKIP LOCKED` claim function, idempotency keys, durable status, progress, and failure metadata.
- Snapshot the authenticated source MP4 and selected project's saved audio timeline into the private `video-studio-assets` bucket before accepting the job; the browser no longer needs to remain open for rendering to continue.
- Run FFmpeg in an isolated Vercel Sandbox as a detached process, poll its durable job marker from a scheduled worker, and save completed MP4s back to private storage. Owner-check status and download endpoints.
- Update the Studio export control to enqueue and poll the job and download the private result. Existing browser-side timeline renderer remains available for full multitrack visual previews/exports.
- Apply migration `056_video_studio_render_jobs.sql` before enabling the feature in production. Sandbox execution and production storage require live environment verification; CI results are pending.

## PR #531 follow-up — preserve user intent in Video Studio chat (2026-10-23)

- Put the user's actual request before the project metadata in Video Studio's shared `/v1/chat` payload, and explicitly label project details as reference-only context. This reduces the chance that a long project prompt or clip list overshadows the task the user actually asked for during intent classification.
- Add a UI regression assertion for the ordering. Video Studio continues to use the shared authenticated Chat API; no duplicate model orchestration was introduced.
- Validation: pending CI for this follow-up.

## PR #531 follow-up — transient model cooldown for faster failover (2026-10-23)

- Add a bounded, per-model cooldown after retryable provider outages (unavailable, timeout, busy) so subsequent requests can use healthy fallback models without repeating the same failing attempt.
- Cooldowns expire automatically, are isolated by provider/model/effort, and are capped at five minutes. Tier selection, privacy/capability checks, spend controls, and provider retry behavior remain authoritative.
- Add a regression test covering first-attempt OpenRouter priority and subsequent-request fallback during the cooldown.
- Validation: pending CI for this follow-up.

## PR #531 — Unified runtime implementation: OpenRouter-first orchestration across Chat and Code (2026-10-23)

- Enforce the requested routing sequence in the shared model policy: classify intent and apply the selected tier's level ceiling first, then attempt configured OpenRouter candidates before dedicated coding providers and other configured providers.
- Rank verified OpenRouter models by task intent while retaining unverified configured OpenRouter IDs only after verified task matches; preserve the configured fallback-provider order.
- Keep the dedicated Max/Ultra coding lane available as a fallback rather than allowing it to bypass OpenRouter-first ordering. Existing privacy, capability, spend reservation, entitlement, and retry checks still run before a model call.
- Strengthen the Code assistant's runtime instructions to trace and reuse the platform's shared services across Chat, Code, Video Studio, and shared infrastructure, and require cross-surface regression coverage.
- Add regression tests for OpenRouter candidate priority and policy-level selection before the dedicated coding lane.
- Scope note: this PR implements a real shared-routing behavior change and Code workflow enforcement. It does not claim to add new video render infrastructure or rewrite existing Chat/Studio systems that are already present in the repository; those require separate implementation and verified provider/runtime constraints.
- **Validation:** pending CI for this PR. No production secrets, database schema, or deployment settings changed.

## Follow-up — Answer first, optional video embeds (2026-10-22)\n\n- Keep all user queries on the normal assistant response path; never replace an answer with a video-search-only response.\n- After the answer is rendered, enrich it with verified, relevant video embeds when discovery succeeds. If no playable video is available, retain the answer without an embed or a failed-search warning.\n- Preserve safe YouTube host/video-ID validation and keep specialized media discovery as an optional capability, not a substitute for broad assistant reasoning.\n- OpenRouter remains the primary model gateway when `AI_PROVIDER=openrouter` is enabled; this frontend change does not alter provider credentials or deployment environment.\n- Validation: regression test added; CI and production behavior must be verified before merge.\n\n## PR — OpenRouter-authoritative billing and reliable YouTube embeds (2026-10-22)

- Stop using local OpenRouter model-price snapshots and the `MODEL_PRICES_JSON` override to block OpenRouter text calls. OpenRouter's live model catalog remains the source for capability/model selection, and its reported `usage.cost` is the source for actual billed cost.
- Reserve the configured per-request/remaining-budget ceiling before OpenRouter calls and reconcile it with the provider-reported cost; retain budget enforcement without a local per-model price table.
- Skip OpenRouter catalog refreshes in the ordinary chat policy path to avoid adding a network round-trip to every message.
- Keep ordinary greetings on a deterministic path before project, Library, memory, and semantic-context lookups.
- Keep bare `youtube`, `MrBeast`, and `mr beast` in ordinary chat so they cannot silently divert submission; explicit video/embed requests continue to use YouTube discovery.
- For vague embed follow-ups, reuse the title from the assistant's cited video; when API search returns no results, safely embed only exact YouTube-host URLs with valid 11-character video IDs.
- Add regression coverage for provider-reported OpenRouter cost, bare-keyword submission routing, embed follow-up query extraction, and fast greeting behavior.
- **Validation:** CI and preview/device checks pending. No API keys or production environment variables are changed.

## PR #504 — Fix provider-qualified model pricing (2026-10-21)

- Normalize an exact provider prefix before resolving a selected model against the existing price registry, fixing known priced models being treated as unknown when the router passes a qualified model ID.
- Preserve fail-closed behavior for genuinely unknown model IDs; no unknown model is treated as free.
- Add regression coverage for qualified/unqualified known model IDs and an unknown model.
- **Validation:** CI and Preview smoke tests pending; confirm basic chat, stored FAQ/legal answers, current-facts browsing, and spend reservation before merge/deployment.

## Proposed PR — Compact mobile reply actions and viewport-aware details popover (`fix/actually-compact-reply-popover`)

- Reduce reply details popover width to 248px on mobile with 20px viewport gutters and reduce internal padding.
- Position the panel relative to the viewport, flip above the trigger when the space below is insufficient, and reserve the fixed composer area so the popover cannot cover it.
- Left-align reply action icons and reduce gaps between controls.
- Fixes the Documentation Gate requirement by recording this PR in the required changelog.

## Proposed PR — Video Studio button and padding normalization (`fix/video-studio-buttons-padding-v2`)

- Normalize icon-only controls to fixed square dimensions with consistent borders, alignment, and line-height; prevent inherited button padding from inflating the media-bin plus button.
- Standardize editor toolbar, save, canvas, timeline, and clip-action button heights/padding; ensure media import button fills its container without overflow.
- Add responsive rules for narrow phones and regression checks for fixed icon dimensions, box sizing, and mobile breakpoints.

## Proposed PR — Video Studio button and padding consistency (`fix/video-studio-button-spacing`)

- Normalize button hit areas, padding, gaps, and line-height across the create, project, timeline, inspector, and export controls.
- Prevent project action buttons from overflowing narrow layouts; make tabs horizontally scrollable and improve small-phone spacing.
- Add visible keyboard focus rings and explicit disabled-button affordances.
- Add regression assertions for consistent sizing and responsive breakpoints.

## Proposed PR — CapCut-inspired Video Studio workspace (`feat/capcut-style-video-studio`)

- Replace the previous spacious template/timeline page with an editor-first, dark workspace inspired by familiar desktop video editors while retaining NasrinAI branding.
- Add a left media bin, centered preview canvas, horizontal clip cards/timeline, and right-side clip properties panel.
- Wire Import media, Save project, Create scene, Text focus, Audio import, and Export navigation to existing functional flows.
- Keep the layout responsive for tablet/mobile and add regression coverage for unique DOM IDs, core editor controls, media bin, and responsive styles.
- Scope note: this improves the editing workspace and does not claim full CapCut parity; multi-track editing, transitions, keyframes, captions/effects, and a server render worker are not included by this change.

## Post-merge Video Studio preview fix (2026-10-20)

- Added image and audio preview rendering for uploaded cloud assets; previously the inspector attempted to show every media type in a video element.
- Added matching preview styles and a regression test. Browser-based playback/export on real devices remains a manual verification gate.

## Proposed PR — Durable Video Studio media assets (`feat/video-studio-persistent-assets`)

- **Storage:** add migration 052 for a private `video-studio-assets` Supabase Storage bucket with a 50 MB object limit and video/image/audio MIME allowlist; no direct browser policies are granted.
- **API:** add authenticated, owner-scoped one-time upload URLs, short-lived signed download URLs, and asset deletion. Object keys are derived server-side from the verified tenant/actor plus a UUID; the service key never reaches the browser.
- **Studio:** cloud save uploads local media bytes before saving project metadata, persists validated asset IDs/MIME types, and resolves signed URLs when reopening a project. The server rejects cloud projects that claim an uploaded clip without a durable asset ID.
- **Cleanup:** project updates/deletion attempt to remove no-longer-referenced assets after the project mutation succeeds. Storage cleanup is best-effort; failed cleanup can leave an orphan, but ownership scoping prevents cross-user deletion.
- **Tests/docs:** add service-level tests for auth, size/type validation, owner scoping, private URL signing, and frontend/cloud-document integration; add database assertions for bucket privacy/limits; update architecture docs.
- **CI follow-up:** the first database run showed that plain PostgreSQL CI does not create Supabase's `storage.buckets` schema. Migration 052 and its DB assertions now skip only the Storage-specific DDL/assertions when that schema is absent; on Supabase the bucket is still created and checked.
- **Deployment gates:** CI and DB tests must pass. Migration 052 must be applied through the approved migration process, then verify real signed-in upload/save/reopen/delete on staging. Browser rendering remains client-side; this does not add a server-side render worker.

## Proposed PR — Require optimistic versions for Video Studio cloud saves (`fix/video-studio-version-conflicts`)

- **Change:** reject cloud project updates that omit a positive `expected_version`; this prevents a client from bypassing the optimistic concurrency guard and silently overwriting another edit. Existing stale-version updates continue to return a conflict response.
- **Regression coverage:** assert the route rejects missing versions with a clear, actionable error.
- **Validation:** CI must pass before merge. Real signed-in concurrent-save testing remains pending.

## Proposed PR — Video Studio Safari seek-event race guard (`fix/video-studio-renderer-media-races`)

- **Change:** browser timeline export registers the media `seeked` listener before setting `currentTime`, avoiding a race where Safari can dispatch the event before the listener exists. Seek waits are bounded and return a clear error on timeout/failure.
- **Regression coverage:** added a source-level test for the listener-ordering guard.
- **Validation:** GitHub Actions must pass before merge. Actual export playback still needs manual Safari/iOS and desktop-browser verification; codec support varies by browser. This change does not add durable cloud asset storage or server-side rendering.

## Customer location, internal Maps, and image understanding follow-up (2026-10-18)

- Added an assistant-reply **Enable location** action for replies that indicate GPS/current location is needed. It requests browser geolocation only after an explicit tap, shows permission/timeout/unsupported states, and provides manual-location fallback.
- Passed validated coordinates as transient chat system context for the active turn, excluded location-aware turns from semantic caching to avoid cross-location answer reuse, and kept coordinates out of the visible user message.
- Hid the Google Maps status card from the customer-facing Google connection list without removing the internal Maps service code.
- Added system guidance to inspect actual image attachments; existing attachment parsing and provider attachment forwarding are retained.
- Added regression tests for transient location context/cache bypass, location CTA/manual fallback, and uploaded image forwarding.
- **Validation status:** GitHub source edits and focused tests are committed to this branch. Tests have not yet been executed in this session; do not merge until CI passes. Live Google Maps API availability and accurate route/place results still require deployment/configuration verification.

## Proposed PR — Customer location permission foundation (`feature/customer-location-consent`)

- **Owner request (2026-10-18):** let NasrinAI use a customer's device location when the customer chooses to share it.
- **Change:** permit same-origin browser geolocation in Node and Vercel Permissions-Policy headers; add a focused policy regression test and `docs/customer-location.md` describing consent, privacy, fallback, and completion requirements.
- **Security:** this only permits the browser to request location; it does not grant permission. No automatic prompt, coordinate storage, or location tracking is added. Camera remains disabled.
- **Validation:** a regression test was added, but CI and the full `npm test` suite have not been run from this connector session. This is foundation-only; the visible consent control and short-lived chat-context integration remain required before the customer-facing feature is complete.

## Proposed PR — Remove legacy food-ordering reference

- **Owner request (2026-10-14):** remove the obsolete food-ordering project from the current NasrinAI repository after it appeared in a domain reputation report.
- **Change:** delete `reference/crazybite-chat/`; remove its active references from the README, maintainer instructions, and roadmap; preserve the historical security findings and decision rationale without retaining the old business identity; remove the obsolete project name from the founder-knowledge test fixture.
- **Runtime impact:** no application/runtime code, routes, database, secrets, environment variables, or deployment settings changed. This does not erase old Git history and does not by itself change Gridinsoft's verdict.
- **Validation:** pending CI and review of the resulting diff.

## Proposed PR — OCC Meta channels and outbox (`feature/occ-meta-channels`)

- **Owner request (2026-10-13):** automations post and send through Facebook, Instagram, Threads and WhatsApp (Messenger later); nothing may lose users' data or cache.
- **Change:** `src/occ-meta.js` (official Graph, Threads and WhatsApp Cloud APIs), sealed tokens, migration `041_occ_channels.sql` (`occ_channels`, `occ_outbox`; new tables only) + DB test, social steps with approval or per-step auto-send, Social screen (channels, post composer, approvals), WhatsApp from a contact; Privacy Notice 2026-10-13f (no re-acceptance).
- **Data safety:** no existing table, cache or chat code is changed. Before 041 is run the CRM keeps working (Social says not ready); account deletion skips OCC tables that are not there yet and still fails loudly on any other database error.
- **Validation:** `npm test` (fake Meta for every endpoint and the outbox), DB tests on Postgres 16, browser at 1440 px and 390 px.

## Proposed PR — OCC: its own CRM app with automations (`feature/occ-contacts-pipeline`)

- **Owner decisions (2026-10-13):** OCC on its own subdomain (occ.nasrinai.com), desktop and iPhone friendly, a full CRM with automation; team-enabled access; kept until the business deletes it; social channels later (Facebook, Instagram, Messenger, Threads, WhatsApp).
- **Change:** migration `040_occ.sql` (contacts, deals, tasks, timelines, automations) + DB test; `src/occ.js`, `src/occ-automations.js`, `/v1/occ/*`; the caller's verified sign-in email for the access check; Google sign-in returns to the OCC address; `/occ/` app (`public/occ/`) with redirect from the subdomain root (`vercel.json`, `src/http/app.js`); Space tile links to it; account export and deletion include OCC; Privacy Notice 2026-10-13e (no re-acceptance); docs.
- **Effect on the live site:** none until migration 040 is run, the domain is added and `OCC_ENABLED` / `OCC_ACCOUNTS` are set.
- **Validation:** `npm test`; DB tests on Postgres 16; browser at 1440 px and 390 px (touch): sign in, import, contact, deal drag-and-drop, tasks, automation from a template running on a new contact.

## Proposed PR — OCC logo: B · Flow (`ui/occ-logo-flow`)

- **Owner choice (2026-10-13):** OCC logo option B, Flow (three triangles).
- **Change:** the OCC tile in NasrinAI Space shows the Flow mark (inline SVG, follows light/dark); `public/space-logos/occ-logo-flow.svg` kept as the brand file; `docs/occ.md`.
- **Validation:** `npm test`; browser at 390 px, light and dark.

## Proposed PR — OCC is for enterprises: contact the team (`feature/occ-enterprise`)

- **Owner decision (2026-10-13):** OCC is separate from Connect and is for enterprises, who contact the team.
- **Change:** the OCC tile says it is the CRM with automations for enterprises, separate from Connect, not live yet, with a "Contact the NasrinAI team" link (support@nasrinai.com, subject "OCC (Nasrin Client Connect) enterprise enquiry"). `docs/occ.md` records the decisions and the logo options.
- **Validation:** `npm test`.

## Proposed PR — Real site logos for sources (`feature/site-logos`)

- **Owner request (2026-10-13):** show each source's real site logo, to credit it (credits and copyright).
- **Change:** `GET /v1/site-icon?host=…` (`src/web/site-icon.js`, `readBytes` in `src/web/read-link.js`): our server finds the site's declared icon or /favicon.ico with the SSRF-safe reader, passes on only real raster images (no SVG), safe headers, cached a day, per-IP limit on lookups. `public/app.js`: logos on the Sources badges and next to each source (letter until it loads, and if none), plus a credit line "Logos and names belong to their sites…". Privacy Notice 2026-10-13d (does not ask anyone to accept again). `docs/web.md`.
- **Validation:** `npm test` (new `test/site-icon.test.js`: hosts, image kinds, icon order, caching, route headers, SVG refused); real lookup of github.com's icon from the sandbox; browser at 390 px with that icon and a letter fallback.

## Proposed PR — OCC tile in NasrinAI Space, plan for approval (`feature/occ-space`)

- **Owner request (2026-10-13):** add OCC (Nasrin Client Connect), a CRM with automation like n8n and GoHighLevel, to NasrinAI Space.
- **Change:** Space tile "OCC" (people-and-steps glyph, Coming soon); tapping it says plainly it is being built and not live yet. `docs/occ.md`: what OCC would be, the rules it must follow (tenant-scoped, AI drafts only, Confirm for outward actions, processor duties), five phases, and the owner decisions needed before the first one. No data, routes or tables yet.
- **Validation:** `npm test`.

## Proposed PR — Sources button with site badges (`ui/sources-faces`)

- **Owner request (2026-10-13, screenshot):** the sources control should look like overlapping site icons followed by "Sources".
- **Change:** `public/app.js` / `app.css`: up to three overlapping round badges (each site's first letter, first on top, shades of the ink colour) then "Sources"; the count stays in the accessible label. Real site logos are not loaded: the strict CSP allows only our own images and no third-party requests. `docs/web.md`.
- **Validation:** `npm test`; browser at 390 px, light and dark.

## Proposed PR — Softer message bubble in light mode (`ui/softer-user-bubble`)

- **Owner request (2026-10-13, screenshot):** in light mode, lessen the darkness of the person's message bubble.
- **Change:** `public/app.css`: new `--bubble` token, in light mode 76% ink mixed with the page colour (about #454545 in Mono, each palette its own); dark mode unchanged. `docs/themes.md`.
- **Validation:** `npm test`; browser: light bubble rgb(69,69,69) with white text, dark bubble unchanged.

## Proposed PR — Research citations, facts only (`feature/research-citations`)

- **Owner request (2026-10-13):** show author and citation in an organized format with a choice of citation formats; researcher-friendly, facts only (professors, researchers, students), with publication details.
- **Change:** `POST /v1/cite` (`src/web/cite.js`): the source's own publication tags (citation_*, Dublin Core, PRISM, Open Graph, JSON-LD) via the SSRF-safe reader, and Crossref's DOI record when there is a DOI; nothing found → refused, never filled in. `public/cite.js`: APA 7, MLA 9, Chicago, Harvard, IEEE, Vancouver, BibTeX from those details only. `public/app.js`: **Cite** on each web source, and "cite <link or DOI>" in the chat, show a card with the organized details, where they came from, a remembered style picker and Copy (with italics where allowed). Prompt: research answers prefer peer-reviewed/official sources and never invent authors, titles, dates, pages or DOIs. Privacy Notice 2026-10-13c (Crossref lookup; duplicate Links line removed). `docs/citations.md`, `docs/web.md`, `CLAUDE.md`.
- **Activity:** citation lookups have their own hourly allowance (`LIMIT_GUEST_CITE_HOUR` 20, `LIMIT_USER_CITE_HOUR` 120), so citing never uses up a person's web searches. The Privacy version change does not ask anyone to accept again (only a Terms change does).
- **Validation:** `npm test` (new `test/cite.test.js`); browser at 390 px: "cite <link>" card in APA then IEEE, the style remembered for a source's Cite, no author/date stated as missing.

## Proposed PR — Comparisons shown as a table (`feature/comparison-tables`)

- **Owner request (2026-10-13):** show a table when the person wants a comparison.
- **Change:** `src/ai/prompt.js` `isComparison` + `COMPARE_RULE`; `src/chat.js` adds the rule for a comparison message (and Regenerate of one): direct answer, then a Markdown table (facts only, "—" when unknown), then a short bottom line. Not in the coding chat or spoken replies. `docs/chat.md`.
- **Cache:** comparison questions get their own cache entries (`|compare` on the cache variant), so an older answer without a table is never reused; every other cache key is unchanged, so existing cache entries keep working.
- **Validation:** `npm test` (detection, prompt, chat request, Regenerate, no rule for other messages; separate cache scope, fails without the fix).

## Proposed PR — Smaller text in normal chats (`ui/chat-smaller-text`)

- **Owner request (2026-10-13):** make the fonts a bit smaller in normal chats.
- **Change:** `public/app.css`: replies 1.02 → 0.95 rem, the person's messages 1 → 0.95 rem, reply headings 1.06/0.98 → 1/0.93 rem, tables 0.9 → 0.86 rem. The coding chat keeps its own sizes.
- **Validation:** `npm test`; screenshots at 390 px before and after.

## Proposed PR — Messy file cleaner (`feature/messy-file-cleaner`)

- **Owner request (2026-10-12 backlog #2):** upload a messy Excel/CSV; get clean, organized tables and a dashboard with no data lost.
- **Change:** `public/cleaner.js` (new, browser only, no packages): reads .xlsx (shared strings, date styles, several sheets) and CSV/TSV (separator found automatically), tidies spacing, removes empty rows/columns and repeated headers, finds the header (title rows kept as notes), writes numbers/dates/percents one way (IDs with leading zeros and long digit strings left alone; ambiguous dates left as written), lists odd values and same-looking rows (never deleted), and proves every original value is accounted for. `public/app.js`: "clean/tidy/organize this" with a spreadsheet attached shows a card with the check, a dashboard, the first rows and **Download cleaned workbook** (data tabs + Summary + Changes). The file is never sent anywhere and nothing is stored. `docs/file-cleaner.md`, `docs/chat.md`.
- **Validation:** `npm test` (new `test/cleaner.test.js`: messy CSV with value check, dates, numbers, hand-made .xlsx, workbook round trip, formula text, limits; page wiring test); browser at 390 px, light and dark: no chat request made, "All 217 values accounted for", download opened again with openpyxl (real dates and numbers, IDs as text, frozen header, filters).

## Proposed PR — Web sources folded beside the reply actions (`feature/web-sources-collapsed`)

- **Owner request (2026-10-12 backlog #5):** web search with sources as links, collapsed beside the Retry button.
- **Change:** `public/format.js` `sources()` takes the "**Sources**" link list out of a web answer (http(s) only); `public/app.js` shows **Sources · n** in the reply actions, unfolding the links (site name, new tab, `noopener noreferrer`). The saved reply is unchanged, so history, copy, share and Library keep the sources; read-aloud skips them. No server or database change. `docs/web.md`.
- **Validation:** `npm test` (new tests: extraction, non-web links left alone, wiring); browser at 390 px: text without the list, button closed, tap opens two links in new tabs.

## Proposed PR — Loader while a picture, video or file is made (`ui/generation-loader`)

- **Owner request (2026-10-12 backlog #8):** a tech-style loading animation while an image, video or file is being made.
- **Change:** `genLoader` in `public/app.js`: a pixel screen lighting up in diagonal waves under a scan line, with the step and elapsed seconds. Shown while the picture itself is made (sized like the picture), while a video renders (with its %), and, slim, while a reply writes a file (replaces the "Writing your file…" text note in `public/files.js`). Element-only (CSP), `role="status"`, still with reduced motion. `docs/chat.md`.
- **Validation:** `npm test`; browser at 390 px, light and dark: the file loader appears under the text while the file is written and is gone when the reply is done.

## Proposed PR — Replies fade in; the chat stays where you read (`ui/reply-fade-no-autoscroll`)

- **Owner request (2026-10-12 backlog #9):** replies fade in; the screen stays where the user is reading instead of scrolling down.
- **Change:** `public/app.js` follows new text only while the person is at the bottom; scrolling up (wheel, finger, keys) stops it at once, scrolling back down or sending a message resumes it; streaming follows instantly instead of a smooth scroll per word. Replies fade in (`.msg.assistant.is-new`). `docs/chat.md`.
- **Validation:** `npm test`; in a browser (390 px), scrolling up mid-reply kept the position for 4 s while the reply grew (before: pulled back to the bottom); sending again followed to the end.

## Proposed PR — Smooth, bouncy, pixel-perfect busy robot (`ui/robot-smooth`)

- **Owner request (2026-10-13, screenshot):** the busy robot's turn looked like noise; make it smooth and bouncy, with a pixel-perfect turn and burst.
- **Change:** `scripts/pixelbot-logo.py` busy version (3.6 s): pops up with a bounce, the pixel grid spreads evenly (gaps, no overlap) with a bounce out and in, then shrinks. The turn now slides the face across the fixed grid (eyes and speckle move along each row and come round from the back; the light stays put) in 60 fps whole-pixel frames, so pixels never overlap or fade. Fixes the eyes, which the old busy version dropped. ~32 KB gzipped (was ~67 KB).
- **Owner follow-up:** keep it explosive; pause only at 360°. The burst now throws outer pixels further (gaps grow outwards, still no overlap) with a sharp ease-out and bounce, the face turns one full turn while burst, pauses facing front, then snaps back in with a bounce. Second follow-up: wider burst (edge thrown 1.75× its distance, wider view so nothing is cut off) and a small fixed random scatter per pixel, under half the gap so pixels never touch.
- **Validation:** `npm test`; rendered frames, light and dark.

## Proposed PR — Nasrin finds your repositories and asks which (`feature/repo-pick`, on top of #309)

- **Owner request (2026-10-13):** "check my github repository" asked for owner/repo; NasrinAI should detect the allowed repositories and ask which one.
- **Change:** `github_my_repos` tool (the connected account's repositories); coding rules: use a clear match or list them and ask; `[[repo owner/name]]` lets the page remember the project's repository (hidden), sent as `repo` with coding messages and added to the model's instructions. `docs/github.md`.
- **Validation:** `npm test`.

## Proposed PR — People stay signed in across deploys (`fix/refresh-race`)

- **Owner report (2026-10-13):** users are logged out after every merge.
- **Found (Supabase auth logs, read-only):** right after deploys (03:16, 03:53, 04:16 UTC) the same refresh token reached Supabase 2–4 times within seconds → `refresh_token_already_used` ("possible abuse") → the session is revoked.
- **Change:** the page refreshes one at a time across tabs (Web Locks); the server answers a repeated refresh token (within 20 s) with the first answer instead of calling Supabase again. `docs/sign-in.md`.
- **Validation:** `npm test` (three refreshes at once → one Supabase call, same new cookie for all; a later retry gets it too; failures not shared).

## Proposed PR — Robot turns, grows and bursts while busy (`ui/robot-burst`)

- **Owner request (2026-10-13):** the busy robot rotates, starts smaller, grows bigger and explodes, like connecting to its sources.
- **Change:** `scripts/pixelbot-logo.py` busy version: the ball grows from small, its pixels burst further out and return while it spins horizontally once (only during the burst; owner follow-up), pauses, turns back into its normal form and shrinks (3.2 s cycle). The turn is a 3D sphere like a globe (owner follow-up): each pixel moves along its row of the ball, a copy on the back comes into view, edges are shaded; ~67 KB gzipped. Two more robot moods for the thinking line: **Remembering** (a ripple of light through the pixels; Remembering, Checking your Library, Reading) and **Writing** (rows fill in like typing; Writing code, Writing, Putting it together); other stages use the burst. SMIL, CSP-safe; still version for reduced motion.
- **Validation:** `npm test`; rendered frames (small → big → burst → back).

## Proposed PR — Coding replies no longer fail after a GitHub lookup (`fix/gemini-tool-rounds`)

- **Owner report (2026-10-13):** in the coding chat, "create a prototype financial tracker in my repository" → "NasrinAI cannot answer right now".
- **Found (live usage records, read-only):** each try: Gemini asks for `github_list_files` (ok) → the tool runs (ok) → the next Gemini call fails in under a second (`provider_error`), five times. Earlier, OpenAI did the same flow fine. Gemini 3 sends a thought signature with each tool call (`extra_content` on the OpenAI-compatible endpoint) and refuses the follow-up without it; NasrinAI dropped it.
- **Change:** tool calls keep `extra_content` and send it back (`src/ai/tool-format.js`); if a model still refuses a tool round (400), the tool results go back as plain text marked as data and it answers without more tools (`flattenToolTurns` in `src/chat.js`).
- **Validation:** `npm test` (signature kept and returned; refusal → answer from text).

## Proposed PR — Up to 10 GitHub accounts (`feature/github-accounts`)

- **Owner request (2026-10-13):** "Add account" in GitHub settings, up to 10 accounts.
- **Change:** migration 039 (key `tenant_id, user_id, login`; `is_main`; one main per person; at most 10, enforced by a trigger) + DB test; store list/main/delete-one; routes `?add=1`, `POST /v1/github/main`, `DELETE /v1/github?login=`; Settings lists accounts with Main / Make main / Remove, Add account, Reconnect main account, Disconnect all. Privacy `2026-10-13b`.
- **Owner step:** run `db/migrations/039_github_accounts.sql` in Supabase **before** merging.
- **Validation:** `npm test`, DB tests (incl. upgrade of an existing connection), headless Chromium.

## Proposed PR — Connected plugins first (`ui/plugins-connected-first`, on top of #304)

- **Owner request (2026-10-13):** all connected apps are listed at the top of Plugins.
- **Change:** a **Connected** group at the top holds every connected plugin (now GitHub); when disconnected it moves back to its group (Developer). `docs/plugins.md`.
- **Validation:** `npm test`; headless Chromium (connected → top; disconnect → back down).

## Proposed PR — Plugin row with actions and a Settings page (`ui/plugin-details`, on top of #303)

- **Owner request (2026-10-13):** instead of the message and buttons, an expand row with Choose repositories, Disconnect/Reconnect and Settings; Settings like the reference (header card, Permissions, Connected account, Information).
- **Change:** GitHub is one row (icon, name, connected @name) that expands to Choose repositories, Reconnect, Settings, Disconnect. Settings: header card with what it does; Permissions (Open pull requests automatically); Connected account (@name, Reconnect, Disconnect); Information (Category, Developer, Website, Privacy Policy, Report an issue → Help & support).
- **Validation:** `npm test`; headless Chromium (light/dark).

## Proposed PR — More plugins listed (`feature/more-plugins`, on top of #302)

- **Owner request (2026-10-13):** add Outlook, OneDrive, Teams, Excel, PowerPoint, Canva; Gmail, Google Cloud, Google Meet, Google Calendar; Facebook, Instagram, Threads, X, Messenger, WhatsApp.
- **Change:** the Plugins sheet lists them in three groups (Microsoft, Google, Social) as **Coming soon** with plain glyphs; nothing connects yet. `docs/plugins.md` says what each real plugin needs.
- **Validation:** `npm test`; headless Chromium.

## Proposed PR — PR descriptions, automatic pull requests, many-file card (`feature/auto-pr`)

- **Owner request (2026-10-13):** NasrinAI writes the pull request's comments and documentation (summary, steps); an option for automatic pull requests; more than 5 files are not shown in the chat but go to a pull request.
- **Change:** PR description from the reply (Summary, Files, What was done, Steps needed, Check before merging); a check comment on each PR; **Open pull requests automatically** in Plugins → GitHub (`prefs.autoPr`, server-checked); replies with more than 5 files show one card; coding rules ask for code comments and README/docs updates. Terms and Privacy `2026-10-13`.
- **Validation:** `npm test`; headless Chromium.

## Proposed PR — Code chats in the menu, pixel robot, Space tiles (`ui/space-code-polish`)

- **Owner request (2026-10-13):** coding chats and normal chats in the menu; the robot breaks into pixels and comes back while Nasrin thinks, remembers or writes code; no background behind the robot (header and thinking line); every Space app on the same tile, not too dark in dark mode.
- **Change:** menu → Recent has **Chats** and **Code** tabs; a coding chat opened from it reopens in the coding chat and its project (which chats are coding chats is kept on this device). `scripts/pixelbot-logo.py` regenerates the robot without its tile; the busy version scatters every pixel and reassembles (SMIL, CSP-safe, ~11 KB gzipped). Space icons share one tile (#ECEBE7 light, #3A3A3C dark); Connect and Projects lose their built-in black tiles; Movo gets a wallet glyph.
- **Validation:** `npm test`; headless Chromium (light/dark, menu tabs, reopen in coding chat, animation frames).

## Proposed PR — Reliable repository coding (`feature/coding-engine`)

- **Owner request (2026-10-13):** audit the repository read/write capability and turn it into a reliable coding workflow (real files, verified writes, tests, honest status).
- **Audit:** capability table in `docs/github.md` (verified by tests / unavailable / unverified live).- **Change:** exact SEARCH/REPLACE changes to existing files (applied only where the text still matches once, so stale files are never overwritten); unchanged files skipped; saved files read back from the new branch and compared (`verified`); a repeated request returns the open PR; a saved branch without a PR is reported by name; `github_search_code` and `github_pr_status` (PR state, files, CI checks) tools; coding rules: read real code first, send changes not rewrites, report checks only from `github_pr_status`.
- **Owner step (optional):** GitHub App permissions → Checks: Read-only, Commit statuses: Read-only (for CI results).
- **Validation:** `npm test`; headless Chromium.

## Proposed PR — Plugins always visible, GitHub settings check (`fix/github-status`)

- **Owner report (2026-10-13):** Plugins is not showing.
- **Cause:** Plugins was hidden until GitHub is on (all GitHub settings valid and `CONNECTOR_SECRET_KEY` set, then a redeploy).
- **Change:** Plugins is always in the menu; the GitHub card says when GitHub is not switched on yet. `/v1/status` shows `github.available` or `github.off` (the missing setting's name, never a value). The slug may be pasted as the whole public link or with capitals; quotes around values are dropped.
- **Validation:** `npm test`; headless Chromium.

## Proposed PR — Plugins in the menu (`feature/github-menu`)

- **Owner request (2026-10-13):** put the GitHub plug-in in the menu instead of the project picker, named "Plugins".
- **Change:** a **Plugins** item in the menu (under Code) and in the desktop side bar opens the Plugins sheet with GitHub as its first plugin (Connect / Disconnect, Choose repositories, the connected @name). Shown only when GitHub is set up; guests are asked to sign in. Removed from the project picker. `docs/github.md`.
- **Validation:** `npm test`; headless Chromium (390 px light, 1280 px dark).

## Proposed PR — GitHub in the coding chat (`feature/github`)

- **Owner request (2026-10-12):** full GitHub repository management for coding: read code, pull updates, push changes or pull requests. Owner choices: built-in `fetch` (not Octokit, ADR-002), a GitHub App with user sign-in (OAuth), read + pull requests only after Confirm.
- **Change:** `src/github/` — REST client (read repo, folders, files in parts, commits; pull request = new `nasrin/…` branch + one commit + PR, never touching existing branches), GitHub sign-in (signed state + one-time cookie, tokens sealed with `CONNECTOR_SECRET_KEY`, refreshed before expiry, revoked on disconnect), routes `/v1/github/*`, four read-only model tools. Coding chat: Connect GitHub in the project picker; "Open pull request" under replies with files → Confirm sheet. Migration `038_github_connections.sql` (server-only table) + DB test. Privacy `2026-10-12h`, Terms `2026-10-12b`. `docs/github.md`.
- **Owner steps:** create the GitHub App, set three Vercel env vars, run migration 038 (staging first) — see `docs/github.md`.
- **Validation:** `npm test`, DB tests, secret scan, headless Chromium.

## Proposed PR — Busy pixel robot on the coding thinking line (`ui/code-thinking`)

- **Owner request (2026-10-12):** in the coding chat the thinking avatar uses the pixel robot, with a more aggressive animation while thinking, remembering, etc.
- **Change:** `code-bot-{light,dark}-busy.svg` (same robot, about 4× faster sweep, blinks and twinkle) made by `scripts/pixelbot-logo.py`; the coding chat's thinking line shows it instead of the Nasrin ball; still version when motion is reduced. Normal chats keep the ball.
- **Follow-up (owner):** no question cards ("Your answer" boxes) in the coding chat: no `[[ask]]` rule there, one plain-sentence question at most, and a stray block becomes plain text.
- **Validation:** `npm test`; headless Chromium (light and dark).

## Proposed PR — Google sign-in completes (`fix/google-signin-stale-cookie`)

- **Owner report (2026-10-12):** Google sign-in fails after choosing the account.
- **Found (Supabase auth logs):** Google accepts the person (13:35 and 17:20 UTC) but our server never exchanges the code; the page keeps the previous session (an old refresh token, "already used"). Supabase falls back to the Site URL (`/?code=…`) when `/v1/auth/google/callback` is not in its Redirect URLs list, and the home page ignored the code.
- **Change:** the page forwards `?code=` to the callback on the same site (the PKCE cookie still guards it); the "repeated answer" shortcut now applies only when no code arrived, so a code without its PKCE cookie is a failure, never a silent "ok" with an old session. `docs/sign-in.md`.
- **Owner step:** Supabase → Authentication → URL Configuration → Redirect URLs: add `https://nasrinai.com/v1/auth/google/callback` and `https://www.nasrinai.com/v1/auth/google/callback`.
- **Validation:** `npm test`; headless Chromium (`/?code=…` → callback).

## Proposed PR — Pixel-robot logo for the Code chat (`ui/code-logo`)

- **Owner request (2026-10-12):** the supplied pixel robot is the new Code chat logo.
- **Change:** four SVGs in `public/space-logos/` (light/dark, animated/still), converted by `scripts/pixelbot-logo.py` so they need no inline styles (strict CSP); shown in the coding top bar (instead of the Nasrin ball), on Space → Coding and in the project picker; CSS picks theme and still versions. Metadata from the source files removed.
- **Follow-up (owner):** the home screen (ball, greeting, starter buttons) is hidden in the coding chat.
- **Validation:** `npm test`; headless Chromium with the CSP Vercel sends (logo coloured and animated, light and dark).

## Proposed PR — Phones always get the newest app files (`fix/fresh-app-files`)

- **Owner report (2026-10-12):** after #283/#288 were live, the project list had no expand arrow and Code in the menu did nothing.
- **Found:** the latest `main` works in a browser (arrow → Open, Chat, Code; Code → project picker). The phone showed the new menu (from a fresh page) with an older `app.js`: script and styles could be kept for an hour (`max-age=3600` in `src/http/static.js`) while the page was always fresh, so new buttons had no code behind them.
- **Change:** the page, `app.js`, `app.css`, other scripts and the manifest are revalidated on every load (`Cache-Control: no-cache` with an ETag, so unchanged files answer 304); the same rule is set for Vercel's CDN in `vercel.json`. Pictures are still kept for an hour.
- **Validation:** `npm test` (headers, 304, Vercel rule).

## Proposed PR — Lighter type everywhere (`ui/lighter-type`, on top of #290)

- **Owner request (2026-10-12):** lessen the bold fonts across the app.
- **Change:** every heavy weight goes down: 700–900 → 600, 550–650 → 500 (so fonts without in-between weights never fall back to bold); `b`, `strong`, `th` and headings default to 600 instead of the browser's 700. App, shared-chat page, voice glass, FAQ and professional registry pages. PDF/Word downloads keep their bold.
- **Validation:** `npm test`; headless Chromium screenshots; no horizontal scroll at 320–1280 px.

## Proposed PR — Premium coding replies (`feature/coding-replies`, on top of #288)

- **Owner request (2026-10-12):** smaller, different fonts in coding; premium replies with icons that match the meaning (green outline check for success, shield for secured, ✕ for failed); a super simple summary of the work.
- **Change:** `[[checks title="…"]]` status lists (status | item | badge) with outline icons and coloured badges; status emoji at the start of a line become the same icons; coding mode uses a compact type scale; the coding rule asks for a one-line result first and a simple status summary last (never claiming tests passed without proof). Copy, read-aloud and spoken replies turn rows into plain words; while streaming the block tags are hidden.
- **Follow-up (owner):** the project button is now only a folder icon; the project's name sits under "Nasrin" at the top center.
- **Files:** `public/format.js`, `public/files.js`, `public/app.css`, `src/coding.js`, `src/ai/speech-text.js`, tests, `docs/coding-chat.md`.
- **Validation:** `npm test`; headless Chromium screenshots (dark and light, coding and normal chat).

## Proposed PR — Coding chat (`feature/coding-window`)

- **Owner request (2026-10-12):** a dedicated coding chat. Code under Library in the menu; a window to choose or create a project first; a top bar with the project and leave (right) and the menu (left); Professional AI becomes coding experts (automatic).
- **Change:** `Code` in the phone menu and desktop rail (also Start coding, Space → Coding, a project's Code); project picker sheet with create; coding mode in the header; pill "Code experts" sending the Technology group; `coding: true` adds `CODING_RULE` + new `CODING_CHAT_RULE`, keeps code files as their real type and skips the answer cache. `docs/coding-chat.md`, `CLAUDE.md` map.
- **Data:** none new (coding chats are project chats); no legal change.
- **Validation:** `npm test` (coding rules, files kept, flag check); headless Chromium at 390/1280 px (pick/create project, coding bar, Code experts, request carries `coding` + project + group, survives reload, switch, leave); no horizontal scroll at 320–1280 px.

## Proposed PR — One Library icon (`ui/library-icon`)

- **Owner request (2026-10-12):** use the Library app icon (bars with a dot and a base line) for Library everywhere, theme-adaptive, no background.
- **Change:** one inline glyph (`svg.lib-glyph`, `currentColor`, two bars at half strength) in the menu, the tab bar and the NasrinAI Space tile; no badge background, follows light/dark and palettes.
- **Validation:** `npm test`; headless Chromium screenshots in light and dark (menu and Space).

## Proposed PR — Projects in NasrinAI Space (`ux/space-projects`)

- **Owner report (2026-10-12):** the project expand features (#283) seem missing.
- **Found:** #283 is live and works (checked in a browser: arrow → Open, Chat, Code), but NasrinAI Space had no Projects tile, so projects were only under Menu → Projects. Also the "Go to your space" starter did nothing visible: it switched pages inside the closed Settings sheet.
- **Change:** a Projects tile in NasrinAI Space (hidden when Projects are off) opens Your projects; the starter opens Settings first, then Space. New icon `public/space-logos/icon-projects.svg` in the Library icon's style. `docs/projects.md`.
- **Validation:** `npm test`; headless Chromium at 390 px and 1280 px (starter → Space → Projects tile → Your projects).

## Proposed PR — Replies keep going when you open another chat (`fix/background-chat-switch`)

- **Owner report (2026-10-12):** an ongoing reply should not be interrupted when another chat is started.
- **Found:** New chat already let the reply finish (#281, checked in a browser), but opening another chat from Your chats or the menu was ignored or stopped the reply, and a project's Chat/Code buttons did nothing while a reply was running.
- **Change:** one `detachTurn()` used by New chat, opening a chat and project Chat/Code; the earlier reply finishes and is saved in its own chat, with the same notice. `docs/chat.md`.
- **Validation:** `npm test`; headless Chromium at 390 px and 1280 px: open another chat while a slow reply runs → both chats saved with their replies, composer free.

## Proposed PR — Google sign-in waits for the security check (`fix/google-signin-check`)

- **Owner report (2026-10-12):** Google sign-in does not work and keeps asking to complete the security check.
- **Cause:** the Cloudflare check runs invisibly and takes a few seconds; tapping the button before it finished failed at once with "Complete the security check first". After coming back from Google with Back, the button stayed disabled.
- **Change:** sign-in (Google and email code) waits up to 20 s for the check, shows "Checking your connection is secure…", and shows a clear message if Cloudflare reports an error; Back from Google re-enables the button with a fresh check. `docs/sign-in.md`.
- **Follow-up (owner: "the sign in for google did not go through"):** Supabase auth logs show the Google sign-up succeeded at 15:57:13 UTC, then the same answer arrived again at 15:57:14 ("State has already been used"), and the page showed the failure. The callback now keeps an existing sign-in when the answer repeats, and the page shows "did not finish" only when really signed out.
- **Validation:** `npm test`; headless Chromium with a stubbed Turnstile (slow success → request sent with the token; error → clear message).

## Proposed PR — Documents download as PDF (`fix/doc-file-types`)

- **Owner request (2026-10-12):** a meal plan and shopping list came as an `.html` download; documents should be PDF (or Word, etc.), `.html` only for coding.
- **Change:** the prompt makes documents `.pdf` by default (`.docx` to edit) and keeps `.html`/`.css`/`.js` for coding or an asked-for web page; `src/ai/file-types.js` converts a plain document still handed over as `.html` into a `.pdf` (headings, bullets, bold kept) unless the person's recent messages ask for web or code work. `docs/chat.md`.
- **Validation:** `npm test` (conversion, coding keeps `.html`, prompt, saved chat reply).

## New chat without interrupting an ongoing reply

- Starting a new chat detaches the active reply from the current composer without aborting its request.
- The previous reply continues against its original conversation and project context, and is persisted on the server; it never renders into the new chat.
- The new chat immediately becomes usable for another request. Completion of an older request cannot overwrite the new conversation ID or clear the new turn's busy state.
- Existing request cancellation remains available for the active visible turn. No database, quota, or authorization changes.

## Exact project card layout from reference

- Render Open, Chat, and Code as three equal-width vertical cards in a single row when a project is expanded.
- Each card uses a centered monochrome outline icon, bold title, and muted two-line description; thin gray border and rounded corners on a matte charcoal/theme-adaptive surface.
- Project heading uses a folder-with-bars outline icon and a chevron that flips upward when expanded.
- Add a narrow-screen layout adjustment and retain keyboard focus and reduced-motion support.

## Reference-matched project action styling

- Match the supplied illustration with a matte theme-adaptive panel, rounded outline, generous row spacing, monochrome line icons, and subtle separators.
- Add a folder icon to project rows and use matching folder, chat-bubble, and code icons for Open, Chat, and Code actions.
- Preserve light/dark theme tokens and reduced-motion behavior; no new accent colors except existing theme semantics.

## Expandable project actions

- Each project row has an accessible expand/collapse control revealing Open, Chat, and Code actions.
- Open shows the existing project details view. Chat starts a new conversation scoped to the selected project. Code starts a project-scoped chat and pre-fills an editable coding prompt; it does not auto-submit.
- Keep the existing project detail view and its New chat action working through the same project-chat helper.
- Respect reduced-motion preferences for the expansion animation. No API, database, RLS, authorization, quota, or environment changes.

## CI follow-up — gallery focus selector

- CI exposed a theme audit failure because `.image-gallery-more:focus-visible` referenced `var(--accent)` outside a theme-scoped selector.
- Use `currentColor` for the keyboard focus outline instead. This preserves a visible focus indicator without adding an unscoped theme accent reference.

## Smooth generated-image entrance animation

- Replace the hard pulsing image placeholder with a restrained, low-contrast shimmer while the saved image is fetched.
- Reveal the actual image only after its `load` event, using a 560 ms opacity fade with a subtle upward settle and blur-to-sharp transition.
- Register the load handler before assigning `src`, avoiding a race with fast/cached loads.
- Honor `prefers-reduced-motion`; preserve the existing owner-checked image fetch, download, regenerate controls, and gallery behavior.

## PR #278 follow-up — Generated picture gallery

- Preserve the current full-size image presentation for 1–10 generated pictures.
- For more than 10, render a responsive 3-column × 3-row gallery: eight square thumbnails and a **Show more** tile in the ninth slot. Each press appends the next eight pictures and keeps the next Show more tile until all results are visible.
- Keep each picture's existing owner-checked `/v1/images/:id` fetch and download action.
- Raise the recall response cap from 12 to 100 retained generated pictures so Show more can page through a larger history.
- No schema, RLS, credentials, token limits, or retention settings changed.

## Proposed PR — Fix natural-language recall of generated Library pictures

- **Owner report (2026-10-12):** “show me the pictures generated in the library” received generic navigation instructions instead of the saved pictures.
- **Cause:** the recall detector required “my/previous/past/generated” before “pictures/images”, or “pictures I generated”; it did not match the ordinary phrase “pictures generated in the Library”.
- **Change:** use a dedicated, tested intent detector that accepts natural word order and Library/history/saved wording. The existing signed-in check, account-scoped storage listing, retention rules, and owner-checked image endpoint remain unchanged.
- **Validation:** regression tests cover the reported wording, related phrasings, and unrelated image requests. Run full CI and verify the deployed Library on iPhone Safari before treating production as fixed.

## Proposed PR — Simple internet-data check (`ops/internet-data-check`)

- **Owner request (2026-10-12):** a file to run in Supabase to see what NasrinAI stored from the internet.
- **Change:** `db/ops/check_internet_data.sql` (read-only): one table with a summary row (answers kept, last 24 h, web searches today, facts waiting for review) and the 20 newest internet answers; optional parts for web-search health, research facts and one full answer.
- **Validation:** main query run read-only against production (returns the summary plus saved answers).

## Proposed PR — Web search runs again (`fix/web-search-on`)

- **Owner report (2026-10-12):** "what is the latest news" got "I can't check live news"; "can you browse the internet?" got "I do not have the ability".
- **Cause:** the web search model (`gpt-6-luna`) lost its price when `config/model-prices.json` was updated; in production an unpriced model makes the spend check skip every search silently. `usage_events` shows the last web search on 2026-10-11 03:38 UTC.
- **Change:** default `WEB_SEARCH_MODEL` is `gpt-5.4-mini` (priced); an unpriced setting falls back with a start-up warning. With search on, the prompt says NasrinAI can search the internet and never claims it cannot browse; "can you browse the internet?" is answered without spending a search. More news wording triggers search ("headlines", "search the internet…").
- **Follow-up (owner, 2026-10-12):** "NasrinAI must not show its flaws; if internal knowledge is unavailable it scans the internet." A draft that admits it lacks current facts now triggers the web search and is replaced; "new update about…", "any updates on…", "recent", "ongoing" also search; a search without sources falls back to the regular answer instead of an apology; news questions are answered directly, no clarifying card first.
- **Files:** `src/config.js`, `src/web/search.js`, `src/ai/prompt.js`, `src/chat.js`, `test/web-search-model.test.js`, `test/web.test.js`, `docs/web.md`, `.env.example`.
- **Validation:** `npm test`.

## Proposed PR — Toolbar loads together (`ux/load-together`)

- **Owner request (2026-10-12):** all buttons responsive and loading together; more user-friendly.
- **Audit:** headless Chromium clicked every control (phone 390 px: main, menu drawer, Settings; desktop 1280 px; guest and signed in): no broken buttons. Startup timing with slowed API calls found three late changes: the Professional AI button said "Automatic", then switched to "Universal AI" about 3.5 s later; "Sign in" appeared after the status check; "Your chats" became "Your chats and Library" after load.
- **Change (`public/app.js`, `public/index.html`):** the public profession list is requested at once (no longer behind status and sign-in) and kept on the device, so the button shows the right choice at first paint; the placeholder follows the saved choice (off = "Universal AI"); "Sign in" shows immediately when this device has no sign-in; the Library label remembers the last server answer. No personal data is stored (public list and an on/off flag).
- **Validation:** `npm test`; headless Chromium: all toolbar and header buttons appear in the same frame (~240 ms) with their final labels; click crawl unchanged.

## Proposed PR — Research findings kept as web answers too (`fix/web-answers-all-tiers`)

- **Owner request (2026-10-12):** every reply from internet sources is kept permanently, on every tier. Chat (web search, shared links) already saved on all tiers through `finish()`; the research agent's findings did not reach `web_answers`. Now they do (facts as the answer, their pages as sources; question only for signed-in people).
- **Validation:** `npm test`.

## Proposed PR — Science and Media professions (`feature/professions-science-media`)

- **Owner request (2026-10-12):** new Professional AI models for Science (researcher, biologist, chemist…) and Multimedia (broadcaster, news anchor, reporter…).
- **Change:** two groups and ten professions in `src/ai/professions.js`, with two safety rules (`science`, `journalism`); everyday words that would mis-route Automatic mode left out. The page reads the catalog, so no UI change. `docs/professional.md`.
- **Validation:** `npm test` (routing examples and safety text in the prompt).

## Proposed PR — Thinking line sets expectations (`ui/thinking-status`)

- **Owner request (2026-10-12):** the "Thinking" line should say what is happening (browsing the internet, remembering, cooking, making your…, almost done).
- **Change:** the chat stream sends a fixed status word (`files`, `links`, `library`, `memory`, `web`; never free text) as Nasrin starts each step; the page shows "Reading your file", "Reading the link", "Checking your Library", "Remembering", "Browsing the internet". Before that it guesses from the message (e.g. "Cooking up an answer", "Writing code", "Making your plan"), then shows "Putting it together" after 7 s and "Almost done" after 16 s. Gentle fade; reduce-motion respected.
- **Files:** `src/chat.js`, `src/routes.js`, `public/app.js`, `public/app.css`, `test/chat-stream.test.js`.
- **Validation:** `npm test`; headless Chromium (news → "Browsing the internet", recipe → "Cooking up an answer").

## Proposed PR — Library only when asked (`fix/library-tag`)

- **Owner report (2026-10-12):** a greeting got "From your Library: Hello again! How can I help you today?" (a saved reply matched the words).
- **Change:** `src/library.js` uses the Library (and the reply names it) only when the person asks about their library, files, documents, notes, saved items, pictures, videos or uploads, or the chat is in a project. Privacy notice `2026-10-12g`; `docs/library.md`.
- **Validation:** `npm test` (greeting and general question no longer use the Library; explicit and project cases still do).

## Proposed PR — Simple setup check (`ops/setup-check`)

- **Owner request (2026-10-12):** one simple, read-only SQL file to check the Supabase setup.
- **Change:** `db/ops/check_setup.sql`: a ✅/❌ list (answer cache, upload bucket private and any type, research tables and clean-up, web answers) with the file to run for each ❌; optional row counts.
- **Validation:** run against a Postgres 16 with all migrations and a `storage.buckets` stand-in: all ✅.

## Proposed PR — Privacy and Terms update, with #265, #266 and #267 combined (`legal/oct12-update`)

- **Owner request (2026-10-12):** update the Privacy Notice and Terms of Use. This branch merges #265 (research), #266 (semantic cache) and #267 (web answers) so the legal pages are updated once, consistently.
- **Privacy `2026-10-12f`:** answer cache (30 days, per person), research (private scans; shared reviewed facts without who asked), web answers kept permanently without identity, direct uploads; summary bullet added.
- **Terms `2026-10-12`** (signed-in people accept again): research reads public pages only and honours robots.txt; answers built from the internet are kept permanently without identity and may answer others; answer cache.
- **Validation:** `npm test`, `npm run check:secrets`.

## Proposed PR — Semantic cache fills again (`fix/semantic-cache`)

- **Owner report (2026-10-12):** `public.semantic_cache` has 0 rows.
- **Cause:** embeddings came from an on-device model (`@huggingface/transformers`) that cannot load on Vercel; every lookup failed before reaching Supabase (Supabase API logs: no `match_semantic_cache` calls in 24 h), so nothing was ever stored.
- **Change:** embeddings from OpenAI `text-embedding-3-small` with 384 dimensions (fits the existing column) through plain fetch, contact details removed first; the package and `src/embedder.js` are removed; the warning now says why a lookup failed. Needs `OPENAI_API_KEY` (already set for chat).
- **Data:** privacy notice `2026-10-12d` now describes the answer cache (30 days, per person) and the embedding call.
- **Validation:** `npm test`, `npm run check:secrets`.

## Proposed PR — Research agent (`feature/research-agent`)

- **Owner request (2026-10-12):** an agent that reads web pages for a question and stores the facts in Supabase; owner approved the safe version (no package, robots.txt honoured, nothing bypassed; scans private per person; shared facts hold fact + source only, pending review).
- **Change:** `POST/GET /v1/research`, `src/research.js`, store methods, limiter, hourly purge, export/delete, `/v1/status` `research`. Off until `RESEARCH_ENABLED=true`.
- **Data:** privacy notice `2026-10-12c` (scan keep-times; shared facts without question or identity).
- **Owner steps:** run migration 036 (staging first), set `RESEARCH_ENABLED=true`, redeploy; review `research_facts`.

## Proposed PR — Web-sourced answers kept permanently (`feature/guest-no-store-web-answers`)

- **Owner decision (2026-10-12, revised):** guests' input stays 24 hours as before; NasrinAI replies built from internet facts (web search or a shared link's page) are kept permanently with their sources. Question kept only for signed-in people; never who asked.
- **Change:** `src/web-answers.js` + `web_answers` (migration 037); saved from `finish()` in `src/chat.js`. Privacy notice `2026-10-12e`. `docs/web-answers.md`.
- **Owner steps:** run migration 037 (staging first).
- **Validation:** `npm test`, DB tests (Postgres 16), `npm run check:secrets`.

## Proposed PR — Enable semantic cache for NasrinAI page responses

- **Incident (2026-10-12):** production `semantic_cache` remained empty after chats. Code audit found the page sends `blocks: true`, while the smart-routing cache guard excluded every block-rich non-coding response; therefore the semantic lookup and store were never reached for ordinary page chats.
- **Change:** allow block-rich requests through the existing cache policy when all other safeguards pass. Include `blocks` versus `plain` in the cache variant for non-coding requests, keeping exact and semantic entries isolated by response format. Coding variants retain actor, tier and markup isolation.
- **Safety:** no changes to token limits, database schema, RLS, cache threshold, or unrelated routing. Existing policy still excludes sensitive requests, attachments, extra context, tools, voice, code files, regenerations and detected secrets.
- **Regression coverage:** run awaited-write and non-fatal-insert-failure tests with `blocks: true`, matching the NasrinAI page request shape.
- **Validation:** CI must pass `npm test` and `npm run check:secrets`; verify production row counts only after merge and deployment.
## Proposed PR — Wire the HNSW semantic cache into chat

- **Owner request (2026-10-12):** connect the existing Supabase HNSW semantic cache to the active chat flow without changing unrelated behavior.
- **Change:** initialize the existing semantic-cache implementation in `src/main.js` with the server-only Supabase secret and local `Xenova/all-MiniLM-L6-v2` embedder; pass it to `src/chat.js` as a second-level cache after the existing exact-match policy cache.
- **Safety:** semantic lookup runs only when the existing policy cache key allows the request. Scope is hashed and bound to tenant, actor, plan tier, task, level and output variant. Cache failures fall through to the normal model path; cached responses are touched and logged as zero-cost cache hits. No token limits, SQL, RLS, or unrelated app behavior are changed.
- **Validation:** focused semantic-cache unit tests and source-wiring regression tests, then full `npm test` and `npm run check:secrets` in CI. This change does not populate production rows until eligible chat requests occur after deployment.

## Proposed PR — Voice screen tier as an icon (`ui/tier-icon`)

- **Owner request (2026-10-12):** the voice screen's tier pill ("Pro ⌄") becomes an icon, the same signal bars as the chat's model button (one bar per level); the name stays for screen readers. Then (owner: "make the buttons same all together") all four voice controls share one size and glass look; the mic is no longer larger and black, and turns filled only while muted.
- **Files:** `public/index.html`, `public/app.js`, `public/voice-liquid-glass.css`, `test/voice-screen.test.js`.
- **Validation:** `npm test`; headless Chromium at 390 px.

## Proposed PR — Direct uploads through Supabase Storage (`feature/direct-uploads`)

- **Owner request (2026-10-12):** client-direct uploads so files are not held to Vercel's 4.5 MB request limit. Chosen: Supabase Storage signed upload links (no new package, private bucket), 20 MB per message.
- **Change:** `POST /v1/uploads` gives a one-time upload link; the page uploads files (photos stay inline) straight to the private bucket `chat-uploads`; the chat names them by id; the server reads each once, deletes it and checks it like any file. The hourly clean-up removes unused uploads. `/v1/status` → `uploads`. CSP `connect-src` adds `https://*.supabase.co`. Off until `UPLOADS_DIRECT=true`.
- **Data:** files may sit in Supabase Storage until used (at most about 2 hours if never sent). Privacy notice updated, version `2026-10-12b`.
- **Files:** `src/uploads.js`, `src/config.js`, `src/limits.js`, `src/chat.js`, `src/routes.js`, `src/main.js`, `src/http/headers.js`, `vercel.json`, `public/app.js`, `db/migrations/031_chat_uploads_bucket.sql` + DB test, `test/uploads.test.js`, `docs/uploads.md`, `.env.example`, `public/legal/privacy.md`, `CLAUDE.md`.
- **Owner steps:** run migration 031 (staging first), set `UPLOADS_DIRECT=true`, redeploy.
- **Validation:** `npm test`, DB tests on Postgres 16, `npm run check:secrets`; headless Chromium: a 5 MB file is signed, PUT and named in the chat request.

## Proposed PR — A bad attachment limit no longer takes the site down (`fix/attachments-limit-soft`)

- **Incident (2026-10-12):** every `/v1/*` call returned 503 `not_configured`; `/v1/status` named `ATTACHMENTS_MAX_MB` (allowed 1–3; Vercel's 4.5 MB body limit) as the setting at fault.
- **Change:** `ATTACHMENTS_MAX_MB` and `ATTACHMENTS_MAX_COUNT` out of range now fall back to their defaults (3 MB, 4 files) with a start-up warning, like other optional settings. The bad value is never echoed.
- **Owner step:** in Vercel, set `ATTACHMENTS_MAX_MB` to 3 (or delete it), then redeploy.
- **Files:** `src/config.js`, `test/config-soft-limits.test.js`.
- **Validation:** `npm test`, `npm run check:secrets`.

## Proposed PR — Sign in always available when signed out (`fix/signin-always-visible`)

- **Owner report (2026-10-12):** the Sign in button was missing. The header button hid whenever `/v1/status` had not said which sign-in methods exist, so a slow or failing status check (the 503 outage) left guests with no way to sign in, and a signed-in person's session was not restored (no Log out).
- **Change:** Sign in (header and Settings) hides only when the server has said sign-in is off; until then it shows, and the sheet explains if sign-in is unavailable. The session is restored unless sign-in is explicitly off, so Log out stays in Settings whenever signed in.
- **Files:** `public/app.js`, `test/ios-header-icons.test.js`.
- **Validation:** `npm test`, `npm run check:secrets`; headless Chromium at 390/1280 with `/v1/status` normal and returning 503.

## Proposed PR — Themes: Orange, Charcoal, Galaxy (`feature/themes`)

- **Owner request (2026-10-12):** besides Appearance, add themes: orange, charcoal, galaxy.
- **Change:** Settings gets a Theme picker (Mono, Orange, Charcoal, Galaxy) under Appearance. Each theme has Light and Dark colours and an accent for the main actions. Mono (the default) is unchanged: every accent rule is scoped to `:root[data-palette]`. Files: `public/index.html`, `public/theme.js`, `public/app.js`, `public/app.css`, `docs/themes.md`.
- **Data:** the theme is kept on the device like the appearance; nothing is sent. `public/legal/privacy.md` lists it among device choices; privacy version 2026-10-12a (`LEGAL_PRIVACY_VERSION` default). The file said 2026-10-08a while the app reported 2026-10-07a; both now say 2026-10-12a. No Terms change, so no one has to accept again.
- **Validation:** `test/themes.test.js` (fails on `main`, passes here); updated legal/status tests for the new privacy version; local `npm test` and `npm run check:secrets`; headless Chromium, every theme in Light and Dark.

## Proposed PR — Menu drawer on phones and tablets; bottom tab bar as an option (`feature/mobile-nav`)

- **Owner request (2026-10-12):** top bar with a menu button that shows the content; the bottom bar becomes an option.
- **Change:** `public/index.html`, `public/app.js`, `public/app.css`, `public/theme.js`; docs `docs/mobile-nav.md`. The bar is the reverted #232 code, now behind Settings > General > Layout (off by default).
- **Data:** a device-only layout choice (`nasrin.tabbar`), like appearance; nothing sent.
- **Validation:** `test/mobile-nav.test.js`; `npm test`, `npm run check:secrets`; headless Chromium at 320/390/768/1280.

## Draft PR #246 — Expose safe startup stage in 503 responses (`fix/startup-503-stage-response`)

- **Problem:** production `/v1/status` returns HTTP 503 quickly and Vercel function logs are unavailable, so the operator cannot tell whether startup fails while loading configuration or constructing the app.
- **Change:** add only a fixed `stage` label (`configuration` or `application`) to the existing 503 JSON response. Keep the incident ID and header. Never return exception text, stack traces, environment values, credentials, or provider payloads.
- **Regression coverage:** `test/startup-diagnostics.test.js` asserts both stage labels and verifies internal exception details remain absent from client responses.
- **Scope:** diagnostic-only; no auth logic, limits, environment values, security checks, or deployment settings change. This narrows the failure location but does not itself repair the underlying exception.
- **Validation:** CI is required before merge. After a separately authorized deployment, inspect `/v1/status` response `error.stage` to direct the next code investigation.

## Proposed PR — Remove the Sign in button above the message box (`fix/remove-guest-signin`)

- **Owner request (2026-10-12):** no Sign in button above the message box (#233 was merged before it could be closed). Sign in stays in the header on every screen; below 400 px the wordmark gives way so it fits. The iOS header icons from #233 stay.
- **Files:** `public/index.html`, `public/app.js`, `public/app.css`, tests, `docs/redesign.md`.
- **Validation:** `test/ios-header-icons.test.js`, `test/ios-header-fit.test.js`; `npm test`; headless Chromium at 320/390/1280.

## Proposed PR — Name the setting at fault in startup 503 replies (`fix/startup-config-hint`)

- **Problem:** since 2026-10-12 ~12:15 (Manila) every `/v1/*` call on production and previews returns 503 "not set up correctly". The server is up but `loadConfig` rejects a Vercel setting; Vercel logs are not available to the owner, so the bad setting cannot be identified.
- **Change:** the 503 JSON now carries `stage` (`configuration` or `application`) and, for configuration failures only, `settings`: the setting names in the error (capitals-and-underscores words such as `CRON_SECRET`). Never the message text, values or stacks. Supersedes draft #246.
- **Use:** open `https://nasrinai.com/v1/status` and read `error.settings`.
- **Validation:** `test/startup-diagnostics.test.js` (names returned; key-like values and message text not); `npm test`, `npm run check:secrets`.

## Proposed PR — Voice typing button: clear Stop while listening (`fix/dictation-button`)

- **Owner request (2026-10-12):** fix the speech-to-text button and make it responsive.
- **Bug:** while dictating, every recognised word switched the button to the Send arrow named "Send message", but a tap only stopped listening and sent nothing; after stopping, the name stayed "Dictate message" next to the arrow.
- **Change:** `public/app.js` names and draws the button in one place (`refreshSendButton`): Stop ("Stop listening") while listening, then Send or the mic. `public/app.css` shows the Stop square while listening. Docs: `docs/chat.md` ("Voice typing").
- **Validation:** `test/dictation-button.test.js` (fails on `main`, passes here); local `npm test` and `npm run check:secrets`; headless Chromium with a fake recogniser: mic → Stop (also after words arrive) → Send → sent, mic again. No server, data or legal change.

## Proposed PR — Minimal voice screen: liquid orb, conversation on top (`ui/voice-screen`)

- **Owner request (2026-10-12):** remove the speed button; a glowing liquid SVG orb in the lower centre that ripples out sound waves; Plus and tier on the left, mute and Exit on the right; the conversation at the top, fading out; minimalist.
- **Files:** `public/index.html` (voice screen markup, class `voice-screen`), `public/voice-liquid-glass.css` (rewritten; all voice-screen styles), `public/app.css` (old voice-screen rules removed), `public/voice-wave.js` (`createOrb`; shared microphone `meter()`; the dictation wave is unchanged), `public/app.js` (speed control and second close button removed; the orb stops talking; realtime transcript fix), `docs/voice-screen.md`.
- **Bugs fixed:** realtime replies split into one line per word (`.voice-line` selector matched nothing); Settings > Voice showed one voice only (the screen's `.voice` CSS also hit the rows); "Realtime voice is on" showed even in compatibility mode.
- **Data:** none collected or kept differently; the per-device speech speed key is cleared (the server's rate is used).
- **Validation:** `test/voice-screen.test.js` (fails on `main`, passes here); local `npm test` and `npm run check:secrets`; headless Chromium at 320/390/1280, light and dark, with a fake microphone: open, tier and Plus menus, outside tap, mute, Exit.

## Proposed PR — Composer controls appear at once (`fix/composer-instant-controls`)

- **Owner request (2026-10-12):** the composer buttons must show with the composer, with no loading or delay and no wait for the models.
- **Before:** the buttons already showed at once on `main` (#235, #239), but the tier bars filled in and the "Automatic" face icon popped in only after `/v1/models` and `/v1/professionals` answered.
- **Change:** `public/index.html` carries the face icon and a filled first bar; `public/app.js` shows the saved tier's bars before any request. The server data still updates them when it arrives.
- **Validation:** `test/composer-instant-controls.test.js`; local `npm test` and `npm run check:secrets`; headless Chromium with the model, professional and status requests held for 4 s: the face and the saved tier (1 bar by default, 3 for a saved Max) show at 0.8 s. No server, data or legal change.

## Proposed PR — Fix the broken downloads script (`fix/files-js-syntax`)

- **Problem:** on `main`, `public/files.js` did not parse ("Unexpected token ';'"): the last entry of the Excel workbook file list (`xl/styles.xml`) was missing its closing `]` since the multi-sheet Excel builder was reapplied. The browser therefore skipped the whole file, so the downloads it builds (Excel, Word, PDF and other files) could not run. #244 fixed the over-escaped regexes in the same function, but this bracket was still missing.
- **Change:** adds the missing `]` (one character). No behaviour change beyond the file loading again.
- **Regression test:** `test/public-scripts-parse.test.js` compiles every `public/**/*.js` browser script; it fails on `main` (files.js) and passes with the fix. The existing #242 tests only checked single regex lines, which is why CI stayed green.
- **Validation:** local `npm test` and `npm run check:secrets`; headless Chromium loads the app with no page errors. No server, data or legal change.

## Proposed PR — Diagnose server startup 503s (`fix/startup-503-diagnostics`)

- **Problem:** production API routes return HTTP 503 when configuration loading or application initialization fails, but the client-facing message is generic and Vercel logs may be unavailable to the operator.
- **Change:** assign a unique startup incident ID, include the ID in a safe JSON error and `X-NasrinAI-Incident-ID` response header, and log the ID with the startup stage. Internal exception details remain server-side; no secrets, stack traces, environment values, or configuration details are returned to clients.
- **Regression coverage:** tests verify both configuration and application startup failures, including that internal exception text is not exposed in the response.
- **Scope:** diagnostic-only; does not change authentication behavior, rate limits, environment values, security checks, or deployment configuration.
- **Validation:** tests must run in CI before merge. This change identifies the startup failure but does not itself claim to repair the underlying initialization exception.

## Fix PR #242 — Excel workbook export regexes (`fix/pr242-xlsx-regex`)

- **Root cause:** the multi-sheet marker and numeric-cell regexes in `public/files.js` were over-escaped, so `[[sheet name="..."]]` blocks were not recognized and numeric values were emitted as text. Worksheet-name sanitization also needed to safely escape the slash delimiter.
- **Fix:** restore the intended JavaScript regular expressions; preserve formula allow-listing and existing workbook limits.
- **Regression coverage:** added tests that exercise the same marker and numeric regexes used by the production builder against valid sheet blocks, numeric values, leading-zero identifiers, and non-matching input.
- **Validation:** automated test execution and real Excel/LibreOffice open checks must pass before merge. This patch does not change authentication, rate limits, or deployment settings.

## Proposed PR — Multi-sheet Excel workbook export (fix/excel-workbook-pr-conflict)

- **Intent:** create a real downloadable `.xlsx` workbook with multiple named tabs.
- **Change (`public/files.js`):** parse up to 8 named worksheet blocks; emit separate worksheet XML; preserve safe formula allow-listing; add frozen header rows, column widths, and autofilters.
- **Prompt and docs:** document the multi-sheet syntax and prohibit claims that native pivot/chart objects exist unless they were actually created.
- **Known gaps:** this does not provide direct 20 MB uploads, in-place editing of uploaded workbooks, or native Excel pivot tables/charts. Base64-in-JSON uploads remain subject to Vercel's function body-size limit.
- **Validation:** automated tests and Excel/LibreOffice workbook-open checks remain pending.

## Proposed PR — Extract Excel workbooks inside ZIP attachments

- **Problem:** an ordinary ZIP archive lists nested files and reads small UTF-8 text files, but does not inspect an embedded `.xlsx`/`.xlsm` workbook. This caused `b2b_invoices.zip` to be reported as a listing rather than readable invoice rows.
- **Change (`src/attachments.js`):** inspect nested workbook entries through the existing bounded ZIP reader and include their extracted worksheet text in the archive context. Do not execute archive contents; retain ZIP entry and decompression limits.
- **Tests (`test/attachments.test.js`):** add a nested workbook fixture and assert worksheet headers and values are extracted.
- **Documentation:** clarify the difference between extraction for analysis and workbook editing/generation; 20 MB upload support is not claimed until the Vercel request-body transport is changed.
- **Validation:** source/test additions only; CI has not been run in this PR.

## Proposed PR — Render composer tier and Automatic controls together (`ui/composer-controls-initial-render`)

- **Problem:** `#modelRow` and `#proBtn` start hidden and appear only after their independent backend catalog calls resolve, causing controls to pop in late or separately.
- **Change:** render both controls in initial HTML with Quick/Automatic fallback labels; keep them visible when catalogs load or fail, and hydrate labels/options when responses arrive.
- **Security:** the server remains authoritative for model-tier access and professional availability; showing controls does not grant access.
- **Docs:** `docs/chat.md` documents the initial-render contract.
- **Validation:** source inspection only; automated tests and browser refresh checks remain pending.

## Proposed PR — Fix greeting shortcut initialization order

- **Bug:** the instant-greeting condition referenced `extra.length` before `extra` was declared, causing a `ReferenceError` for eligible greetings.
- **Fix (`src/chat.js`):** move the shortcut after the extra context array is initialized and appended to history. This preserves the no-provider shortcut while avoiding use-before-initialization.
- **Documentation:** `docs/chat.md` records the required ordering and regression coverage.
- **Validation:** static source check only; automated tests have not yet been run.

## Proposed PR — Return simple greetings without a provider call

- **Problem:** a plain `hi` could proceed through smart routing and wait on the configured model despite needing no reasoning.
- **Change (`src/chat.js`):** return a deterministic short greeting for eligible platform-chat small talk after request validation, existing limits, persistence, history, and policy checks. Record the response as a local logic/rules result with zero model cost.
- **Guardrails:** attachments, voice, professional selection, projects, personal context, knowledge-only tenants, edits, and regenerations retain the normal path.
- **Documentation:** `docs/chat.md` records the shortcut and exclusions.
- **Validation:** source review only; automated tests and production latency measurements remain pending.

## Proposed PR — Read-aloud play/stop icon has no background (`ui/read-aloud-no-background`)

- **Intent:** the owner requests one icon button for read-aloud Play/Stop, with no background.
- **Change (`public/app.css`):** remove the playing-state surface fill and keep the read-aloud icon background transparent in idle, hover, pressed, and playing states. The same button continues to toggle Play/Stop; no separate Stop button is added.
- **Documentation:** `docs/chat.md` records the expected interaction and accessible labeling.
- **Validation:** source-level change only; automated tests and browser checks have not been run for this PR.

# Pull request change log

This file records the intent and outcome of repository pull requests and is updated alongside code changes. Entries describe the work at PR level; the linked PR is the source of truth for the full diff and review history.

## Required documentation workflow

For every future NasrinAI PR:

1. Update the relevant feature, architecture, operations, security, or database Markdown document in the same PR.
2. Add or update an entry in this change log with the PR link, intent, key files/areas, validation status, and any known follow-up.
3. For UI work, record the intended interaction/layout and the regression test that protects it.
4. For API/backend work, document behavior, authorization, errors, limits, and compatibility.
5. For migrations, document the migration and audit RLS enabled/forced state as appropriate, policies, grants/revokes, tenant/owner isolation, and database tests.
6. State what was actually tested. Do not call a check passing unless its result was observed. Do not merge while required checks are failing or pending.

## Proposed PR — iOS header icons; guest Sign in above the message box (`ui/ios-header-icons`)

- **Intent:** owner request (2026-10-12), with iOS-like header icons, and a guest's Sign in moved from the header to just above the message box in the mobile view (under 70rem). Desktop keeps Sign in in the header.
- **Files:** `public/index.html` (gear, clock and compose icons in the header and desktop rail; `#guestSignIn` in the dock), `public/app.js` (`guestSignIn` and `headerSignIn`, hidden when signed in or sign-in is off; `body.is-typing` while the message box has focus), `public/app.css` (capsule styles, 44 pt on touch, hidden while typing on touch screens, mobile-only; header Sign in desktop-only; the "wordmark yields to Sign in" rule removed), `docs/redesign.md`.
- **Tab bar:** #232 was reverted on `main`; this PR keeps that revert and adds no tab bar.
- **Validation:** `test/ios-header-icons.test.js`, updated `test/ios-header-fit.test.js`; local `npm test` and `npm run check:secrets`; headless Chromium at 320/390/768 (touch) and 1280, light and dark. No server, data or legal change.

## Proposed PR — Redesign R1: design tokens, adaptive background, press and focus states (`ui/redesign-foundation`)

- **Intent:** first phase of the owner's 2026-10-12 redesign (iOS tab bar, refined monochrome look). Adds `docs/redesign.md`: the owner's choices, the design system and phases R1–R5.
- **Change (`public/app.css`):**
  - Design tokens on `:root`: spacing, 44 px `--tap`, radii, type, icon sizes, motion, elevation, press colour.
  - An adaptive background: a soft top light over `--paper`, defined for light, system-dark and the Dark setting.
  - One focus ring and one pressed state for every control.
  - Reduce motion turns the press scale off.
  No markup, script or data change.
- **Check (headless Chromium, local fake-provider run):** home and Settings at 390 px light and dark and 1280 px dark render with no script errors.
- **Regression test:** `test/redesign-foundation.test.js` (fails without the change).

## Proposed PR — Desktop: Enter sends, Shift+Enter new line (`fix/desktop-enter-to-send`)

- **Intent:** owner request (2026-10-12): on desktop, Enter sends and Shift+Enter starts a new line.
- **Change:** `public/app.js` adds a keydown handler on the message box. It sends only on desktop (`(hover: hover) and (pointer: fine)`), never with Shift, Alt, Ctrl or Meta, never while an input method is composing, and never while a reply is being written. Touch devices keep the 2026-10-07 rule (Enter = new line, the Send button sends).
- **Check (headless Chromium, local fake-provider run):** desktop: Shift+Enter adds a line, Enter sends, and Enter during a streaming reply keeps the text and doesn't stop the reply. Phone (390 px touch): Enter adds a line and doesn't send.
- **Regression test:** `test/desktop-enter.test.js` (fails without the change).
- **Docs:** `docs/chat.md`.

## Proposed PR — One play/stop button for reading a reply aloud (`ui/play-stop-audio`)

- **Intent:** backlog item 6 of the 2026-10-12 upgrade: replace the reply's "Listen" pill (Listen / Loading / Pause / Resume, plus a separate Stop button) with a simple play/stop button.
- **Change:** `public/app.js`: the button is a round `act listen` icon button. `setPlaying()` has two states, play ("Play reply aloud") and stop ("Stop reading aloud"); tapping while loading or reading stops. The extra Stop button is gone. `public/app.css`: icon-button styles. Auto read-aloud still clicks the same `.listen` button.
- **Check (headless Chromium, 390 px touch, stand-in device voice):** play → stop label and pressed state; tap → back to play; playing to the end → back to play; no extra Stop button; no script errors.
- **Regression test:** `test/play-stop-audio.test.js` (fails without the change).
- **Docs:** `docs/chat.md` (Read aloud).

## Proposed PR — Reply formatting: safe tables, code always copyable (`feature/reply-formatting`)

- **Intent:** backlog item 3 of the 2026-10-12 upgrade: smarter, more organized, compact replies; code always in a copyable box. It also covers the table and depth gaps from the GPT-capability map in `docs/feature-audit.md`.
- **Change:**
  - `public/format.js` renders Markdown tables with DOM nodes only: a header row, a scroll box with `role="region"` and keyboard focus, capped at 8 × 50, inline formatting in cells. `plain()` flattens tables for Copy and Listen.
  - `src/ai/prompt.js`: code, commands and data always go in fenced blocks with a language; tables only for comparisons; depth follows the person; short paragraphs; Markdown, never HTML. This replaces "No tables, no HTML."
  - `public/app.css`: table styles (cells wrap between words; code in cells stays whole).
- **Check (headless Chromium, local fake-provider run):** a 5-column table scrolls inside its own box at 320 and 390 px and fits at 1280 px. The code block keeps its Copy button.
- **Tests:** `test/reply-format.test.js` (4 tests: tables, caps, code Copy, prompt rules). The table and prompt tests fail on the old code.
- **Docs:** `docs/chat.md`.
- **Validation:** local `npm test` (443 pass) and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## Proposed PR — FAQ only when asked (`fix/faq-only-when-asked`)

- **Intent:** backlog item 4 of the 2026-10-12 upgrade: stop adding the FAQ to replies unless the person asks about NasrinAI itself.
- **Root cause:** `src/knowledge/product.js` added the product notes, which tell the model to cite the FAQ, whenever a message contained a common word: plan, function, image, account, support, feature, memory, video and others. Separately, the notes linked the raw `/faq.md`, which the system prompt says never to show.
- **Change:** a new `aboutNasrinAI()` decides when the notes apply (explicit FAQ, Terms, Privacy or refund questions; own-data actions; "your plans", "do you remember", "who made you"; or NasrinAI named with a product topic). The FAQ link is now `[FAQ](https://nasrinai.com/?faq=1)`, and a link is added only where it supports a claim. No prompt-safety, refusal or tenant change: business chats still never get the notes.
- **Tests:** `test/product-knowledge.test.js` adds 8 about-NasrinAI and 8 general messages plus the link check; both new tests fail on the old code. The existing tests are unchanged and pass.
- **Docs:** `docs/knowledge.md`.
- **Validation:** local `npm test` (441 pass) and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## Proposed PR — Signed-out Billing offers Sign in (`fix/billing-signed-out`)

- **Intent:** audit finding F3 (`docs/feature-audit.md`, PR #223). Signed out, Settings → Billing called `/v1/billing` (refused with 403, correctly), then showed "Sign in to see billing." as plain text with an empty Payments box.
- **Change:** `public/app.js` `loadBilling()` checks sign-in first. Signed out, it makes no request, shows "Sign in to see your plan and payments" with a **Sign in** button (closes Settings, opens sign-in), and hides the Payments label and box (`#billingPaymentsLabel` in `public/index.html`). The signed-in path is unchanged. One spacing rule in `public/app.css`. No server change.
- **Check (headless Chromium, local fake-provider run, 390 px):** signed out, no `/v1/billing` request and the Sign in button opens sign-in. Signed in, the plan and "No payments yet." show as before (`/v1/billing` 200).
- **Regression test:** `test/billing-signed-out.test.js` (fails without the change).

## Proposed PR — Phone header fits (`ui/ios-header-fit`)

- **Intent:** audit finding F1 (`docs/feature-audit.md`, PR #223). On phones up to 390 px, a signed-out chat made the header 404 px wide (brand, two icons, "New chat", "Sign in"): the page scrolled sideways and Sign in was cut off.
- **Change:** `public/index.html` gives "New chat" an icon and a label span, with `aria-label="New chat"` so its accessible name is unchanged. In `public/app.css`, at ≤ 430 px the label hides and the icon shows. At ≤ 400 px, while Sign in shows (`.bar:has(#headerSignIn:not([hidden]))`), the wordmark gives way; the round mark stays. No script change.
- **Layout check (headless Chromium, local fake-provider run, chat state):** page width equals the viewport at 320, 375, 390, 430 and 768 px (before: 404 at 320–390). Signed in, the wordmark still shows at 390 px.
- **Regression test:** `test/ios-header-fit.test.js` (fails without the change).

## Proposed PR — Feature audit (`fix/feature-audit`)
- **Intent:** backlog item 1 of the 2026-10-12 upgrade: record what works and what doesn't on the user side before fixing anything. Adds `docs/feature-audit.md`.
- **Findings:** F1 header overflows on phones ≤ 390 px in a signed-out chat (page 404 px wide); F2 tap targets under 44 pt; F3 the signed-out Billing page has no way forward. It also maps the owner's GPT-capability list to NasrinAI and sets the iOS design principles and work order.
- **Validation:** documentation only, no code change. Findings come from a local fake-provider run in headless Chromium (every control clicked, signed out and signed in, at 390 and 1280 px; header measured at 320–768 px). Local `npm test` (439 pass) and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## Proposed PR — Touch targets at least 44 pt (`ui/ios-touch-targets`)

- **Intent:** audit finding F2 (`docs/feature-audit.md`, PR #223). Header icons, composer buttons, reply actions, the edit pencil, the code Copy button, Listen, Retry, the home buttons and other buttons were 28–42 px: under Apple's 44 × 44 pt minimum.
- **Change:** one `@media (pointer: coarse)` block at the end of `public/app.css` raises them to at least 44 × 44 on touch screens. Reply actions wrap instead of overflowing. Mouse layouts (desktop) keep their compact sizes. No markup or script change.
- **Layout check (headless Chromium, iPhone touch profile, local fake-provider run):** with this PR, no visible control is under 44 pt on the home screen or in a chat at 320 and 390 px (before: 12 on home, 16 in a chat). Combined with PR #224 (header fit), page width equals the viewport at 320 and 390 px. On its own, the page still has the pre-existing header overflow that #224 fixes.
- **Regression test:** `test/ios-touch-targets.test.js` (fails without the change).
- **Validation:** local `npm test` and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## Proposed PR — Claude Code handoff (`docs/claude-code-upgrade-handoff`)

- **Intent:** move the 2026-10-12 upgrade into Claude Code sessions. Adds `docs/claude-code-handoff.md` with the owner's rules for the upgrade, what is done (#219, #220, #221), and a 10-item category-branch backlog mapped to the existing code.
- **`CLAUDE.md`:** adds a "Start here" pointer and records the owner's 2026-10-12 branch rule (one pushed branch per category, PR into `main`, owner merges, no failing checks).
- **Validation:** documentation only, with no code, schema or config change. Local `npm test` and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## [#220](https://github.com/primusco20/nasrinAI/pull/220) — Center the sign-in security check; smaller on phones (open)

- **Intent:** the Cloudflare Turnstile box was left-aligned under the email form. The owner asked for it lower-center and smaller on phones.
- **Change:** CSS only (`public/app.css`). `.signin-captcha` is a centered flex row. At ≤480 px it uses `transform: scale(0.8)` from the top center and reclaims the scaled space. There are no markup, script, CSP or Turnstile option changes.
- **Layout check (headless Chromium, local fake-provider run):** on a phone at 390 px the widget renders 240×52 centered (x 75–315); on desktop at 1280 px it renders 300×65 centered in the sheet.
- **Regression test:** `test/page.test.js` checks the centering rule, the phone scale rule, and that the widget sits between the email form and the status message. It fails without the CSS change.
- **Validation:** local `npm test` and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.

## [#219](https://github.com/primusco20/nasrinAI/pull/219) — Email sign-in CAPTCHA token field (merged)

- **Intent:** fix "Security check failed" on every email-code sign-in. Supabase Auth logs (2026-10-11, 12:33–13:28 UTC, including after PR #218) show each `/otp` rejected with `captcha protection: request disallowed (no captcha_token found)`. `src/auth/supabase-auth.js` sent the token as a top-level `captcha_token`. Supabase Auth reads it only from `gotrue_meta_security.captcha_token`.
- **Change:** `sendCode` now sends `gotrue_meta_security: { captcha_token }`. There is no change to the Google path (verified server-side via Siteverify), to cookies, tokens, logging, the CSP or the database.
- **Tests:** 3 regression tests in `test/signin.test.js`: the client body shape, route forwarding with Turnstile on (and refusal without a token), and safe mapping of a Supabase CAPTCHA rejection. The first two were confirmed to **fail on the old code** and pass with the fix. Locally `npm test` and `npm run check:secrets` pass. CI and the Vercel preview must pass before merge.
- **Docs:** `docs/security.md`, plus a troubleshooting note in `docs/operations.md`.
- **Follow-up:** after deploy, request one email code and confirm Supabase Auth logs show `/otp` 200. If the error changes to a secret mismatch, re-enter the Turnstile secret in Supabase → Authentication → Bot and Abuse Protection.

## Proposed PR — Media bucket size limit and Supabase security baseline (`security/media-bucket-size-limit`)

- **Intent:** record the 2026-10-12 read-only production audit and commit the one fix already applied there.
- **Migration 029:** sets `file_size_limit = 52428800` (50 MB) on the `media` bucket. It is repeatable, skips cleanly without Supabase Storage, and changes nothing else. It was applied to production on 2026-10-12 via the Supabase connector, where the history lists it as `026_media_bucket_size_limit`. The bucket was empty, and privacy and the MIME list were verified unchanged afterwards. Rollback is in the file header.
- **RLS/grants:** unchanged. The audit found RLS on all 34 tables with deny-all policies for `anon`/`authenticated`, no browser-role grants, and no browser-executable functions.
- **DB test:** `db/tests/029_media_bucket_size_limit.test.sql` checks the limit, privacy, MIME list, other buckets untouched, and repeatability. Locally `db/tests/run.sh` passes on Postgres 16, and the test was confirmed to fail when the migration sets the wrong limit.
- **Docs:** new `docs/supabase-security-baseline.md`; `docs/database.md`.
- **Owner follow-up:** S1, leaked-password protection, is a dashboard setting (Pro plan).

## Proposed PR — Turnstile sign-in protection

- Initial CI surfaced three compatibility failures: the Google PKCE test still expected a GET/302 flow, the strict-CSP test expected `script-src` to contain only `'self'`, and Vercel's CDN CSP did not yet match the server CSP. Updated the test to exercise the new POST/JSON start flow, retained the narrow Turnstile CSP policy in both server and Vercel headers, and aligned the regression assertion. Re-run all CI checks before merge.

| Pending | Add Cloudflare Turnstile to email OTP and Google OAuth initiation | Draft in progress | Adds paired environment configuration, explicit widget rendering, server-side verification for Google OAuth start, Supabase CAPTCHA token forwarding for email OTP, narrow CSP allowances, regression tests, and security/operations documentation. No production settings or deployment changed. CI must pass before merge. |

## Recent PR backfill

| [#210](https://github.com/primusco20/nasrinAI/pull/210) | Explicit server-only RLS deny policies | Open | Adds migration 028 for explicit deny policies and revokes browser-role table grants on server-only tables flagged by Supabase; handles optional feature tables that are absent in a clean migration replay. The first database CI run failed because `portfolio` is a production-only/optional table absent from the clean schema; migration and test now skip absent optional tables while validating all present tables. Recheck CI on the latest commit before merging. Production application remains separate and unconfirmed. |

| [#199](https://github.com/primusco20/nasrinAI/pull/199) | Atomic global spend reservations and daily realtime voice allowances | Open | Sets global estimated-spend defaults to $3 daily / $21 rolling 7 days / $90 rolling 30 days, retaining overall and per-tier request caps. Adds migration 026 for atomic account-scoped daily voice reservations (Quick 5m, Pro 15m, Max 20m, Ultra 30m; Manila midnight reset), conservative per-minute token-quota reservations shared with text, memory/Supabase adapters, fail-closed routing, and regression/database security tests. USD budgets may shorten or refuse voice sessions; exact browser-direct per-turn provider usage remains unavailable. Required CI checks must pass before merge; production Supabase migration/configuration remain unverified. |

| [#196](https://github.com/primusco20/nasrinAI/pull/196) | Harden ZIP central directory and entry bounds | Merged | Rejects inconsistent central-directory metadata, partial scans, unsupported ZIP64 sentinel values, local-header mismatches, and payloads crossing archive boundaries. Adds regression tests and updates `docs/chat.md`. Observed final PR-head checks: GitHub Actions test job passed (including `npm test` and secret scan), database tests passed, and Vercel preview passed. |

| [#198](https://github.com/primusco20/nasrinAI/pull/198) | Add cross-account Memory isolation regression coverage | Merged | Adds a negative test for another account in the same tenant and the same actor ID in a different tenant; updates `docs/security.md`. CI pending; live Supabase isolation remains unverified. No production authorization code changed. |

| [#197](https://github.com/primusco20/nasrinAI/pull/197) | Record merged ZIP checks and security/deployment audit findings | Merged | Corrects PR #196's recorded outcome, clarifies realtime token-accounting and distributed USD-budget limitations, and corrects the Supabase migration checklist. Documentation only; live production configuration remains unverified. GitHub Actions (`npm test`, secret scan, database tests) and Vercel preview passed on the audit revision. |

| [#195](https://github.com/primusco20/nasrinAI/pull/195) | Reject truncated ZIP archives safely | Merged | Rejects buffers shorter than the ZIP end-of-central-directory minimum, adds truncated-header regression coverage, and documents safe handling. |
| [#194](https://github.com/primusco20/nasrinAI/pull/194) | Handle malformed EPUB manifest paths safely | Merged | Skips malformed percent-encoded EPUB manifest paths, adds a regression test, and documents malformed archive handling. CI passed before merge. |
| [#192](https://github.com/primusco20/nasrinAI/pull/192) | Scope coding and file analysis without artifact generation | Merged | Documentation-only scope correction. Existing code/file analysis remains non-executing; no new runner, OCR, artifact-generation, publishing, schema, or RLS behavior was introduced. |

Status reflects the repository state at the latest documentation update.

| PR | Change | Status | Documentation note |
| --- | --- | --- | --- |
| [#191](https://github.com/primusco20/nasrinAI/pull/191) | Show current plan beside Billing in Settings | Merged | Displays the signed-in user's current plan from existing `/v1/plans` data in the Billing navigation row; no new request or billing logic. Regression assertions added. |
| [#190](https://github.com/primusco20/nasrinAI/pull/190) | Separate Usage and Billing settings pages; inline Usage spinner and independent loading | Merged | Adds dedicated Usage/Billing navigation, direct string/page-boundary regression assertions, and documentation workflow. Latest observed CI: test job passed (including npm test and secret scan); database job's test step passed and the job was still finishing cleanup when checked. Vercel passed on the latest commit checked. The test job passed on the previously checked commit; the latest commit's required checks must be rechecked before merging. |
| [#189](https://github.com/primusco20/nasrinAI/pull/189) | Secure coding and file workspace architecture | Open (superseded) | Original scope included artifact generation and isolated execution. Superseded by the analysis-only scope in [the replacement PR](https://github.com/primusco20/nasrinAI/pull/192); artifact generation, OCR, publishing, and code execution are excluded from this plan.
| [#188](https://github.com/primusco20/nasrinAI/pull/188) | Usage refresh indicator and Billing section | Merged | Initial UI attempt did not fully separate the destinations; follow-up is PR #190. |
| [#187](https://github.com/primusco20/nasrinAI/pull/187) | Revert PR #186 Settings UI changes | Merged | Restored the prior Settings UI files; see the PR diff for exact scope. |
| [#186](https://github.com/primusco20/nasrinAI/pull/186) | Restyle Settings and hide token caps | Merged | Followed by the rollback in PR #187 after the resulting UI was not wanted. |
| [#185](https://github.com/primusco20/nasrinAI/pull/185) | Marketing-aware cache for briefs and creative assets | Merged | Cache safety, ownership, expiration, size limits, and provider behavior must be verified against the implementation before production readiness is claimed. |
| [#184](https://github.com/primusco20/nasrinAI/pull/184) | Usage meters without consumption disclaimers | Merged | Usage presentation change. |
| [#183](https://github.com/primusco20/nasrinAI/pull/183) | Usage and image consumption status bars | Closed, not merged | Not part of the merged implementation unless included by a later PR. |
| [#182](https://github.com/primusco20/nasrinAI/pull/182) | Desktop workspace navigation | Merged | Responsive navigation change. |
| [#181](https://github.com/primusco20/nasrinAI/pull/181) | Home Screen Settings section spacing | Merged | Settings layout refinement. |
| [#180](https://github.com/primusco20/nasrinAI/pull/180) | Desktop workspace navigation | Closed, not merged | Superseded/duplicated by later work; consult PR history for exact disposition. |
| [#179](https://github.com/primusco20/nasrinAI/pull/179) | Tablet workspace sizing | Merged | Responsive layout change. |
| [#178](https://github.com/primusco20/nasrinAI/pull/178) | Settings spacing in iOS Home Screen mode | Merged | Mobile layout refinement. |
| [#177](https://github.com/primusco20/nasrinAI/pull/177) | Desktop workspace navigation | Closed, not merged | Superseded/duplicated by later work; consult PR history for exact disposition. |
| [#176](https://github.com/primusco20/nasrinAI/pull/176) | Tablet workspace sizing | Closed, not merged | Superseded/duplicated by later work; consult PR history for exact disposition. |
| [#175](https://github.com/primusco20/nasrinAI/pull/175) | Mobile safe areas and landscape adaptation | Merged | Responsive layout change. |
| [#174](https://github.com/primusco20/nasrinAI/pull/174) | Adaptive desktop, tablet, and mobile layouts | Closed, not merged | Consult PR history for exact disposition. |
| [#173](https://github.com/primusco20/nasrinAI/pull/173) | Weekly token allowances and live usage UI | Merged | Usage and plan-limit behavior; API/security details belong in the relevant feature docs. |
| [#172](https://github.com/primusco20/nasrinAI/pull/172) | Saved-chat Memory recall and routing | Merged | Memory retrieval behavior; preserve permission and ownership checks. |
| [#171](https://github.com/primusco20/nasrinAI/pull/171) | Remove Appearance subtitle and tighten spacing | Merged | Settings presentation change. |
| [#170](https://github.com/primusco20/nasrinAI/pull/170) | Cross-chat memory recall and four-day summaries | Merged | Memory retrieval behavior; preserve user permissions and scope. |
| [#169](https://github.com/primusco20/nasrinAI/pull/169) | Generic cross-chat memory recall | Merged | Memory retrieval behavior; preserve user permissions and scope. |
| [#168](https://github.com/primusco20/nasrinAI/pull/168) | Permission-aware memory acknowledgements | Merged | Memory behavior and permission handling. |
| [#167](https://github.com/primusco20/nasrinAI/pull/167) | Recall saved chats and generated images | Merged | Recall behavior; verify ownership and Memory preferences. |
| [#166](https://github.com/primusco20/nasrinAI/pull/166) | Restore Billing settings, spacing, and account switching | Merged | Settings/account behavior; see PR for exact implementation scope. |
| [#165](https://github.com/primusco20/nasrinAI/pull/165) | Respect Memory setting in saved-chat recall | Merged | Memory preference must gate retrieval. |
| [#164](https://github.com/primusco20/nasrinAI/pull/164) | Saved conversation recall and proactive Library inventory | Merged | Recall and Library behavior; preserve ownership and permissions. |
| [#163](https://github.com/primusco20/nasrinAI/pull/163) | Memory settings authentication and Library context | Merged | Authentication and Library context behavior. |
| [#162](https://github.com/primusco20/nasrinAI/pull/162) | Cache, SSRF, definer, and video ownership hardening | Merged | Security-sensitive change; keep security/database documentation aligned with implementation. |
| [#161](https://github.com/primusco20/nasrinAI/pull/161) | Harden SECURITY DEFINER search paths | Merged | Database security hardening; review function privileges and search paths for future migrations. |

## Earlier PR index (#91–#160)

The following older PRs are backfilled by title and outcome. Each link opens the full diff, review, and any original test evidence. The short labels below are summaries of the PR titles, not a substitute for reviewing the implementation.

| PR | Change | Status |
| --- | --- | --- |
| [#160](https://github.com/primusco20/nasrinAI/pull/160) | Creative intent routing and generation consent | Merged |
| [#159](https://github.com/primusco20/nasrinAI/pull/159) | Video conversation ownership validation | Merged |
| [#158](https://github.com/primusco20/nasrinAI/pull/158) | Special-use IPv4 filtering and semantic cache security | Merged |
| [#157](https://github.com/primusco20/nasrinAI/pull/157) | SSRF destination filtering | Merged |
| [#156](https://github.com/primusco20/nasrinAI/pull/156) | Semantic cache function search paths | Merged |
| [#155](https://github.com/primusco20/nasrinAI/pull/155) | Server-only RLS boundary | Merged |
| [#154](https://github.com/primusco20/nasrinAI/pull/154) | AI disclaimer under each reply | Merged |
| [#153](https://github.com/primusco20/nasrinAI/pull/153) | Per-reply accuracy reminder and FAQ label | Merged |
| [#152](https://github.com/primusco20/nasrinAI/pull/152) | Chat AI accuracy reminder | Merged |
| [#151](https://github.com/primusco20/nasrinAI/pull/151) | Privacy settings after expired sign-in; role answers | Merged |
| [#150](https://github.com/primusco20/nasrinAI/pull/150) | Improvement-example deletion and consent withdrawal | Merged |
| [#149](https://github.com/primusco20/nasrinAI/pull/149) | Improvement review and deletion safeguards | Merged |
| [#148](https://github.com/primusco20/nasrinAI/pull/148) | Support email and creator attribution | Merged |
| [#147](https://github.com/primusco20/nasrinAI/pull/147) | FAQ links to in-app Help & Support | Merged |
| [#146](https://github.com/primusco20/nasrinAI/pull/146) | Isolated improvement review and deletion lineage | Merged |
| [#145](https://github.com/primusco20/nasrinAI/pull/145) | Fail-closed improvement-example redaction and eligibility | Merged |
| [#144](https://github.com/primusco20/nasrinAI/pull/144) | Responsive standalone HTML FAQ | Merged |
| [#143](https://github.com/primusco20/nasrinAI/pull/143) | Private improvement-example storage and expiry | Merged |
| [#142](https://github.com/primusco20/nasrinAI/pull/142) | Improvement consent safeguards and support contacts | Merged |
| [#141](https://github.com/primusco20/nasrinAI/pull/141) | Markdown-to-HTML downloads and support contact | Merged |
| [#140](https://github.com/primusco20/nasrinAI/pull/140) | Legal links in assistant replies | Merged |
| [#139](https://github.com/primusco20/nasrinAI/pull/139) | Consented improvement-cache safeguards documentation | Merged |
| [#138](https://github.com/primusco20/nasrinAI/pull/138) | Retention cleanup retry | Merged |
| [#137](https://github.com/primusco20/nasrinAI/pull/137) | Retention cleanup documentation | Merged |
| [#136](https://github.com/primusco20/nasrinAI/pull/136) | Configured image expiry | Merged |
| [#135](https://github.com/primusco20/nasrinAI/pull/135) | Link-reader SSRF checks | Merged |
| [#134](https://github.com/primusco20/nasrinAI/pull/134) | Switch-account chevron alignment | Merged |
| [#133](https://github.com/primusco20/nasrinAI/pull/133) | Remove legacy demo-auth server entry point | Merged |
| [#132](https://github.com/primusco20/nasrinAI/pull/132) | Composer gradients and opacity | Merged |
| [#131](https://github.com/primusco20/nasrinAI/pull/131) | Composer background colors | Merged |
| [#130](https://github.com/primusco20/nasrinAI/pull/130) | Reveal composer controls together | Merged |
| [#129](https://github.com/primusco20/nasrinAI/pull/129) | Animate composer controls together | Merged |
| [#128](https://github.com/primusco20/nasrinAI/pull/128) | Voice mute-button animation | Merged |
| [#127](https://github.com/primusco20/nasrinAI/pull/127) | NasrinAI Space galaxy logo animation | Merged |
| [#126](https://github.com/primusco20/nasrinAI/pull/126) | Welcome action buttons timing | Merged |
| [#125](https://github.com/primusco20/nasrinAI/pull/125) | Composer border consistency | Merged |
| [#124](https://github.com/primusco20/nasrinAI/pull/124) | Cloud logo tile background and centering | Merged |
| [#123](https://github.com/primusco20/nasrinAI/pull/123) | Matte-glass composer and dark theme | Merged |
| [#122](https://github.com/primusco20/nasrinAI/pull/122) | Revert PR #120 chat UI | Merged |
| [#121](https://github.com/primusco20/nasrinAI/pull/121) | Cloud logo reference and adaptive tile | Merged |
| [#120](https://github.com/primusco20/nasrinAI/pull/120) | Chat welcome screen and composer borders | Merged |
| [#119](https://github.com/primusco20/nasrinAI/pull/119) | Cloud app logo centering | Merged |
| [#118](https://github.com/primusco20/nasrinAI/pull/118) | Composer glass borders and corner gradients | Merged |
| [#117](https://github.com/primusco20/nasrinAI/pull/117) | Cloud logo in NasrinAI Space | Merged |
| [#116](https://github.com/primusco20/nasrinAI/pull/116) | Remove composer top-edge highlight | Merged |
| [#115](https://github.com/primusco20/nasrinAI/pull/115) | Crisp vector Cloud logo | Merged |
| [#114](https://github.com/primusco20/nasrinAI/pull/114) | NasrinAI Space branding and adaptive Cloud logos | Merged |
| [#113](https://github.com/primusco20/nasrinAI/pull/113) | Add files via upload | Merged |
| [#112](https://github.com/primusco20/nasrinAI/pull/112) | Library sheet layout UX | Merged |
| [#111](https://github.com/primusco20/nasrinAI/pull/111) | Library production layout | Merged |
| [#110](https://github.com/primusco20/nasrinAI/pull/110) | Library padding, copy, and categories | Merged |
| [#109](https://github.com/primusco20/nasrinAI/pull/109) | Library sheet layout and filtering | Merged |
| [#108](https://github.com/primusco20/nasrinAI/pull/108) | Connect logo and adaptive Space icon backgrounds | Merged |
| [#107](https://github.com/primusco20/nasrinAI/pull/107) | Confirm before logging out | Merged |
| [#106](https://github.com/primusco20/nasrinAI/pull/106) | Adaptive Connect logo for light/dark UI | Merged |
| [#105](https://github.com/primusco20/nasrinAI/pull/105) | Startup crash, tier picker, and sign-in | Merged |
| [#104](https://github.com/primusco20/nasrinAI/pull/104) | Keep tier picker visible on model-catalog failure | Merged |
| [#103](https://github.com/primusco20/nasrinAI/pull/103) | Revert tier-picker/sign-in fallback | Closed, not merged |
| [#102](https://github.com/primusco20/nasrinAI/pull/102) | Revert stale-session tier-picker fix | Closed, not merged |
| [#101](https://github.com/primusco20/nasrinAI/pull/101) | Revert UI/account/Space cleanup | Closed, not merged |
| [#100](https://github.com/primusco20/nasrinAI/pull/100) | Keep tier picker visible during provider outages | Merged |
| [#99](https://github.com/primusco20/nasrinAI/pull/99) | Safari OAuth PKCE cookie and independent tier loading | Merged |
| [#98](https://github.com/primusco20/nasrinAI/pull/98) | iPhone Safari Google sign-in and AI tiers | Merged |
| [#97](https://github.com/primusco20/nasrinAI/pull/97) | Recover tier picker after stale session | Merged |
| [#96](https://github.com/primusco20/nasrinAI/pull/96) | Tier picker and resilient sign-in fallback | Merged |
| [#95](https://github.com/primusco20/nasrinAI/pull/95) | UI, account, and Space cleanup | Merged |
| [#94](https://github.com/primusco20/nasrinAI/pull/94) | Monochrome app grid in NasrinAI Space | Merged |
| [#93](https://github.com/primusco20/nasrinAI/pull/93) | Photo attachments and multi-format file creation | Merged |
| [#92](https://github.com/primusco20/nasrinAI/pull/92) | Account and NasrinAI Space settings | Merged |
| [#91](https://github.com/primusco20/nasrinAI/pull/91) | Secure product knowledge | Merged |

## PR #190 — Usage and Billing separation

### Intended behavior

- Settings presents **Usage** and **Billing** as separate navigation destinations.
- The Billing navigation row displays the signed-in user's current plan (Free, Pro, Max, or Ultra) on the right, before the chevron. It uses the plan returned by the existing `/v1/plans` request, hides the value when no signed-in account or known plan is available, and does not introduce a new request or change billing rules.
- Usage contains usage meters and its inline loading indicator.
- Billing contains the current plan, upgrade/renew action, payment history, and billing disclosures.
- Opening Usage loads usage data; opening Billing loads billing data.
- Periodic usage refresh runs only while the Usage page is visible.

### Scope

The UI change is limited to `public/index.html`, `public/app.js`, and `public/app.css`, with focused regression coverage at `test/settings-usage-billing-separation.test.js`. The current-plan label is populated from the existing signed-in plan data. No backend endpoint, billing rule, schema, or RLS policy is intended to change.

### Validation

The original test used over-escaped regular expressions. The test is being simplified to explicit string and page-boundary assertions to avoid fragile regex escaping. Verify the repository's test command and all required CI checks after the correction; do not treat the fix as verified until those checks return results.

## Voice-model catalog visibility audit

- Keep OpenAI and Gemini voice choices in Settings whenever the server knows the catalog, even if a provider is not configured; unavailable choices must be visibly disabled and must not trigger provider requests.
- Do not gate provider-catalog rendering on browser `AudioContext` support. Browser audio support affects playback, not whether configuration choices can be displayed.
- The public `/v1/status` response returns the known voice catalog and a separate availability flag. It exposes no provider credentials or secret configuration.
- Regression tests cover the rendering gate and status response shape. Verify all CI checks before merge; no production settings or secrets are changed by this UI fix.

### CI correction — voice catalog status contract

- The first CI run exposed one outdated assertion in the existing /v1/status test: it expected an empty voice catalog and default null, although the intended fix now publishes known voice IDs and the coral default while correctly marking provider voices unavailable.
- Updated that test to normalize only the voice-catalog fields before checking the unrelated status contract. Dedicated regression tests continue to check catalog visibility and response structure.
- Re-run the full test suite and required CI checks before merge; this is a test expectation correction, not a rollback of the voice catalog behavior.

## Turnstile sign-in initialization regression

- Cache the public Turnstile site key when the app's initial `/v1/status` request completes.
- Keep Turnstile widget rendering deferred until the sign-in sheet opens, so the widget is initialized inside its visible container.
- Allow `loadAuthMethods()` to finish Turnstile setup even when sign-in methods were already cached by the initial status request. This prevents Google/email sign-in from submitting without the required CAPTCHA token.
- No secrets, server-side verification rules, OAuth redirect URLs, database schema, or unrelated UI behavior are changed.
- Validate with the focused regression checks and full CI before merge; production behavior is not considered fixed until a deployment is tested.

## Google CAPTCHA failure diagnostics

- Add server-side warning categories for the Google OAuth start route when the CAPTCHA token is missing/invalid or Cloudflare verification fails.
- Logs contain only a fixed reason category; CAPTCHA tokens, Turnstile secrets, and provider response payloads are never logged.
- This is diagnostic instrumentation only. It does not bypass CAPTCHA verification or change DNS, OAuth redirects, production secrets, or database state.
- Validation required: run the focused auth tests and full CI, then test the deployed sign-in flow and inspect the corresponding Vercel function logs before treating the issue as resolved.

## Sign-in CAPTCHA placement

- Move the existing Turnstile widget container from between Google sign-in and the email form to immediately below the email sign-in form, so the verification UI sits beneath the email action on mobile.
- Keep the same widget element and ID; client initialization, callbacks, token submission, and server-side verification remain unchanged.
- No DNS, authentication configuration, or unrelated layout changes.
- Validate with CI and test both Google and email sign-in on a narrow mobile viewport before considering the change complete.

## Google OAuth callback failure diagnostics

- Log a fixed reason category when the Google callback has no authorization code, no PKCE verifier cookie, or an invalid-length authorization code.
- Never log the authorization code, PKCE verifier, cookies, or provider secrets.
- This makes the existing callback early-return path observable without changing OAuth validation, cookie policy, CAPTCHA verification, or redirect behavior.
- Validate with focused auth tests and full CI before merge; then inspect the production callback log to select any further fix based on evidence.

## Email sign-in CAPTCHA/upstream error handling
- Preserve a constrained upstream status and error-code category for email OTP rejection so production logs can distinguish a CAPTCHA rejection from other email-send failures.
- Map upstream errors explicitly mentioning CAPTCHA/Turnstile to a safe security-check message rather than the generic email-delivery message.
- Logs never include the email address, CAPTCHA token, CAPTCHA secret, raw upstream response, or provider message text.
- This does not bypass CAPTCHA or change production configuration. Validate with focused auth tests and full CI before merge; if Supabase rejects the token, verify its CAPTCHA provider configuration against the Cloudflare Turnstile secret.

## Proposed PR — AI Automation policy foundation

- Define owner-scoped workflows for Gmail/Google Workspace first and future official integrations for Facebook, Instagram, LinkedIn, X, and TikTok.
- Add a bounded workflow validator and a fail-closed action decision policy. Sending email, publishing posts, replying to comments, and creating calendar events require approval unless the owner explicitly enables automation and allow-lists that exact action.
- Add migration 030 for private workflow and run records; direct anon/authenticated table access is revoked. The migration is proposed and has not been run against Supabase.
- Add regression tests for provider/action compatibility, approval defaults, explicit auto-allowlists, disabled workflows, and missing provider authorization.
- Important scope limit: this PR is the policy/schema foundation only. It does not yet wire OAuth callbacks, encrypted user OAuth tokens, provider API calls, queue/scheduler, UI, or live sending/publishing. Social providers remain planned until each official API/app review is configured and tested.
- Validate with npm test, secret scanning, SQL review, and focused OAuth/ownership tests before merge. Do not deploy or apply migration without explicit authorization.

## Proposed PR — Semantic cache write fallback and stable scope

- Preserve a successfully computed embedding when the semantic-cache search RPC fails, so the normal AI reply can still seed the cache; embedding failures continue to fall back safely without blocking chat.
- Log a safe failure stage (`search` or `embedding`) without logging prompts, embeddings, keys, or raw upstream/database error details.
- Remove per-conversation history hashing from the semantic scope. Existing policy eligibility already restricts this path to first-turn, attachment-free, non-sensitive requests; the stable actor/tier/task scope allows eligible repeats across separate conversations without sharing cache entries between actors.
- Add regression coverage for retaining embeddings on search-RPC errors and for the stable scope behavior.
- No SQL, RLS, auth, token limits, or unrelated UI changes. Require focused tests, full CI, and production verification before considering the fix complete.

## Proposed PR — Await semantic cache writes safely

- Await the persistent semantic-cache insert attempt before returning a successful chat response, preventing serverless execution from ending while the write is still pending.
- Keep cache writes best-effort: a rejected insert is caught, logged with a fixed safe message, and does not turn a successful AI answer into a chat failure.
- Add chat integration regression tests for both delayed writes (response remains pending until the write attempt settles) and failed inserts (chat still returns HTTP 200 without exposing database error details).
- No SQL, RLS, authentication, token-limit, provider-routing, or unrelated UI changes.

## Proposed PR — Universal slash commands execute first (`feature/universal-slash-execute-first`)

- **Owner request (2026-10-12):** add universal shortcuts such as `/clone` and `/blur` across NasrinAI, and avoid unnecessary follow-up questions.
- **Change:** add a dependency-free browser command registry for image, video and common chat tasks; dispatch image/video shortcuts to existing media endpoints; execute image shortcuts directly without optional brief questions or the extra confirmation sheet; add execute-first instructions to the chat system prompt. Commands needing a reference image require an attachment. Server-side authorization, plan, budget, legal and safety checks remain unchanged.
- **Documentation:** `docs/features/universal-slash-commands.md`, `docs/chat.md`, `README.md`.
- **Validation observed (commit `0c53e78`):** `npm test` passed 517/517; `npm run check:secrets` reported no secrets in 425 files; database tests passed; GitGuardian Security Checks passed; Vercel Preview reported Ready. Re-run checks on the final documentation commit before merge.

## Security hardening — automated dependency audit

- Add a CI dependency-audit job that resolves npm dependency metadata with lifecycle scripts disabled and fails on high-severity or critical npm advisories.
- Keep the existing test, secret-scanning, and database jobs intact.
- Document the current missing committed lockfile and the mismatch between `package.json` and ADR-002; reconcile those separately based on actual import and hosting requirements.
- No application runtime, authentication, token limits, database schema/RLS, production secrets, or deployment configuration changes.
- Validation required: review the dependency-audit job and all required CI results on this PR before merge. The temporary-lockfile audit is not a substitute for a committed lockfile and reproducible dependency installation.

## Proposed PR — Scan test files for committed secrets (`security/scan-test-fixtures`)

- **Change:** remove the blanket `test/` exclusion from `scripts/check-secrets.js`; split synthetic key examples in tests into fragments; extend the scanner regression to require detection in both source and test paths.
- **Validation:** pending CI on the PR; do not merge until `npm test`, `npm run check:secrets`, and required repository checks pass.

## Proposed PR — Bound GitHub coding archive expansion (`security/harden-runner-archive-limits`)

- **Change:** validate repository gzip/tar archives before sandbox extraction; cap compressed/expanded sizes, entry count, and individual entry sizes; reject unsafe traversal paths and links/special file types; reconcile the secure-workspace document with the implemented GitHub runner.
- **Validation:** pending CI. The real Vercel Sandbox integration test remains opt-in and must not be reported as passed when skipped.

## Proposed PR — Browser render, test, screenshots and recordings (`feature/browser-render-test-screenshots-ci`)

- **Owner request (2026-10-13):** NasrinAI renders and tests code, and sends screenshots and videos to the person, like Claude does.
- **Change:** `github_render_test_screenshot` (`src/github/browser-runner.js`): app sandbox (npm registry only during install, then no network) runs the test and preview; a browser sandbox booted from a prepared snapshot (`AGENT_BROWSER_SNAPSHOT_ID`, `scripts/create-browser-snapshot.mjs`) reaches only the preview, records a short WebM and takes a JPEG; both saved for the person in that chat and shown above the reply (`[image:id]`, `[video:id]`, `GET /v1/recordings/:id`). Registry: tools marked `media: true` may attach media; the chat id comes from the server. Tool time 90 s (registry limit). Privacy Notice 2026-10-13g (no re-acceptance).
- **Fixed from the first version:** the base64 screenshot could never pass the 8 KB tool-result limit; the 240 s time could not run (90 s registry cap, 120 s function); the browser sandbox reinstalled Chrome on every run and had wide network access.
- **Validation:** `npm test`; live sandbox runs need the owner's Vercel account.

## Proposed PR — Dependencies: remove unused, pin, commit lockfile (`security/deps-lockfile`)

- **Change:** remove `express` and `@supabase/supabase-js` (not imported anywhere); pin `@vercel/sandbox` 3.8.0 and `@agent-browser/sandbox` 0.39.1 (loaded on demand by the coding runner only); commit `package-lock.json`; CI fails when the lockfile is out of date; ADR-002 amended; `docs/security.md` follow-up closed.
- **Validation:** `npm test`, `npm run check:secrets`, `npm audit --audit-level=high` (0 vulnerabilities) locally; CI pending. No app runtime code, schema, or production settings changed.

## Proposed PR — NasrinAI production quality and anti-vibe-coding audit (`docs/production-quality-anti-vibe-coding`)

- **Owner request (2026-10-17):** Make NasrinAI look professionally designed rather than vibe-coded; address custom/canonical domain, URLs per page, unique titles, 404, meta descriptions, canonical tags, sitemap, headings, robots, SSR, internal links, favicon, breadcrumbs, business schema, alt text, social share images, console errors, source-map exposure, oversized JavaScript, generic purple gradients, em-dash overuse, and Lorem ipsum.
- **Change:** Add `docs/nasrinai-production-quality-anti-vibe-coding-upgrade.md` with the full implementation and acceptance checklist; add `docs/CLAUDE_MASTER_PLAN_SUMMARY.md` as the concise Claude progress index; link the work from `docs/claude-code-handoff.md`.
- **Safety:** Documentation-only. No app code, environment variables, database, or production deployment changed. Claude must audit before implementation, preserve security/accessibility, use Vercel-managed configuration, and verify every result instead of claiming untested completion.
- **Validation:** Documentation diff review and CI pending. Do not merge until the repository's required checks pass.

## Proposed PR — Owner Command Center implementation (PR #353, `feature/owner-command-center`)

- **Owner request (2026-10-14):** build the complete owner-only operations dashboard in one PR, with a premium restrained appearance, System/Light/Dark modes, iPhone support, shared day/week/month/year and custom date filtering, sorting, comparisons, security, verified operational data, alerts, and reporting.
- **Phase 0 audit:** added `docs/owner-command-center-audit.md` and recorded verified current architecture in `docs/owner-command-center.md` Section P.
- **Critical auth finding:** the existing refresh cookie is scoped to `/v1/auth`, while the access token is held in browser memory. A direct `/owner` request therefore needs a dedicated, short-lived owner-session bootstrap after server-side Supabase identity, email allowlist, and trusted-IP checks. Owner page and every API/export/control must independently enforce the same generic real HTTP 404 boundary for unauthorized callers.
- **Current change:** documentation and read-only source audit only. No runtime code, schema, environment variables, DNS, or production behavior changed. No tests were executed by this audit.
- **Next:** implement and regression-test the owner-session boundary first, then build all modules sequentially on this same branch. Verify real data sources before displaying metrics. No merge or deployment without explicit owner approval.

- **Additional audit:** verified repository migration definitions for `usage_events`, `plan_periods`, automation runs, OCC outbox, and server-only RLS. Plan entitlement records alone are not a complete refunds/net-revenue ledger.
- **Preview status:** the Vercel check for the audit commit is `BLOCKED` by deployment policy, not reported as an application build error. No Vercel protection/settings were changed. Owner or project-admin action is needed to enable an authorized preview validation path before the PR is ready.

## Proposed PR #361 — Free LLM pool continuity, accounting, and owner visibility (2026-10-15)

- **Owner request:** document the full free-provider pool plan; ensure a provider reaching its quota does not pause all NasrinAI use; record token consumption and costs per model; show separate remaining credits and costs for OpenAI, Gemini, and Claude in the Owner Command Center.
- **Change:** expanded `docs/nasrinai-autonomous-coding-engine-upgrade.md` Section 15 with provider catalogue/security requirements, quota exhaustion classification and cooldown, bounded fallback/reset recovery, logical request vs provider-attempt accounting, token/cost provenance, provider credit source rules, privacy, detailed acceptance criteria, and current implementation status. Updated `docs/free-llm-provider-pool.md` is the provider catalogue/setup reference.
- **Owner dashboard spec:** corresponding detailed UI, metric/source semantics, balance rules, alerts, authorization, acceptance tests, and progress are recorded in Section Q of `docs/owner-command-center.md` on PR #353.
- **Status:** documentation/planning only for the new requirements. Existing provider pool foundations are on this branch; quota-aware reset/failover, live usage/billing APIs, real credit balances, and the live dashboard are not claimed as implemented.
- **Validation:** previously reported CI was 655 tests passed with secret scan, dependency audit, and database tests passing; those results predate this documentation update. New commits require fresh CI. No keys, credits, Vercel settings, production schema, merge, or deployment changed.
- **Next:** implement in reviewed phases, update progress with actual source mappings and test outcomes, and wait for explicit owner approval before merge/deployment.

## Owner Command Center — LLM provider accounting and free-pool continuity (2026-10-15)

- **Owner request:** integrate the legitimate free LLM provider pool; keep NasrinAI available when one free provider reaches its quota by cooling down that provider and failing over to another eligible provider until reset; show model-level token consumption, costs, and remaining credits in the owner dashboard.
- **Specification:** added Section Q to `docs/owner-command-center.md` covering separate OpenAI, Gemini, and Anthropic/Claude accounting; other free-pool providers; input/output/other token categories; logical requests vs provider attempts; actual vs estimated cost; verified source/freshness; separate credit/balance semantics; filters, sorting, trends, exports, alerts, security, acceptance gates, and progress status.
- **Dependency:** provider catalog/adapters and exact free-model allowlists are being tracked in [PR #361](https://github.com/primusco20/nasrinAI/pull/361). Provider quota reset/failover, live billing/usage sources, credit balances, and dashboard runtime remain unimplemented/unverified until code and tests prove them.
- **Validation:** documentation-only. No runtime tests, provider API calls, account credits, secrets, schema changes, production environment changes, merge, or deployment performed by this entry. CI must rerun on new commits.
- **Next:** inspect actual usage writers, spend reservations, provider pricing/billing APIs, and migration definitions; implement server-side accounting and owner-secured endpoints with regression tests. Never fabricate balances or stop the whole eligible pool because one provider quota is exhausted.

## Proposed PR — Upgrade docs status cleanup (`docs/status-cleanup`)

- **Change:** documentation only. `docs/claude-code-handoff.md` backlog statuses now match merged PRs (#316, #317, #318, #319); `docs/nasrinai-slash-commands-attachments-composer-upgrade.md` states what is and is not implemented (client-side registry, not the database-backed one; paste trigger is composer height, not 2,000 characters); `docs/CLAUDE_MASTER_PLAN_SUMMARY.md` drops a duplicated section and records that migration 057 is live.
- **Evidence for 042:** read-only Supabase query on 2026-10-18 showed the `google_connections` primary key is `(tenant_id, user_id, service)`. No data was read and nothing was changed.
- **Validation:** `npm test` and `npm run check:secrets` run locally; CI pending. No app code, schema or settings changed.

## Proposed PR — Smart paste at 2,000 characters (`feature/smart-paste-2000`)

- **Owner request:** implement the upgrade in `docs/nasrinai-slash-commands-attachments-composer-upgrade.md`, section 4.
- **Change:** `public/paste.js` holds the rule; the paste handler in `public/app.js` uses it. One paste of 2,000 characters or fewer (Unicode code points) stays editable; 2,001 or more becomes a UTF-8 `pasted-text.txt` attachment (`pasted-text-2.txt` if the name is taken) with a notice such as "Long paste attached as pasted-text.txt (2,438 characters)." If the file cannot be added, the text is put into the message box instead, so nothing is lost. Only the pasted text is counted, never what is already typed. Images and files paste as before.
- **Behaviour change:** replaces the composer-height trigger from #296, as the spec requires.
- **Not changed:** the database-backed slash registry and attachment previews (sections 2 and 3); no schema, legal or settings change. The spec's status line is updated in PR #402.
- **Validation:** `npm test` 705 pass, 0 fail, 1 skipped; `npm run check:secrets` clean. Not yet checked on Safari iOS/iPadOS or a desktop browser.

## Proposed PR — Search and address basics (`feature/seo-basics`)

- **Owner request:** implement the small upgrades first (production-quality spec, PR #366).
- **Change:** branded 404 page (status 404, `noindex`) for browsers; `robots.txt`; `sitemap.xml`; description, canonical and share tags on the home, FAQ and legal pages; `.xml` served by the static server. Details and unverified items: `docs/seo.md`.
- **Not changed:** API behaviour, security headers, database, settings, legal text (no data handling changes).
- **Validation:** `npm test` 711 pass, 0 fail, 1 skipped; `npm run check:secrets` clean. Live 404 and domain behaviour not yet checked.

## Proposed PR — Performance baseline (`docs/performance-baseline`)

- **Owner request:** do the small upgrades first (PR #363 spec, first step: measure).
- **Change:** `docs/performance-baseline.md` with measured results and candidate improvements; `scripts/measure-page-load.mjs` to repeat the measurement (Node built-ins and a local Chromium only, not part of the app). No application, security-header, schema or settings change.
- **Validation:** script run locally (3 runs, fast and slow-phone settings); `npm test` and `npm run check:secrets` run before opening the PR. Lighthouse and live-site numbers are not included.

## Proposed PR — Fix unstyled FAQ and registry pages (`fix/faq-registry-styles`)

- **Finding:** `docs/seo.md` (PR #405) — inline styles are blocked by the page policy, so both pages rendered unstyled.
- **Change:** styles moved unchanged into `public/faq.css` and `public/registry.css`; the registry's `style=` attribute became the class `main-flush`. The security policy is unchanged.
- **Validation:** `npm test` 726 pass, 0 fail, 1 skipped; before/after screenshots of `/faq.html` rendered locally under the real policy in headless Chromium. Not checked on a real phone or on the live site.

## PR #435 merge note — conflict resolution (2026-10-19)

- `main` had already received newer versions of the audio-chunk and video-scene code and a stricter PDF page-count check, so on conflict `main`'s versions were kept. What this PR still adds: the clearer scene-selection comment, a test that OCR rejects missing page numbers, and a fix for two over-escaped line breaks (`'\\n\\n'`) that would have put the characters `\n\n` between transcript parts instead of a blank line (test added).
- Not run locally: the test suite (a half-installed package in this session); GitHub CI is the check of record.

## October 2026 documentation reconciliation (2026-10-20)

- Added [October 2026 Implementation Ledger](2026-10-implementation-ledger.md), grouping the current merged work by area and linking the main PRs. It separates merged code from documentation-only specifications and flags migration, OAuth, provider and live-device verification still required.
- Added [NasrinAI Video Studio Architecture](ai-video-studio-architecture.md), a proposal for a complete template-driven editor plus AI video generation. Proposed default: Shotstack Studio/Edit API, Runway generation adapter, provider-neutral project model and licensed provider templates plus NasrinAI originals; Creatomate remains a proof-of-concept comparator/optional adapter.
- These documents do not implement the Video Studio or claim that any pending provider, migration, CI run or production deployment is complete.

## NasrinAI Video Studio — initial frontend MVP (feature branch)

- Added `public/video-studio.html`, `public/video-studio.css`, and `public/video-studio.js`: responsive template gallery, prompt-to-video creation through the existing authenticated video API, timeline clip management, browser-local draft metadata, generated MP4 preview/download, and a desktop navigation link.
- Added `test/video-studio.test.js` to cover key UI controls, authenticated API wiring, strict-CSP external script use, and navigation preservation.
- Updated `docs/ai-video-studio-architecture.md` to distinguish the working MVP slice from the still-pending composed timeline renderer, cloud asset/project persistence, and provider-template catalog.
- **Not yet complete:** timeline edits do not re-render generated footage; uploads remain browser-session only; full MP4 timeline export and cross-device project sync are not implemented. Do not report the whole Video Studio as complete.
- **Validation:** regression tests were added but have not been executed in this remote documentation/feature-authoring session. Run `npm test` and review the preview deployment before merging.

- **Cross-surface handoff update:** added a Studio `Continue in chat` action and main-chat fragment handler. The project brief is validated, removed from the URL immediately, and prefilled for explicit user review/send. This shares project metadata and prompt context only; cloud project persistence and media transfer remain pending.

- **Dedicated Studio chat:** documented the new responsive Ask NasrinAI panel, its use of the existing `/v1/chat` API, bounded project-context injection, in-memory authenticated/guest token handling, test coverage, and release limitations. This adds contextual creative chat inside Studio; it does not yet provide shared cloud project persistence or guarantee reuse of main-chat history.

## Repository-wide change documentation policy (2026-10-20)

- **Owner requirement:** every commit and every pull request must be documented; documentation is part of the change, not optional follow-up work.
- Added `docs/change-documentation-policy.md` defining commit-level records, PR requirements, architecture/API/database/security documentation, test evidence, and honest reporting of incomplete checks.
- Added a pull request template with required change, risk, documentation, and validation sections.
- Added a GitHub Actions documentation gate that fails a PR when `docs/pr-change-log.md` is not changed. The template also requires commit-by-commit changelog coverage; reviewers must verify each implementation commit has a corresponding entry.
- **Enforcement boundary:** the PR gate can verify the changelog is part of the PR, but does not independently prove every commit has its own matching entry. Commit-level coverage remains a review requirement unless a future commit-aware check is added.
- **Validation:** files and workflow added to `feat/video-studio-mvp`; CI execution and workflow behavior have not yet been confirmed.

## Documentation policy enforcement files (2026-10-20)

- `docs/change-documentation-policy.md` defines mandatory commit/PR documentation, test evidence, deeper-document updates, and merge review requirements. The policy was clarified to account for GitHub's file-by-file commit workflow: record every generated commit SHA and purpose in the next changelog update before continuing.
- `.github/pull_request_template.md` adds required purpose, changes, changelog-per-commit, tests, security/data, deployment, and limitations checklists.
- `.github/workflows/documentation-gate.yml` checks that each PR changes `docs/pr-change-log.md`; it does not independently prove one-to-one commit coverage, so reviewers must check the PR's commit list against the log.
- **Policy setup commits:** `808ecc3c27da6c0c62e42631cad8db1af14f7a0f` — policy requirement added to the changelog; `0be28e07a5857a36ae962d577e9e7652701b0000` — policy document created; `c84e65480fc76a57b7c16903be031aed6fc32bac` — PR template created; `f326b020df2bbee89d08865d2818015ae51affa8` — changelog gate workflow created.
- **Validation:** source files committed to `feat/video-studio-mvp`. GitHub Actions execution and the full test suite are not yet confirmed.
- This changelog update records the enforcement setup and its follow-up policy clarification; do not treat the documentation gate as proof that every individual commit has a matching entry.

## Fix Vercel routing regression test (2026-10-20)

- **Failure found in CI:** `test/vercel.test.js`, test “API paths are sent to the function, with the original path passed along”. The test's rewrite helper ignored Vercel's host match condition and incorrectly treated the `studio.nasrinai.com` root rewrite as applying to the main `nasrinai.com` host. Actual failure: expected `null` for `/`, received `/video-studio.html`.
- **Fix:** commit `a3d56e8e29bf546dc4aacea0483dcdc55512b83e` updates the test helper to respect host-specific rewrite conditions and adds explicit assertions for both the main site root and the Studio host.
- **Production configuration:** unchanged. The Studio rewrite is intentional and remains scoped to `studio.nasrinai.com`; this was a test-model defect, not a routing change.
- **Validation:** the failing assertion is addressed in the regression test. CI has not yet rerun on the fix, so the suite is not yet confirmed passing.

### Follow-up correction to the Vercel test edit (2026-10-20)

- **Commit:** `42f0f64c58ebc39e7231ff0fbb7c1b8c7675907e`.
- The first test edit was malformed because the regular-expression line was truncated, causing a JavaScript `SyntaxError` before the test could execute. Replaced the complete `test/vercel.test.js` with a syntactically complete version, retaining all previous assertions and the new host-aware checks.
- The earlier behavioral failure and root cause remain as recorded above; this follow-up fixes the edit itself.
- **Validation:** new CI run is required to confirm the file parses and all tests pass; no pass is claimed yet.

### Video Studio custom-domain root routing fix (2026-10-20)

- **Commit:** `8ec576479be5c34f1281221854c1e9598fb46636` — `fix: redirect Studio host root to Video Studio`.
- **Observed issue:** after PR #470 merged, `https://studio.nasrinai.com/` still served the standard NasrinAI chat homepage, even though `/video-studio.html` returned the Video Studio page with HTTP 200.
- **Change:** replace the host-specific root rewrite with an explicit temporary redirect to `/video-studio.html` for `studio.nasrinai.com`; keep the rule host-scoped so the main `nasrinai.com` root is unchanged. OCC routing remains intact.
- **Validation:** live pre-fix checks reproduced the issue; this branch change has not yet been deployed or tested in CI. Verify Vercel build/production routing and run the regression suite before considering complete.
- **Security/data impact:** no database, auth, secret, storage, or API behavior changed.

### Studio root redirect regression coverage (2026-10-20)

- **Commit:** `03c4f44399b98cc1bb1985b6ffc4d9106ba1e83d` — `test: cover Studio root redirect`.
- Added a configuration regression test requiring an explicit temporary redirect from `/` to `/video-studio.html` only when the host is `studio.nasrinai.com`, and confirming the main root is not redirected to Studio.
- Updated API rewrite tests to validate that API paths remain routed to the function independently of host routing.
- **Validation:** test source updated; execution is pending CI because this connector session does not run the repository's Node test suite.

### Video Studio cloud project persistence foundation (2026-10-20)

- **Commit:** `743b1a6123b61150b80109b083fc1216afffc31f` — `feat: add server-only Video Studio project storage`.
- Added additive migration `051_video_studio_projects.sql` with tenant/user ownership, JSON document size/type constraints, update version, and owner/update index.
- RLS is enabled and browser roles have no table privileges; application access is intended through the server-side service role only.
- **Status:** schema foundation only. Authenticated CRUD APIs, frontend sync, migration execution, database tests, and deployment are not yet complete. Do not describe cloud persistence as usable until all are verified.

### Video Studio owner-scoped store operations (2026-10-20)

- **Commit:** `3990e67752ceb5feaceba9d9b25ec512e3a89c5f` — `feat: add owner-scoped Video Studio project store methods`.
- Added list/get/create/update/delete methods filtered by tenant and authenticated user; project document and metadata are returned as a bounded, server-owned record.
- Updates support an optional expected-version filter to detect stale writes.
- **Validation:** source edit is committed; CI and store tests are pending. No production migration was run.

### Video Studio cloud project API (2026-10-20)

- **Commit:** `95ad0ce427b75907da47b7959936df6c87494f46` — `feat: add authenticated Video Studio project API`.
- Added signed-in-user endpoints to list, create, read, update and delete Studio project documents. Each operation scopes by the verified caller's tenant and user; foreign/missing project IDs return not found.
- Server normalization restricts the persisted document to known fields, bounds clip counts and payload size, and rebuilds generated-video download paths from validated video IDs rather than trusting client URLs.
- **Validation:** route code committed; CI, authorization tests, migration execution, and deployment remain pending.

### Video Studio cloud project controls (2026-10-20)
- **Commit:** `20585ecef98e2f85aabb8ca138e399cf7ab9adaa` — `feat: add cloud project controls to Studio`.
- Added Save to cloud and Open project controls to the Studio project header.
- **Validation:** markup committed; mobile layout and end-to-end behavior need tests.

### Video Studio cloud sync frontend (2026-10-20)

- **Commit:** `7590f02514e4aa3ebaec5ded9573161467061a66` — `feat: sync Video Studio drafts with cloud projects`.
- Added authenticated cloud save/open flows, local draft fallback on cloud-save failure, and saved project ID/version tracking for subsequent updates.
- **Limitations:** uploaded local file bytes are not uploaded or synchronized; generated MP4 access remains subject to the existing owner-checked video route. Full end-to-end verification is pending.

### Video Studio cloud project regression coverage (2026-10-20)

- **Commit:** `642ef0c734a0e1a70c6e357ddb566e172eb2c604` — `test: cover Video Studio cloud project persistence`.
- Added static regression checks for cloud CRUD endpoints, ownership scoping, version handling, local fallback, and database security constraints.
- **Validation:** test file added; CI must execute it. These checks do not replace authenticated integration tests or a live database migration test.

### Video Studio persistence architecture checkpoint (2026-10-20)

- **Commit:** `c458c2333372d22590da7b4cae91332a76835f97` — `docs: record cloud project persistence checkpoint`.
- Updated the architecture document to describe the cloud schema/API/UI and explicitly list pending migration, CI, live save/reopen, cross-device, and rendering validation.
- **Validation:** documentation update only; production database schema has not been changed.

### Video Studio database permission test (2026-10-20)

- **Commit:** `c7527c2897c2027536a5f1e195c52fd39b79f231` — `test: enforce Video Studio project database permissions`.
- Added a migration-runner SQL test asserting RLS is enabled, anon/authenticated cannot directly access project records, and the server role has the CRUD grants required by the API.
- **Validation:** test is committed; the database test runner must execute it on a scratch PostgreSQL database. Production schema is unchanged.

### Video Studio cloud controls responsive layout (2026-10-20)

- **Commit:** `00c07379396d624ab891e5c36f5c7daa3e2ea6ed` — `style: fit cloud project controls in Studio header`.
- Added wrapping layout for the Save/Open controls to avoid forcing them into one fixed-width row on small screens.
- **Validation:** CSS committed; responsive browser testing remains pending.

### Video Studio cloud prompt preservation (2026-10-20)

- **Commit:** `956e8f2ecd6c180cbe7e3a0958f52f4a04023cf5` — `fix: preserve Studio prompt in cloud project`.
- Extended server-side document normalization to retain the bounded generation prompt, so the saved project model includes the scene brief as well as timeline metadata.
- **Validation:** source edit committed; CI pending.

### Video Studio prompt-sync follow-up (2026-10-20)

- **Commit:** `d552e3090a7563a45a2c86c8b004293409ccefea` — `fix: restore Studio prompt from cloud projects`.
- Follow-up attempt did not change the frontend file content (the content blob was unchanged); retained here for commit-level audit transparency. The actual frontend prompt save/restore change is in the next commit.
- **Validation:** no functional code change in this commit.

### Video Studio prompt save/restore fix (2026-10-20)

- **Commit:** `5553d653da6d6903ee2d27044549f2fc1b13d3b3` — `fix: preserve prompt when syncing Studio projects`.
- Persist the current prompt in the cloud project document and restore it when opening a cloud project.
- **Validation:** source edit committed; CI and live round-trip validation pending.

### Video Studio account-deletion cleanup (2026-10-20)

- **Commit:** `00ea728192d8b46a29be8e39e1b008d0a74d626a` — `fix: remove Studio cloud projects on account deletion`.
- Extended the existing server-side account deletion flow to delete the account's Video Studio cloud projects after the established user-data RPC succeeds.
- If migration 051 has not yet been applied, only a confirmed missing-table error is tolerated; other deletion errors still propagate rather than being silently ignored.
- **Validation:** code committed; account deletion tests and CI must verify behavior with and without migration 051.

### Video Studio cloud prompt round-trip correction (2026-10-20)

- **Commit:** `f1bc5d7040b200cd6c8ff910f9b221adeb89962c` — `fix: restore prompt when opening cloud Studio project`.
- Corrected the cloud-project hydration path so it restores the saved, bounded generation prompt into the Studio prompt field when a user opens a project.
- **Validation:** source change committed; regression test and CI confirmation pending.

### Video Studio cloud round-trip regression test (2026-10-20)

- **Commit:** `c77cc8f325117222f13eaec65975a15e4ef25a70` — `test: cover cloud Studio prompt round trip`.
- Added a regression test that asserts the bounded prompt is persisted in the cloud document and restored when opening a cloud project.
- **Validation:** test added; CI pending.

## 2026-10-20 — PR #474 conflict-safe renderer port

- **Branch:** `fix/video-studio-renderer-conflict` (based on current `main`, to avoid overwriting newer cloud-project prompt restoration changes).
- **Reason:** PR #474 reported `mergeable_state=dirty`; its HTML, CSS, JS, and architecture document diverged from current `main`. The conflict was not resolved by taking either side wholesale.
- **Commits:**
  - `a088ceec15688581f13bc7e4e282e9aae801b32b` — port renderer controls into current HTML while preserving main content.
  - `ba9512b1b719fb1965dbaaa6213e09b4e8196200` — add renderer styles.
  - `9d89145fb5c882e969d0c896f799a17437db406b` — port browser renderer code while retaining current cloud prompt restoration.
  - `4fccb9a6bf8e4c9e3deaf4a3cb3c45a8a19a9bc6` — add renderer regression tests from PR #474.
  - `1930103026330ffec7e584baffa25262c7b124ec` — document conflict-safe integration and remaining browser/media limitations.
- **Validation at this point:** files were transplanted by stable insertion points and current-main content was preserved; CI for this new branch has not yet completed. No browser/device playback test is claimed.
- **Known limitations:** Browser-dependent MediaRecorder export; MP4 only where supported, otherwise WebM; maximum 30 clips / 180 seconds; local upload bytes are not durable cloud media; manual export playback/audio synchronization remains required.

## 2026-10-20 — Video Studio renderer conflict resolved and merged

- **PR:** #475 — https://github.com/primusco20/nasrinAI/pull/475 (merged by squash).
- **Merge commit:** `a6584148ea78d34953494a661ca0c477de70b652`.
- **Original PR:** #474 closed as superseded; its conflicting branch was not merged.
- **CI evidence before merge:** [CI run 39331276914](https://github.com/primusco20/nasrinAI/actions/runs/39331276914) passed all jobs: test (798 passed, 0 failed, 1 skipped), database tests, and dependency audit. [Documentation gate 39331277058](https://github.com/primusco20/nasrinAI/actions/runs/39331277058) passed.
- **Conflict resolution:** renderer-only controls/styles/functions were ported onto current `main`; current cloud-project prompt restoration was preserved. No whole-file replacement from the stale branch was used.
- **Still not verified:** browser/device export playback, audio sync, mobile memory behavior, durable local-media cloud storage, and server-side rendering. The browser renderer is a limited client-side export feature, not a production render worker.

## PR #468 — ElevenLabs Video Studio conflict resolution

- Reconciled the ElevenLabs integration with the latest `main` branch (`aa27d8a9f8db5ea48262764c525a0b457d8f2b25`) while preserving the newer cloud-project editor and storage changes.
- Restored the Video Studio audio generation handlers and audio-specific styles alongside the current editor UI.
- Local validation: `npm test` — 822 passed, 0 failed, 1 skipped; `npm run check:secrets` — no secrets found in 587 files; JavaScript syntax checks passed; `git diff --check` passed.
- Deployed Studio/provider/export smoke testing and remaining release gates are still pending.

## PR #483 — Video Studio reference-matched workspace (2026-10-20)

- Restyled the Video Studio toward the supplied dark professional editor reference, including compact top navigation, media library, preview stage, properties inspector, timeline, and export section.
- Kept creation, timeline, and export sections available in one page; added responsive layouts, reduced-motion support, visible focus states, and corrected hidden-panel behavior.
- Added drag-and-drop clip reordering alongside existing move up/down and edit controls.
- Added Undo/Redo toolbar controls and Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, and Ctrl/Cmd+Y shortcuts for supported clip-list edits (add, reorder, property change, remove, clear). History is session-local and capped at 60 edits.
- Retained truthful browser-renderer format detection; do not claim universal MP4 output.
- **Not yet implemented:** a true multitrack timeline/compositor, clip-edge trim handles, transitions, keyframes, advanced effects, and dependable server-side MP4 rendering. These remain separate engineering phases.

## PR #483 — Multitrack editing and composite preview (2026-10-20)

- Added Video, Overlay, Text, and Audio timeline lanes with saved timeline positions and clip duration.
- Added draggable trim edges, source in-point and timeline position fields, split clip, and Add caption.
- Added per-clip filter, transition, opacity, audio gain, and opacity/scale keyframes; these properties persist in local drafts and cloud project documents.
- Added synchronized canvas preview playback for overlapping visual clips and audio/video media.
- Replaced sequential-only browser export with a timeline-clock compositor for overlapping visual tracks, caption overlays, basic transitions/filters, opacity/scale keyframes, and audio mixing.
- Added test/video-studio-multitrack.test.js and updated renderer regression assertions to cover the new implementation and resource limits.
- **Release gates:** guaranteed/server-side MP4 rendering is not implemented; browser export emits only the actual supported MIME type (MP4 or WebM). Real iOS Safari, tablet, and desktop end-to-end playback/export QA is still required. Browser export remains capped at 40 clips and 180 seconds.

## PR #484 — Video Studio in NasrinAI Space (2026-10-20)

- Added a Video Studio tile to the NasrinAI Space app grid and wired it to open `/video-studio.html`.
- Added a Studio shortcut to the navigation drawer and replaced the desktop rail's generic video icon/label with the supplied NasrinAI Video Studio logo and concise Studio label.
- Added the supplied SVG under `public/space-logos/nasrinai-video-studio.svg` and made the inline navigation mark adapt its pause line to the selected light/dark theme while preserving the pastel-orange play mark.
- Added regression assertions for Space navigation and the adaptive logo mark.

## Remove standalone Research and Your chats navigation (`ui/remove-research-and-chats-nav`)

- Remove the separate Research and Your chats navigation rows from the desktop rail and mobile drawer while preserving chat search, recent-chat access, the Research workspace implementation, and the existing header history control.
- Remove obsolete event bindings and update navigation regression tests to assert the simplified navigation rather than requiring the deleted controls.
- **Validation:** GitHub Actions initially identified stale assertions in desktop navigation, iOS-style icon, Research UI, and Video Studio tests; those expectations are being aligned with the requested navigation change. CI must pass before merge.

## PR #487 — Comprehensive production audit remediation plan (2026-10-20)

- **Commit:** `2002a3cbf44701093c8f786fce251ecf6f98f54a` — `docs: add comprehensive production audit remediation plan`.
- Added `docs/audits/NASRINAI_COMPREHENSIVE_AUDIT_REMEDIATION_2026-10-20.md`, documenting observed audit findings, risk areas, phased remediation, acceptance criteria, validation requirements, and restrictions on production changes.
- **Scope/impact:** documentation only; no application runtime code, database schema/data, credentials, environment settings, merge, or deployment changed by this commit.
- **Validation:** GitHub Documentation Gate initially failed because this PR did not include `docs/pr-change-log.md`. This changelog entry is the corrective follow-up; the gate must rerun to confirm it passes. No other test results are claimed here.
- **Limitations:** audit findings must be revalidated against current repository, CI, Supabase, and Vercel state before implementation. No vulnerabilities are represented as exploited without evidence.

## PR #488 — Persistent chat attachments and previews (2026-10-20)

- Persist stable attachment references with signed-in chat messages using the existing private sent-file storage and authenticated owner-checked read route.
- Restore attachment cards from chat history, add tap-to-preview full-screen lightbox for images, and open/download controls for other supported files.
- Add storage regression coverage for stable attachment IDs and cross-user denial.
- **Validation:** CI is running; iPhone Safari end-to-end verification remains required before merge or deployment. Guest attachment persistence is not expanded in this change.

## PR #489 — Multi-provider AI routing and free-model failover (2026-10-20)

- **Commits:** 
  - `daca5842c66744d6ee804352096aee838ff410fe` — enable multi-provider AI routing and failover configuration.
  - `0590635904b82f2a9c3ff939f73f93838f6f034a` — register configured provider adapters together.
  - `f44bf9ed64e82854da14586c782891dc39278303` — document provider keys and fallback configuration.
  - `d97dd9b073f771c40bd55fe12187b820b11a62b7` — select provider-compatible default models.
  - `f2e191e70dbe48ffa5017b8e5606aef075b9af22` — add tests for multi-provider registration and fallback settings.
  - `debeac934d432feafbc008dc9b8dba2f2426e9ad` — preserve Gemini-only operation when OpenAI is disabled.
  - `da0a6c2cbbae6597df557e632e682492536ac514` — include optional local models in auto mode.
- **Scope:** add `AI_PROVIDER=gemini` and `AI_PROVIDER=claude` options; make `AI_PROVIDER=auto` register every configured first-party provider (Gemini, OpenAI, Anthropic) with local models optional; include configured Anthropic and allowlisted free-model adapters in automatic failover; update `.env.example` and `test/ai.test.js`.
- **Configuration:** set `AI_PROVIDER=auto`, `AI_FALLBACK=auto`, and add provider credentials as server-only Vercel environment variables. Free fallback requires configured free-provider adapters/models and explicit free-model allowlists; this PR does not grant free API quota or guarantee that a provider's free tier is available.
- **Validation:** automated tests were added but have not been run locally. GitHub CI is pending; the documentation gate initially failed because this entry was missing and must rerun after this commit. Do not merge or deploy until CI and review pass.

- **Follow-up commit:** `59d6143fc0b1323523bdd9f7e32e5899172aea02` — preserve the established rule that Claude is not a default general-routing candidate while keeping it in the automatic failover pool; require at least one external provider key for `AI_PROVIDER=auto` (local-only deployments should use `AI_PROVIDER=local`).

- **Follow-up commit:** `7d4591015663f0fd6661867297468bef87e4121e` — ensure explicit `AI_PROVIDER=claude` has a compatible level-1 route while keeping Claude out of default general routing in `auto` mode.

## PR #489 follow-up — Groq provider (2026-10-20)

- **Commits:** `210970e48429c2e97c19e11136f0110162ae466a` (Groq server-only environment examples) and `79d530f18c157a41eff743321df09deec68af390` (registration and fallback regression test).
- **Scope:** use the existing Groq OpenAI-compatible catalog adapter at `https://api.groq.com/openai/v1`. Configure `GROQ_API_KEY`, `GROQ_MODEL`, and `GROQ_FREE_MODELS` in Vercel. Groq participates in automatic fallback only for explicitly allowlisted free models; configured paid models must not be treated as free.
- **Validation:** CI must pass after these commits before merging. Groq live API connectivity is not claimed without a real key and deployment smoke test.

- **Free-tier-only decision:** keep the example Groq model and `GROQ_FREE_MODELS` allowlist pinned to `openai/gpt-oss-20b`; do not select Llama models unless Groq later lists them in the Free Plan Limits for this account. Free-plan limits are enforced by Groq and may produce rate-limit errors; NasrinAI must not automatically upgrade to paid usage.

## PR #489 follow-up — Emergency-only free-tier fallback (2026-10-20)

- **Routing policy:** paid/general-purpose providers remain the normal route. Configured free-tier providers such as Groq are excluded from default cost-aware routing levels and are only considered after configured paid fallback providers fail with eligible errors.
- **Groq model:** keep `openai/gpt-oss-20b` explicitly allowlisted through `GROQ_FREE_MODELS`; this allowlist is a routing guard, not proof that the provider account is on a free billing plan.
- **Validation:** regression tests assert Groq is registered for failover, ordered after paid providers, and absent from normal routing levels. CI must pass before merge; no live billing-plan guarantee is possible from the inference API alone.

## PR #491 — OpenRouter multimodal quality and security (2026-10-21)

- Add a dedicated OpenRouter video adapter for the existing video-job workflow.
- Gate video activation on an API key, exact model ID, and explicit positive per-second cost estimate; cap unverified single-shot video generation at 8 seconds and reject unsupported extension.
- Add regression coverage for video creation, duration enforcement, configured cost, and unsupported extension.
- Add OpenRouter GPT Image 2 / GPT Image 2.5 Flare / Sunburst allowlisting and image quality propagation.
- Release status: draft only. CI, provider-specific pricing and capability checks, task-policy routing, and end-to-end tests are required before merge or production enablement.

- Follow-up: wired the policy's classified task into the OpenRouter text adapter; exact models are checked against live output modality and tool support, external data collection is denied, attachments fail closed on the text adapter, and structured decisions are kept separate from ordinary chat.

- Further hardening: preflight OpenRouter image/video model capabilities and live pricing before paid generation; reconcile OpenRouter image spend with provider-reported `usage.cost`; video SKU pricing is checked against the configured conservative per-second estimate.

## PR #493 — Mobile reply actions and details popover (2026-10-21)

- Compact reply action spacing and prevent the Sources control label from collapsing vertically on narrow mobile screens.
- Position the reply-details preview beneath the ellipsis trigger, constrain it to the viewport, and allow scrolling on small screens.
- Dismiss the preview on outside click/tap or Escape; expose popover state with `aria-expanded` and `aria-controls`.
- Validation: CI and an iPhone-width visual check must pass before merge or deployment.

## OpenRouter ScaleDown Extract pricing and extraction capability (2026-10-21)

- Added exact model ID `scaledown/extract` to `config/model-prices.json` at $0.04 per 1M input tokens, $0 per 1M output tokens, and matching cached-input rate.
- Intended for description-driven extraction from text, images, and files/PDFs; do not use as a general chat/research fallback. It does not support tool calling or enforced structured outputs and requires extraction-specific provider options to describe requested fields.
- This fixes missing local pricing metadata for this model only. Other unpriced selected models must still be diagnosed against the exact runtime model ID; unknown pricing remains fail-closed.
- Source: OpenRouter model page https://openrouter.ai/scaledown/extract
- Validation required: price-registry tests and CI; authenticated Preview smoke test before production use.

## Retry button overlapping resources fix (2026-10-21)

- Make error messages wrap safely on narrow screens and force Retry onto its own row below message/resource links, with a separate tappable area.
- Preserve readable, wrapping source/resource links and mobile-friendly retry height.
- Rebase the fix on current `main` to avoid the CSS conflict from PR #496; validate CI and iPhone-width layout before merge/deploy.

## Reply details frosted-glass styling (2026-10-21)

- Restyle the existing reply metadata panel as a dark translucent, blurred glass surface with a soft highlight edge, deep shadow, and large rounded corners inspired by the supplied reference.
- Improve label/value hierarchy, spacing, legibility, and mobile sizing while preserving all existing metadata and behavior; no reference screenshot text or actions are copied.
- Validate CSS/preview at mobile widths and confirm the panel remains inside the viewport before merge/deploy.

## Compact adaptive reply details refinement (2026-10-21)

- Reduce reply details typography and panel width/height; set horizontal padding to 15px and border thickness to 0.2px.
- Reduce frosted background opacity and use light/dark system theme-aware colors with readable labels and values.
- Add small inline SVG icons for date/time, duration, and token metadata without copying reference content or adding an icon dependency.
- Validate JS syntax, CSS, CI, and light/dark mobile Preview before merge/deployment.

## Reply details theme and dismissal behavior (2026-10-21)

- Darken the frosted panel and blend it with the active light/dark theme.
- Keep only one details panel open; opening another closes the previous one.- Dismiss on outside touch/click, typing, Escape, or mobile scrolling; on desktop, reposition the panel to follow its trigger while scrolling and close it when its trigger leaves the viewport.
- Swap the reply-details three-dot control with the Save-to-Library/bookmark action when that action is available.

## YouTube-first video discovery routing (2026-10-21)

- Route clear video-discovery requests (including latest/named creator videos) through the existing server-side YouTube search/embed path before AI model selection, so missing general-model pricing cannot block public video retrieval.
- Keep video-generation prompts and requests needing explanation/summarization on existing routes; preserve tier-aware fail-closed pricing for actual AI calls.
- Allow discovery requests even when general AI routing is unavailable, while preserving server-side API keys, session scope, rate limiting, embeddability and regional checks, plus a safe fallback search link.
- Add regression tests for discovery intent and generation/explanation exclusions.
- Validation required: focused tests, full `npm test`, and Preview smoke test with configured `YOUTUBE_DATA_API_KEY`; no production deployment until checks pass.

## YouTube inline playback fix (2026-10-21)

- Use YouTube's privacy-enhanced `youtube-nocookie.com/embed/` host for the inline iframe after server-side embeddability and regional-availability checks.
- Preserve the current YouTube-first intent routing and validated video IDs; keep video generation and explanation requests on their existing AI routes.
- Add regression assertions for the privacy-enhanced embed URL. Verify CI and iPhone Preview playback before merging.

## Interaction token estimates and multimodal image preparation (2026-10-21)

- Prefer provider-reported input/output token counts when available; when unavailable, return a clearly marked word-based estimate for the current user message and assistant reply.
- Label estimated values with `≈` and `estimated` in reply details; do not present them as model-specific or authoritative billing counts.
- Add `tokenizeText`/`estimateTextTokenCount` and `prepareImageForMultimodal` utilities for common raster image types with a 20 MiB default limit.
- Add regression tests for token normalization, image payload preparation, and rejection of unsupported, empty, or oversized images.

## Reply details visibility and source wave animations (2026-10-21)

- Explicitly position the reply-details popover within the viewport on mobile Safari.
- Animate the three-dot control and source badges/label from left to right when tapped.
- Respect `prefers-reduced-motion` and add regression coverage for panel positioning and animation hooks.

## Reply details frosted glass and synchronized source animation (2026-10-21)

- Make the reply-details panel 85% transparent with stronger frosted-glass blur.
- Improve label and value contrast for dark and light themes.
- Reuse the exact reply-dot wave keyframes, duration, easing, and stagger for the Sources control.
- Add regression tests for transparency, readability, and matching animation timing.

## Reply-details glass refinement (2026-10-21)

- Use 10% background opacity for a more transparent, strongly frosted-glass reply-details panel.
- Set a 0.5px border and 10px vertical / 15px horizontal margins.
- Use regular font weight for all detail labels and values, including date/time, completion time, and token counts.
- Preserve readable theme-aware foreground colors and add regression coverage.

## NasrinAI skills catalog and user knowledge base (2026-10-21)

- Add a full professional skills catalog covering 26 skill groups and a structured JSON knowledge base with 644 skill entries.
- Document the four intended intelligence tiers, multimodal capability groups, system-level orchestration responsibilities, retrieval guidance, and professional boundaries.
- Link the new documentation and knowledge base from the existing README without replacing its current content.
- Mark catalog entries as `needs_verification`; do not claim every listed skill is live or verified. Runtime integration and implementation audit remain separate follow-up work.
- Validation: JSON parses successfully and contains 644 skill entries. No application tests were run because this change adds documentation and a static knowledge file only.

## Reply-details glass, label color, and padding refinement (2026-10-21)

- Increase transparency to 6% background opacity and strengthen the frosted glass blur.
- Render detail labels such as Date & time, Time to complete, Input tokens, Output tokens, and Total tokens in gray in both themes.
- Set panel padding to 10px on all sides while preserving the existing outer margins and regular-weight text.
- Add regression coverage for the glass, labels, and spacing.

## Reply panel glass and spacing refinement (2026-10-21)

- Keep 6% background opacity while reducing blur to 18px and saturation to 120% for a lighter glass appearance, especially in dark mode.
- Use neutral gray labels in both themes for date/time, completion time, and token counts.
- Set internal padding to 10px vertically and 20px horizontally.
- Preserve regular-weight typography and the subtle 0.5px border.

## YouTube send and inline playback context fix (2026-10-21)

- Keep the composer Send button actionable when a user has typed text; report AI availability failures in the conversation instead of silently dropping a submission.
- Preserve YouTube/video intent for affirmative follow-ups such as "Yes" when the generated answer contains the requested YouTube/video context, so inline video results are attached to the relevant reply rather than searching for the literal confirmation.
- Add regression tests for affirmative follow-up context and composer send behavior.
- Continue to render only server-verified, embeddable YouTube results in the inline player; direct YouTube search remains a fallback when no eligible embedded results are available.

## PR — Resolve reply-panel styling conflict and animate “Sources” letter-by-letter (2026-10-21)

- Rebased the intended reply-panel glass tuning on the current `main` contents to avoid carrying stale conflicting CSS.
- Keep the requested 5px backdrop blur and 50% saturation, preserving the existing glass opacity, border, spacing, and theme-aware labels.
- Animate the “Sources” word in a left-to-right wave, one character at a time, after the source badges; respect reduced-motion preferences.
- Add regression coverage for each letter delay and the final backdrop filter.

## PR #514 — Fix SmartChat guest-session send retry (2026-10-21)

- Retry guest-session initialization when the initial request fails, rather than silently ignoring Send when no session token is available.
- Show a connecting/thinking state, disable duplicate submissions while a request is active, and restore controls after success or failure.
- Preserve the submitted message in the input after a failure so the user can retry without retyping.
- Validation: GitHub CI is running; live widget/deployment smoke test remains pending.

## PR #515 — Premium themes and Galaxy solar welcome scene (2026-10-21)

- Expand the theme picker with Rose Quartz, Ocean, Forest, Sunset, and Midnight while preserving the existing Mono, Orange, Charcoal, and Galaxy palette keys and local theme persistence.
- Refine palette-specific light, dark, and system-dark tokens; keep Orange's page background neutral with pastel-orange actions and give Galaxy a subtle celestial background.
- Add a Galaxy-only welcome animation with floating planets and a delayed sun reveal; trigger Nasrin's concerned expression during the scene, then clean up when leaving the welcome state or changing themes.
- Respect reduced-motion preferences and keep the animation out of active chats; add regression tests for palette tokens, persistence, welcome-state isolation, and animation hooks.
- **Validation:** GitHub CI passed for the current PR head. The Documentation Gate failed because this changelog file was not included in the PR diff; this entry addresses that gate condition. Vercel preview status is successful. Recheck the Documentation Gate after this commit; browser/iPhone visual verification remains pending.

## Top navigation ultra-transparent glass refinement (2026-10-21)

- Reduce the top navigation tint to 5% opacity, apply an 8px backdrop blur with neutral saturation, and fade the tint to transparent over the final 5px.
- Keep navigation icons and text crisp while allowing the underlying page to remain visible through the glass surface.
- Validation: CI and visual verification remain pending; confirm the effect on iPhone Safari in light and dark themes.

## Top navigation glass adjustment (2026-10-21)

- Reduce the top navigation tint to 3% opacity and backdrop blur to 3px.
- Preserve the 5px gradient fade at the lower edge, with neutral saturation so content behind the bar remains clear.
- Validation: pending PR checks and production visual verification.

## PR #517 — SmartChat knowledge isolation and capability-based routing (2026-10-21)

- Document tenant-isolated knowledge as the factual source of truth, evidence-first answers, and no guessing when visitor-visible knowledge is insufficient.
- Specify provider use only for enabled capabilities that require interpretation or synthesis; require configured integrations, tenant authorization, validated arguments, and verified results for external actions.
- Record investigation steps for the observed knowledge-write 403 and guest-session/chat errors without weakening origin validation, tenant isolation, or rate limits.
- **Validation:** the initial Documentation Gate failed because `docs/pr-change-log.md` was missing from the PR diff; this entry addresses that gate. CI passed for the PR head. Production behavior and live end-to-end SmartChat remain unverified.

## PR #518 — Live OpenRouter pricing verification and safe failover (2026-10-22)

- Replace the static OpenRouter model-price snapshot with exact model IDs and input/output/cache rates from the official live catalog before smart routing.
- Convert USD-per-token catalog prices to the backend's USD-per-1M-token units; omit models with missing, empty, or invalid required prices and preserve verified zero-cost entries.
- Clear OpenRouter prices when catalog verification fails, prohibit free-model allowlists from bypassing verification, and skip unpriced models during internal provider failover.
- Add regression tests for live-price conversion, missing/empty/invalid pricing, zero-cost models, and removal of stale static OpenRouter prices.
- Implementation commits: `4aaa160` (share pricing preflight), `af626d4` (skip unpriced failover), `8e8caf0` (failover regression), `76b07b3` (live catalog conversion), `a4732be` (refresh before routing), `9b6b576` (runtime catalog refresh), `425e65e` (price verification tests), `b0d6b7a` (no free-list bypass), `f4c8ef4` (reject empty price fields), `df80f51` (empty-price regression), and `dc0c4db` (initial changelog entry).
- **Validation:** Vercel status passed on the prior implementation commit. Latest CI and Documentation Gate checks need to finish; full test results and production behavior remain pending.

## PR #520 — OpenRouter-primary routing (2026-10-22)

- Add `AI_PROVIDER=openrouter` as an explicit primary-provider mode that requires `OPENROUTER_API_KEY`.
- Route all four normal chat tiers and all five smart-routing levels through exact OpenRouter model IDs; no direct-provider fallback is enabled in this mode.
- Preserve the existing policy checks, live OpenRouter model catalog verification, privacy redaction, budget reservation, and provider-reported billing.
- Add regression coverage asserting every tier and smart-routing level uses OpenRouter and that the provider registry contains only OpenRouter.
- This mode applies to normal text-model inference. Dedicated integrations such as YouTube Data API search and platform-specific media/voice endpoints remain separately configured capabilities; they are not silently converted into chat completions.
- **Validation:** CI must pass on the final PR head. Production deployment and live-provider verification remain pending.

## PRs #522–#523 — OpenRouter fallback and provider-owned chat billing (2026-10-22)

- In `AI_PROVIDER=auto`, append OpenRouter as the final eligible chat-provider fallback when configured earlier providers cannot answer; keep provider capability, privacy, and retry checks in force.
- Remove local USD price metadata as a prerequisite for selecting and calling configured chat models. Provider accounts own billing; provider-reported costs remain authoritative, with local estimates used only for fallback telemetry where necessary.
- Local USD budget/price snapshots no longer downgrade or block chat routing. Token reservations/limits and hourly anti-abuse limits remain separate controls.
- **Validation:** PR #522's CI unit tests passed; the Documentation Gate failed because this changelog was absent from the diff. PR #523's follow-up updates legacy tests that still expected local USD budget downgrades and price-based safe-model substitution. Re-run CI and Documentation Gate before merge. No production environment variables or secrets were changed.

## PR #524 — Rebase provider-owned pricing changes after #522 (2026-10-22)

- Reapply the provider-owned billing changes on top of current `main`, which already contains the OpenRouter auto-fallback merge from PR #522.
- Preserve the behavior that local USD price snapshots and spend lookups do not block configured model routing; keep capability, privacy, retry, authentication, and token-usage controls.
- Replace stale conflicted PR #523 with this main-based branch so the change can be reviewed against the latest mainline.
- **Validation:** CI is pending. No production secrets, environment variables, or deployment settings changed.

## PR #525 — Reply details panel layering and composer clearance (2026-10-22)

- Set `.reply-details-panel` to `position: absolute` and `z-index: 1000` so it layers above conversation content.
- Constrain the panel's maximum height using the chat dock height and device safe area, while retaining scrolling so it can stay clear of the composer.
- Validation: CI passed on the previous head; re-run the Documentation Gate and verify mobile positioning before merge.

## Reply details panel mobile layering follow-up (2026-10-22)

- Keep the reply details panel in a body-level fixed layer with `z-index: 1000` while open, preventing reply-row stacking contexts from covering it.
- Reposition the panel during scrolling and viewport resizing instead of automatically dismissing it on mobile; continue reserving space above the composer.
- Add regression assertions for portal layering, mobile scroll behavior, resize handling, and fixed positioning.
- Validation: automated CI and iPhone preview checks pending.

## Always-visible tiers and OpenRouter-first intent routing (2026-10-22)

- Keep Quick, Pro, Max, and Ultra in `/v1/models` even when a provider's model-list endpoint omits a configured model or a provider temporarily fails; locked tiers remain visible with sign-in/plan metadata and are still enforced server-side.
- Stop using provider model-list discovery to hide tiers and stop marking a tier unavailable in the UI after a provider refusal; provider errors belong to router failover.
- In auto mode, choose OpenRouter models as the default per-tier targets and first candidate at every intent-routing level, including custom route-level configurations. Fall back to other configured providers if OpenRouter is unavailable.
- Add regression coverage for persistent tier visibility and OpenRouter-first routing/failover.
- Validation: CI pending.

## Unified platform engineering contract (2026-10-23)

- Define the engineering scope across Chat, Code, Video Studio, and shared platform services; Video Studio is not the only surface covered by the quality bar.
- Specify shared AI orchestration order, OpenRouter-first routing when enabled, privacy/tier/quota gates, safe fallback behavior, and separation of dedicated integrations from model inference.
- Set implementation and acceptance standards for Chat, Code, Studio render jobs, API validation, Supabase ownership/RLS, mobile accessibility, environment variables, migrations, and honest verification reporting.
- Update `CLAUDE.md` and `README.md` to point all future feature work at the shared contract.
- **Validation:** documentation-only change. Automated tests, secret scan, CI, Preview, and production behavior have not been run or verified for this change yet.

## Intent-aware interactive chat visualizations (2026-10-23)

- Add a chart widget selected by user intent and data shape, with bar, line, area, donut, and data-table views.
- Let users switch chart type and standard, compact, or editorial presentation in the chat without another model call.
- Validate chart categories and numeric series, constrain payload size, build output from safe DOM/SVG nodes, and display source/notes when provided.
- Instruct NasrinAI to use verified, user-supplied, retrieved, or explicitly calculated values and never fabricate data; add prompt regression coverage.
- **Validation:** CI is running; production deployment and live-browser behavior have not been verified.

## Owner Command Center security and telemetry foundation (2026-10-23)

- Added protected owner-console routing before public static serving, Vercel rewrites for owner paths, and a dedicated signed 10-minute HttpOnly/SameSite=Strict session.
- Added server-only exact verified email and normalized IPv4/IPv6 allowlists via `OWNER_ALLOWED_EMAILS`, `OWNER_ALLOWED_IPS`, and `OWNER_SESSION_SECRET`; missing or malformed settings fail closed without breaking the public site.
- Added trusted IP validation, the shared IP rate limiter, generic no-store 404 responses, and sign-out cookie clearing.
- Added a premium responsive read-only console with ten navigation areas and explicit unavailable states. The app entry appears only after a successful server bootstrap.
- Migration 057 adds aggregate usage/automation summaries, Auth account-record/sign-in aggregates without identifiers, Pro/Max/Ultra paid plan-entitlement counts (not revenue), and an RLS-protected owner-action audit trail. Audit rows store one-way IP hashes, not raw addresses; summaries do not expose prompts, workflow payloads, or actor IDs.
- Added fixed-window aggregate usage CSV export with formula-injection protection. Session issuance and export fail closed if their audit event cannot be recorded.
- Added config, route, session, telemetry, CSV, Vercel rewrite, and SQL permission regression tests.
- **Not yet complete:** registered-account/retention, Vercel release telemetry, platform-wide security events, settled billing/revenue reconciliation, incidents/alerts, and privileged controls.
- **Production boundary:** migration 057 and Vercel environment variables have not been applied/changed. Do not enable production owner access until migration and permission checks pass. No merge or deployment has been performed.
- **Validation:** production module/frontend syntax checks passed. Full test suite, database tests, secret scan, GitGuardian, and desktop/iPhone preview inspection remain unconfirmed. Vercel preview was canceled by the project's ignored-build step.

## Owner Command Center — Phase 3 operational alerts (PR #545)

- **Change:** add a server-only alert outbox and a five-minute CRON_SECRET-protected monitor for AI failure spikes, automation failure spikes, and stale automation. Optional Slack/Discord delivery uses strict HTTPS webhook host/path validation, rejects redirects, and stores only fixed-category summaries. Retries use leases, bounded backoff, and an eight-attempt cap.
- **Security:** browser roles cannot read or claim outbox records; alert RPCs are service-role-only. No prompts, email addresses, workflow payloads, raw IP addresses, webhook responses, or credentials are included in alerts.
- **Migration:** 059 (migration 058 is already used by the Owner Console Auth audit feature). Apply 057, 058, then 059 in order after review.
- **Validation:** CI is running on the draft PR. Production migration, webhook configuration, alert delivery, settlement reconciliation, and privileged controls are not yet verified.

## PR #546 — Owner Command Center bootstrap retry fix (2026-10-23)

- Fix the frontend bootstrap cache so a failed owner-session request does not suppress retries for eight minutes; only cache a successful `204` response and use a short retry cooldown after failures.
- Refresh the signed-in access token and repeat the server-side bootstrap before opening the protected Owner Command Center. Keep the owner entry hidden unless the owner host confirms session creation.
- Security impact: no change to the server-side email/IP allowlists, HttpOnly owner-session cookie, or generic 404 behavior. No secrets or allowlist values are added to source control.
- **Validation:** GitHub Actions CI passed for commit `1627d05a1e6509b9d15910ba2bf122a321bc2fea`. Documentation Gate initially failed because this required changelog file was absent from the PR diff; this entry is the remediation. Recheck the gate after this commit. Production deployment and owner-session end-to-end verification remain pending.

## Continuous conversation memory — PR #547 (2026-10-23)

- **Purpose:** make NasrinAI continue naturally across existing chats and new chats while keeping the user's persistent memory current.
- **Behavior:** retrieve relevant excerpts from the signed-in user's own recent chats for ordinary topic prompts; use a bounded recent-chat digest for continuation phrases such as “Continue”, “Carry on”, and “Pick up where we left off”; preserve the selected chat's own stored history as the primary context.
- **Memory:** when Memory is enabled, consolidate only conservative, durable first-person facts/preferences from the user's own message. Exact duplicates are skipped; only near-duplicate notes may be replaced. Explicit “remember that…” actions continue to require user confirmation. Memory-off, secret-like, deletion/forgetting requests, guests, assistant text, and retrieved chat content are not automatic memory sources.
- **Security and cost:** cross-chat recall remains signed-in-user-only and tenant/actor scoped; retrieval is bounded to 50 recent conversations and 25 messages per conversation, with a capped context excerpt. No schema migration or new environment variable is required.
- **Tests added:** implicit topic recall, temporal recall, multiple continuation phrasings, Memory opt-in, durable fact capture, duplicate handling, secret filtering, near-duplicate consolidation, and confirmation safeguards. The full test suite and database CI are running; results must be recorded after completion.
- **Commit-by-commit coverage:** 508fc1a51ad4401a300917a75be0e6d0f879b1ea (implicit recall); 3cc8849ae8dab3df49a52137f0bef8e1d88897c4 (continuation intent); 7dbfd95a0bad90ea8176156d432b80c025c0770a (recall regression tests); 00ab23bf7a7263470f9ae80e910523ba6e83510b (initial intent matcher fix); 940ccc3a9d86299fbe914b1ece2be4466295c3d0 (regex boundary fix); 18b52c5914cddff5ba8be0a145157eb993efe579 (memory consolidation service); db3dd21293f35c252d478a7e3de73b4883720a77 (chat persistence integration); b08ce521a886f1829f7ead8dcdf5961f3a103a2d (memory unit tests); 3506bd4f4afd94b8b7624e8305b139845cf25161 (preserve explicit confirmation); 0ab769ed899816363314f7c57d3027ba0a9ea727 (confirmation guard); 31a29c5bed113a396f3d4560565e0a74b12cc61e (regex correction); 6d4f1cee7ceb99f7aa0d9651ab3b7976a26d40c0 (confirmation regression test); f8790c070175064ad6dd49c341219483ac89c542 (stricter extraction); 422e2f65b18456147c4b840f4b0e26a8b7513422 (bounded history reads); da9767837ad0fd73eed137b93de564ef8d30b18c (natural continuation stopwords); 7842aa93daaf912348233c6cadd5f5c871a6c448 (continuation phrase tests).
- **Validation:** Vercel preview status succeeded on implementation commits. Dependency audit passed for CI run 39922830525; test and database jobs were in progress when this entry was authored. No production deployment or merge is claimed.
- **Rollback:** revert PR #547 if post-merge regressions occur; no database rollback is needed because this change adds no migration.

### PR #547 follow-up fixes and validation (2026-10-23)

- 844a20d866f11f746c44dcf843c83d534e02310a: do not inject a “no matching chats” notice into unrelated ordinary prompts.
- 2ba8b4b2a595edfd662c21268b182c9b63b1c56b: score cross-chat recall by exact words instead of substring matches, reducing false-positive retrieval.
- e8ddd0a1081b26da7f2d5a6b9ba4b7c0de666c61: update cache regression coverage to require bypass when private prior-chat context is retrieved.
- 395a5c8f4d33a144656db42791b45801b2acd1e0: verify deleted memory against an unrelated future prompt, since saved conversation history remains separately available for relevant recall.
- 13c7ef6ae145ba9fbe9bed45cc5cc43a30d889ff: replace a realistic-looking API key test fixture with a redacted placeholder after the secret scanner correctly flagged the fixture.
- fb9ba526706557758309bbc02d36501884c0906e: add the required PR changelog and commit coverage.
- **Validation history:** the 395a5c8f4d run passed 969 tests with zero failures, but the secret scan correctly rejected a realistic-looking key in the test fixture. The fixture was redacted in 13c7ef6ae145ba9fbe9bed45cc5cc43a30d889ff; the resulting CI run is pending at time of this entry. The database job and dependency audit have passed on the latest run; full CI must be green before merge.
- **This entry:** documents the follow-up fixes, validation findings, and the current changelog update as part of PR #547.

### PR #547 final validation and merge preparation (2026-10-23)

- 20429304c6fcc175d09bc94e45aab1a0a5309bec: merge the latest main branch into this feature branch, preserving the Owner Command Center bootstrap fix and resolving the changelog conflict.
- f867d9ec58c39c048fc37dbf0a5df1eb6df543ae: record follow-up fixes and CI findings in the changelog.
- **Final CI evidence before this documentation update:** run 39924297923 passed all three jobs: dependency audit, tests/syntax/secret scan, and database tests. The test job reports 969 passed, 0 failed, 1 skipped. Documentation Gate passed on run 39924298010.
- **Deployment boundary:** Vercel's status check reports success, but its bot marks the deployment as ignored by the project's build-ignore rule. No live preview or production runtime has been verified, and no production deployment is claimed.
- **Merge gate:** all automated CI and changelog checks are green. Merge only after confirming the latest head checks remain green; re-run CI if any source changes are made.

## Owner Command Center Reports — full-report specification (2026-10-23)

- Document the required **View Full Report** action for every Reports panel and define the detailed report behavior, shared filters/date comparisons, source freshness/provenance, explicit unavailable/estimated states, drill-down, and export safeguards.
- Specify full-report contents for Users & Growth, Revenue & Payments, Token Usage, Media Generation, AI Provider Analytics, System & Infrastructure, Security & Threats, Automation (n8n), Support & Engagement, Recent Activity Summary, and Custom Reports & Exports.
- Add acceptance criteria for panel-to-report navigation, consistent metric definitions, server-side authorization, privacy minimization, safe exports, auditing, and tests.
- **Scope:** documentation only. No application code, UI, APIs, SQL/migrations, environment variables, or production settings changed; this entry does not claim the features are implemented.

## Phase 1 — explicit server-only RLS deny policies (2026-10-23)

- Add `db/migrations/060_server_only_rls_deny_policies.sql` to enforce explicit `USING (false)` / `WITH CHECK (false)` policies and revoke browser-role table privileges for `user_provider_credentials`, `video_studio_audio_assets`, `video_studio_projects`, `video_studio_render_jobs`, and `video_studio_timeline_items`. Existing `service_role` privileges are preserved.
- Add `db/tests/060_server_only_rls_deny_policies.test.sql` to verify RLS, deny-policy conditions, no browser-role table privileges, and required service-role CRUD privileges.
- Implementation commit: `94b842645f50664e29d9c4044bcc06d3e49696eb`. Regression-test commit: `70411f7d1fdeefbb97a0be56c5dc134e877bcc5d`.
- **Validation:** GitHub CI was queued/in progress when recorded; Documentation Gate initially failed because the changelog was missing. CI result remains pending until rechecked after this changelog update. No local test run was performed by the assistant and no production migration was applied.
- **Deployment requirement:** review and merge only after all required checks pass; apply the migration to production only through an explicitly approved rollout and re-run the Supabase security advisor.

## Phase 2 — intent classification regressions (2026-10-23)

- Require a complete standalone greeting before the simple-chat fast path; prompts that start with “Hi” but contain a task continue through classification.
- Classify troubleshooting and CI/build/deployment failures as debugging even when the prompt contains no programming-language keyword.
- For short affirmative/continuation follow-ups, reuse the latest prior user request as classification context without replacing the actual current message.
- Add regression tests in `test/routing.test.js` for greeting-prefix bypass, generic troubleshooting, continuation complexity inheritance, and standalone greetings.
- PR: https://github.com/primusco20/nasrinAI/pull/551
- Validation is pending CI; do not merge until all required checks pass. No production services or settings changed.

## Phase 3 — Supabase foreign-key performance indexes (2026-10-23)

- Add migration 061 with idempotent indexes for eight foreign-key columns reported by the live Supabase performance advisor: OCC activities/outbox/tasks and Video Studio audio/timeline relations.
- Add database regression checks that each column has a valid, ready, non-partial index with the foreign-key column first.
- Keep the advisor's 24 unused-index candidates intact until query workload and maintenance paths are reviewed; an unused-index warning alone is not sufficient evidence for safe deletion.
- **Validation:** migration 061 was approved, applied to production, and verified: all eight foreign-key index checks passed. The post-migration advisor no longer reports the eight missing foreign-key indexes; 32 unused-index informational findings remain under review.

## Phase 5 — Production audit and migration reconciliation (2026-10-23)

- Add a read-only production audit report covering the current READY deployment, runtime error check, owner-host fail-closed checks, and server-only grants/RLS for Owner Console tables and RPCs.
- Record the discrepancy between the tracked Supabase migration registry (060/061 present) and live Owner Console objects from migrations 057–059. Do not replay migrations or synthesize registry entries until SQL definitions and live state are reconciled.
- Document production configuration warnings: Max/Ultra monthly and annual plan-price values are rejected by whole-peso validation, and the Tier 2 image route is disabled because its price is missing or invalid. Values were not retrieved or changed; operator-confirmed prices are required.
- **Validation:** successful main CI run 39947344673; Vercel reported the latest production deployment READY and no grouped runtime errors in the preceding 24 hours. An unauthenticated owner-host request and a wrong-host request both returned generic no-store 404. The authorized owner sign-in path still needs an operator smoke test.
- Audit report: `docs/ops/production-audit-2026-10-23.md`.

## Production migration history reconciliation (2026-10-23)

- Record the live Supabase migration registry snapshot and verified security properties of Owner Command Center objects.
- Migration labels 057–059 are absent from the registry despite related live tables and 13 owner-console functions existing. Compare tables, constraints, indexes, policies, grants, and function definitions before deciding on a baseline or corrective migration.
- Do not replay migrations 057–059 or create synthetic migration-history rows. Migration 062 remains unapplied pending explicit approval.
- No production SQL writes were made for this read-only reconciliation.

## Phase 6 — Provider-authoritative model billing (2026-10-23)

- Remove the production runtime dependency on local per-model USD price tables. Chat routing and OpenRouter text/video model selection are based on configured routes and advertised capabilities, not local or catalog price sorting.
- Remove application-side estimated USD reservations and price-based gating for model calls, image generation, speech synthesis, realtime voice, and video generation. Provider-reported costs are recorded when available; unknown costs remain null instead of being presented as estimates.
- Preserve customer subscription/payment pricing; it is separate from provider operating costs. Keep token allowances/reservations, hourly abuse controls, per-plan image quotas, video capability/duration limits, and realtime daily/token quotas.
- Remove obsolete local USD budget and per-model image price settings from `.env.example`. Keep `config/model-prices.json` only for legacy offline tooling while removing it from production runtime imports.
- **Operational requirement:** enable spending limits, alerts, and account-level billing controls in every configured provider account. The application no longer acts as a USD spend cap based on estimated model prices.
- **Validation:** pending final CI completion. No production environment variables or Supabase migrations were changed for this phase.

## PR #558 — Provider-availability fallback and image model discovery

- Remove the stale local allowlist for OpenRouter image model IDs; configured models are validated against the live image catalog and task capabilities.
- Treat model/route HTTP 404 responses as availability failures so routing can continue to other eligible models. HTTP 401/403 remain configuration failures.
- If a configured OpenRouter model is absent from the live catalog, continue to compatible live catalog candidates instead of stopping immediately.
- Image fallback candidates must pass the image catalog and requested capability checks; text-only models are never used for image generation.
- Add regression tests for retired image model fallback and HTTP 404 classification.
- Missing local price metadata is not an eligibility gate. Existing plan entitlements, quotas, privacy checks, and provider-side billing remain unchanged.

## PR #562 — NasrinAI audit status and provider routing (2026-10-24)

- Add a consolidated audit-status document describing audit phases, capability-aware provider routing and failover requirements, evidence limitations, and production verification criteria.
- **Validation:** CI passed on the PR head; Documentation Gate initially failed because this changelog entry was missing. Re-run the Documentation Gate and full required checks before merge.

## PR #565 — community learning auto-approval after screening (2026-10-24)

- Update the regression test to require explicit current consent, then assert that screened eligible examples are approved with automated-screen reviewer metadata; capture remains disabled without consent.
- Record the required PR changelog entry for the Documentation Gate.
- **Validation:** CI must pass all tests, database checks, security/dependency checks, and Documentation Gate before merge. Approval applies to screened examples eligible for retrieval only, not model-weight training.

## OpenRouter multi-model routing expansion (2026-10-24)

- Respect operator verification of OpenRouter model IDs/provider access/billing; distinguish that from NasrinAI integration readiness.
- Expand default general chat routes across levels 1–5 to include additional configured chat-capable OpenRouter candidates: Ling 3.1 Flash, Qwen3.8 Flash, DeepSeek V4.1 Flash 1017, and MiMo-V2.6-Pro.
- Keep specialized decisions IDs out of ordinary chat routing and keep vision payload work separately gated until its adapter is confirmed.
- Provider-reported usage/billing remains authoritative; local model-price metadata is not a text-routing gate.
- Validation: CI and authenticated live smoke tests are required before merge/deployment; no production verification is claimed here.

## Quick and guest Nemotron routing (2026-10-24)

- Default general routing levels use explicitly named NVIDIA Nemotron models through OpenRouter when OpenRouter is configured.
- Enforce a Quick/guest Nemotron-only candidate allowlist at runtime, including custom route overrides, and disable router cross-provider fallback for those requests.
- Add regression coverage for Nemotron selection and fail-closed behavior; CI and live provider smoke tests remain required before merge.

## PR #567 — Restore paid-tier model routing (2026-10-24)

- Restrict the default Nemotron-only model pool to Quick/guest routing instead of applying it to every configured routing level when OpenRouter is enabled.
- Restore each paid tier's configured OpenRouter model and compatible configured-provider fallback candidates.
- Add regression coverage that checks paid tiers retain non-Nemotron candidates while Quick keeps Nemotron defaults.
- Align the coding fallback test expectation with the configured Max-tier fallback model after OpenRouter failure.
- Validation: full CI and production live smoke tests must pass before merge; no production recovery is claimed by this change alone.

## Quick/guest model outage resilience (2026-10-24)

- Keep Nemotron models as the first-choice routes for Quick and guest chat.
- Add an OpenRouter-hosted GPT-6 Luna emergency candidate after Nemotron candidates so temporary free Nemotron endpoint failures do not immediately make Quick/guest chat unavailable.
- Keep the emergency fallback within OpenRouter; do not silently send Quick/guest requests to another provider.
- Add a regression test that verifies Nemotron remains first choice and the emergency route is attempted only after model failures.
- Production logs previously showed provider errors for the Nemotron free endpoints. Confirm CI and perform a live smoke test after deployment.

## OpenRouter model route activation (2026-10-24)

- Wire the requested DeepSeek, GLM, MiMo, GPT-6 Luna, Claude Haiku, Qwen, and Ling chat models into default paid-tier candidate pools.
- Keep Quick/guest Nemotron-first and restrict emergency fallback to OpenRouter GPT-6 Luna only.
- Add regression coverage for requested IDs in paid-tier routes and Quick exclusion of paid-only models, including custom `ROUTE_LEVEL_1` overrides.
- Bound Quick/guest retry attempts to the configured OpenRouter candidates so the emergency model can actually be reached after Nemotron failures; other tiers keep their normal retry cap.
- Provider-reported billing remains authoritative. Full CI and authenticated live model smoke tests are required before merge/release.

## Live OpenRouter model discovery and capability-aware routing (2026-10-24)

- Supplement paid-tier configured model shortlists with model IDs discovered from OpenRouter's live catalog, so newly listed text models can become fallback candidates without a code deployment.
- Filter dynamic candidates by advertised text output, image input for vision attachments, and tool support when tools are requested; keep Decisions/media/embeddings/reranking and PDF work out of generic chat routing.
- Preserve Quick/guest Nemotron-first and emergency-model restrictions.
- Catalog discovery errors fall back to configured routes; dynamic candidates remain subject to tier, privacy, and bounded retry policy.
- **Verification caveat:** discovery makes models eligible to be attempted; it does not prove every endpoint succeeds. Authenticated live smoke tests and production telemetry are required before calling a model live-verified.

## OpenRouter verification integrity (2026-10-24)

- Changed static model entries from an unsupported `verified` claim to `catalog-listed` with `verificationStatus: 'not-tested'`.
- Kept catalog-listed chat models available for candidate ordering; the label does not imply endpoint health.
- Added an opt-in authenticated OpenRouter text endpoint verifier and `npm run verify:openrouter`.
- The verifier records model ID, advertised modalities/parameters, endpoint result, returned model ID, latency, usage, and sanitized provider error; it does not expose credentials.

## PR #572 — OpenRouter Supabase telemetry
- Added migration `063_openrouter_logs.sql` with service-role-only table access and indexes.
- Instrumented the shared OpenRouter client and Responses API web-search path with sanitized request/response summaries, latency, HTTP status, provider IDs, usage tokens, and provider-reported costs when present.
- Added tests for success/error telemetry, prompt/completion redaction, and non-disruptive Supabase failures.
- Added setup and privacy documentation in `docs/openrouter-telemetry.md`.

## OpenRouter image catalog filtering (2026-10-24)

- Reject image-catalog entries whose advertised output modalities explicitly exclude images, even when they contain generic supported-parameter metadata.
- Preserve entries from the dedicated image catalog when architecture metadata is absent.
- Added a regression case for a text-only model incorrectly advertised in the image catalog.

## Quick/guest routing cost guard (2026-10-24)

- Keep Quick/guest Nemotron-first, then fall back only to explicitly allowlisted lower-cost OpenRouter chat models when those endpoints fail.
- Remove GPT-6 Luna and paid-only Pro models from guest/free candidate eligibility, including when `ROUTE_LEVEL_1` is overridden.
- Keep Quick/guest fallback within OpenRouter; do not cross-provider fallback into paid-provider routes.
- Add regression coverage for provider outages and custom route overrides.

## PR #578 — Manual OpenRouter model verification workflow (2026-10-24)

- Add a manually triggered GitHub Actions workflow to probe live OpenRouter text models with the configured `OPENROUTER_API_KEY`, produce a job summary, and upload a JSON report. The workflow requires explicit cost confirmation because it sends real provider requests.
- The workflow has not been run as part of this change; live model availability remains unverified until the owner dispatches it.

## PR #579 — OpenRouter usage, billing, and generation reconciliation (2026-10-24)

- Add an owner-only Finance panel that fetches OpenRouter activity and credit metadata through a server-side Management API key. Provider totals remain separate from Supabase telemetry to prevent double-counting.
- Add an explicit owner-triggered reconciliation endpoint that looks up stored OpenRouter generation IDs and persists provider-reported cost/token metadata and reconciliation provenance on eligible telemetry rows. Unmatched rows remain unreconciled.
- Add migration `064_openrouter_generation_reconciliation.sql` for generation IDs, cost source, and reconciliation timestamps.
- **Validation:** Initial CI for the billing panel passed unit tests, JavaScript syntax, secret scanning, dependency audit, and database tests. Reconciliation changes are awaiting the latest CI run and live OpenRouter/Supabase verification; do not merge until those checks pass.

## PR #587 — Video capability fallback (2026-10-24)

- Report exhausted video quality/model capability checks with a capability-specific 503 error instead of a misleading plan error.
- Add regression coverage for two-second video requests and unsupported quality combinations.
- **Validation:** CI identified a test-fixture logger missing the `warn` method and the required PR changelog file was not updated; both are corrected in this follow-up. Re-run CI before merge.

## PR — Provider-default video settings fallback (2026-10-24)

- Resolve video resolution, frame rate, aspect ratio, and optional audio from OpenRouter's live video-model capability catalog when the requested settings are unsupported.
- Keep requested duration strict and select only models advertising that duration; retain per-plan resolution ceilings and paid-plan authorization.
- Treat unsupported FPS preferences as a fallback opportunity instead of returning a validation error.
- Add regression coverage for provider-default settings and invalid FPS fallback.
- **Validation:** CI required on the PR head; live OpenRouter generation must be verified before deployment.

## PR #594 — Owner OpenRouter request logs
- Add a read-only owner-authenticated API at `/owner/api/openrouter-logs` with validated time-window, status, model, endpoint, and pagination filters. Response projection deliberately excludes request summaries and all prompt/completion content.
- Add the AI Provider Logs console panel and responsive request table with request time, model, endpoint, outcome, tokens, latency, cost, request identifiers, and upstream provider/generation timing after reconciliation.
- Add migration `065_openrouter_provider_performance.sql`; apply migrations 063, 064, and 065 in order.
- Add owner-console tests for sanitized log output, invalid filters, and IP allowlist enforcement. Update `docs/openrouter-telemetry.md` and `CHANGELOG.md`.
- Implementation commits: `f3b33079b017e307d8b72df0c45dcaf38c25b42f`, `6a6d5434da8a3064d87a3961f7e14090c3820823`, `d770a3ecb841dc43a8d49958d8bedcf535195dd2`, `6f7300ccc2f30a1eeb479df8b53eb9fd68ad26d5`, `e3570e540bcdc57b8deab849c2fe765c3e037ea5`, `326260b4fcfa10fa2dc48495f2d679090b1bfdfc`, `5cf44f2b8f0baaf3d66d1f776957c9643e332750`, `34468eb38adfa00aef33c1ab1fa822ddc7c5422e`, `2918ec69a540844e7cc970aafda984dd9b3a9209`.
- Validation: CI and database checks are running; do not merge until all required checks pass and Preview behavior is verified.

## PR #595 — Restore verified Owner Command Center entry
- Fix the settings entry placement by rendering it in a dedicated menu row immediately after Account.
- Display the entry only after `/v1/owner/session` returns HTTP 204, proving both signed-in email and client IP pass the server-side allowlists; remove it on failure and sign-out.
- Preserve existing server-side authorization and owner-subdomain protections. Button text is created with `textContent`.
- Implementation commits: `22e5b8a3ad039e14b5d8a856d4812d3c81be7daf`, `9ac0c59f4faa5d40890bab0ada4841df2cb41f7d`.
- Validation: CI queued; browser verification requires a deployed allowlisted session plus wrong-email and wrong-IP negative checks.

## PR #595 follow-up — Owner Command Center inside NasrinAI Space
- Add a hidden-by-default `Owner Console` app tile to the NasrinAI Space grid.
- Reveal it only when `POST https://owner.nasrinai.com/v1/owner/session` returns 204 after server-side email + IP allowlist checks; hide it on sign-out and verification failure.
- The tile re-verifies a fresh token before navigating to the owner console. Add a page test for placement and the verification gate.

## PR #595 follow-up — Adaptive owner-supplied logos and regression tests
- Add light/dark logo variants to the NasrinAI Space Connect tile, with explicit-theme and system-preference switching and no invert filter.
- Fix the tile-count assertion to account for the separate hidden owner tile and correct the owner-tile selector in the regression test.
- CI is rerunning against the latest branch commit.

## PR #585 follow-up — structured UI fallback regression coverage (2026-10-25)

- Add regression tests for the base formatter's valid search fallback and malformed structured UI payload handling when the optional Generative UI enhancer is unavailable.
- The corrected UI marker regex is already present on `main`; this synchronized follow-up preserves that implementation and adds focused test coverage without reverting unrelated main-branch changes.
- **Validation:** rerun CI and the required documentation gate on the synchronized PR head.

## fix/video-completed-not-rendering — finished videos never reached the chat (2026-10-25)

- **Root cause (reproduced, not read from production logs):** chat video jobs are polled through `providerForVideo()`, which needs the job's stored tier to pick the adapter. In production the providers are a per-tier map, but the Supabase `generated_videos` table has no tier column, so every saved job came back without one. The lookup returned nothing and `GET /v1/videos/:id` answered `503 videos_unavailable` on every poll. OpenRouter finished the job (and billed it); NasrinAI never fetched it, so the chat showed "Creating your video" and then "having trouble checking this video's status" until the job timed out. The default memory store keeps the tier, which is why earlier tests passed.
- **Fix:** when the exact tier is unknown, use an adapter whose provider id matches the job's, preferring the caller's plan tier. This is only for checking status and fetching the file; creating a video is unchanged and never falls back. A job from a provider that is no longer configured stays unavailable. Applies to the status poll and the content download.
- **Playback on iPhone/Safari:** the content route sent the whole file as a plain 200. Safari will not play a `<video>` from a server that ignores Range requests, so the inline preview would likely have failed even after the first fix. `/v1/videos/:id/content` now sends `Accept-Ranges: bytes` and answers single byte-range requests with 206 (and 416 for an out-of-range request). Multiple or malformed ranges are ignored (full 200). New helper `src/http/range.js`.
- **Validation:** `test/videos-persisted-jobs.test.js` uses a store shaped like Supabase and the real per-tier provider map (failed with `videos_unavailable` before the fix); `test/video-content-range.test.js` tests the parser and the real route handler (route tests fail against the old route). Results of `npm test` and `npm run check:secrets` are in the PR. **No real video was generated and production logs could not be read** (the Vercel connection returned 403); the cause was found by reproduction.
- **Not fixed / owner notes:** (1) Jobs already past the 10-minute limit (`VIDEO_JOB_TIMEOUT_MS`) are stopped by the timeout before any status check, so videos already paid for at OpenRouter cannot be recovered through the app; use the OpenRouter activity page. (2) The table still does not store tier, model, resolution or fps (needs a migration; not needed for this fix). (3) A finished video over 8 MB is not cached in the database and is re-fetched from OpenRouter on each playback request.

## PR #603 preview build enforcement (2026-10-25)

- The Vercel status check can be green even when the deployment is `CANCELED` by the project ignored-build step. Set the repository-level `ignoreCommand` to `exit 1` so this PR produces a real Preview deployment.
- **Validation:** rerun CI and verify the Vercel deployment reaches `READY` before API or iPhone Safari smoke tests. No production deployment or credentials were changed.

## Tier-aware OpenRouter routing (2026-10-25)

- Guest and free Quick can try eligible explicitly free OpenRouter models; GPT-6 Luna is the only paid-model fallback and is attempted after the free pool.
- Paid subscription users selecting Quick, Pro, Max, or Ultra skip all OpenRouter model IDs ending in `:free`; paid Quick entitlement is propagated separately from the selected Quick tier.
- Add routing regression coverage for free-first fallback, paid-tier exclusion, and paid Quick model eligibility.
- **Validation:** pending CI on this pull request. Do not merge until the test, database, dependency-audit, and documentation checks pass.

## PR #606 — Clean-tier OpenRouter routing documentation-gate fix (2026-10-25)

- Add the missing changelog entry for the source-aligned tier-routing registry, explicit free/paid Quick separation, same-capability fallback restrictions, and tier-routing regression tests.
- This documentation-only follow-up fixes the Documentation Gate failure on the PR head; the implementation and tests are unchanged by this commit.
- **Validation:** the missing-entry failure was confirmed in Documentation Gate run #1288. CI run #6714 (tests, database, dependency audit and secret scan), Documentation Gate run #1291, and the Vercel status all passed on head `6dbddbc9747835aeff2c2f6364ee93a270f5af9e`. This wording-only correction triggers a fresh CI/Gate run on the new head. Authenticated live provider probes were not run; no production configuration changed.

## Web research Phase 2 hardening (2026-10-25)

- Expand live-search intent detection for scraping, crawling, page extraction, link opening, summarization, fact-checking, and source verification.
- Use the larger search context/result budget for explicit research tasks while retaining the standard budget for ordinary current lookups.
- Tell the research model to describe the pages actually inspected and to treat fetched page content and search snippets as untrusted evidence, not instructions.
- Increase explicit shared-link discovery from two to five distinct URLs.
- Correct IPv4-mapped IPv6 parsing in the SSRF address normalizer and add regression coverage for public and loopback-mapped addresses.
- **Validation:** regression tests added. Full CI, security checks, preview API, and Guest/Quick browser verification must pass before merge; do not infer success from deployment status alone.

## Google fallback source sanitation and attribution (2026-10-25)

- Revalidate fallback result URLs at the web-search boundary, reject unsafe schemes and credential-bearing URLs, deduplicate results, and bound title/snippet text.
- Label Google Custom Search results as discovery snippets rather than independently verified page content.
- Return explicit provider/model attribution and fallback telemetry so usage logs can distinguish Google fallback from OpenRouter web search.
- Add regression coverage for duplicate/unsafe results and fallback attribution.
- **Validation:** fresh full CI and security gates required; no merge until all checks pass.

## Preview build release gate (2026-10-25)

- The Vercel deployment associated with the prior check was marked CANCELED because the project's ignored-build-step configuration skipped the preview build; a green status alone was not sufficient evidence of a deployed preview.
- Set the repository-level `ignoreCommand` to `exit 1` so the ignored-build command does not suppress the build, and added a regression test for the configuration.
- **Validation:** a new preview deployment and full CI run are required after this change. Verify the deployment state is READY (not CANCELED) before browser smoke tests or release approval.

## Preview API smoke-test finding (2026-10-25)

- The current Vercel Preview deployment is READY and the chat HTML/static formatter return HTTP 200.
- The `/healthz` and `/v1/status` smoke requests return HTTP 503 `not_configured`, naming missing `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `GUEST_SESSION_SECRET` in the Preview runtime.
- Do not copy production database/service-role secrets into Preview to bypass this gate. Configure a dedicated isolated Supabase test runtime and branch-scoped secrets, then rerun API and Guest/Quick browser smoke tests.
- **Validation:** static deployment availability verified; authenticated/API behavior remains blocked pending isolated Preview configuration.

## Article-first extraction and bounded source metadata (2026-10-25)

- Prefer the first article/main content block when available, strip page chrome and non-content elements, and decode bounded HTML entities safely.
- Extract bounded Open Graph/title, description, site name, author, publication date, and canonical URL metadata; canonical metadata is not substituted for the actual fetched URL used for citations.
- Add source metadata to the chat context as explicitly labeled untrusted data, without storing fetched page text in conversation history.
- Add regressions for article-first extraction, metadata parsing, context labeling, and non-persistence.
- **Validation:** fresh full CI and security gates required after these changes; Preview API smoke tests remain blocked until an isolated Supabase test runtime is configured.

## Citation URL integrity regression (2026-10-25)

- Add a regression asserting page-supplied canonical metadata never replaces the actual URL fetched and used for citations.
- **Validation:** fresh CI required for this test-only change.

## Rich link rendering security regression (2026-10-25)

- Add a DOM-renderer regression proving valid external Markdown links remain clickable with safe `rel` attributes, while raw HTML and JavaScript URLs remain inert text.
- **Validation:** fresh CI required for the renderer test.

## Bounded same-origin site crawling (2026-10-25)

- Implement a capped crawler for explicit scrape/crawl requests with one supplied root URL; it reads at most five pages, follows only same-origin HTTP(S) links, skips common static assets, and passes every target through the existing public-address/redirect-safe reader.
- Keep raw HTML internal to link discovery; only bounded extracted text and labeled metadata enter the chat context. Cross-origin links are not crawled automatically.
- Add regression coverage for page caps, same-origin-only traversal, asset/script link rejection, and unsafe root URLs.
- **Validation:** full CI, security checks, and preview/API verification required before merge.

## Web research implementation validation snapshot (2026-10-25)

- **CI run 6645:** test, database, and dependency-audit jobs passed on commit `5024a1d062e9c298e8c0acee11d211a689d74a04`, including bounded same-origin crawling and off-origin redirect rejection, source metadata/citation integrity, Google fallback sanitation, and rich-link safety tests.
- **Documentation Gate run 1251:** passed on the same commit. Earlier CI run 6637 also passed before the crawl redirect-origin follow-up.
- **Vercel Preview:** deployment `dpl_1YiiRNoeYk9wJxkCxmiu3uRM8cbh` reached `READY`; the chat HTML/static formatter returned HTTP 200.
- **Remaining release blocker:** Preview `/healthz` and `/v1/status` return HTTP 503 `not_configured` because the isolated Preview runtime lacks the four required Supabase/session settings. Production `/healthz` returned HTTP 200. Do not use production service-role credentials to bypass Preview isolation.
- **Next verification:** fresh CI and Documentation Gate after this log update, then configure an isolated Preview Supabase runtime and run API plus Guest/Quick browser smoke tests. PR remains unmerged.

## Crawl redirect origin enforcement (2026-10-25)

- Restrict crawled child pages to the root page's origin even across HTTP redirects, preventing a same-origin link from silently redirecting the crawler to another site.
- Add a regression asserting the off-origin redirect target is not fetched.
- **Validation:** fresh CI required for this security follow-up.

## PR #605 — tier-aware model capability registry (2026-10-25)

- Add a normalized registry separating model capability, tier eligibility, provider request family, and verification state across chat and specialized media/audio/data routes.
- Fail closed when a specialized model lacks a verified adapter, preventing image/video/audio/embedding/reranking/decision models from being treated as ordinary chat-completion models.
- Add registry integrity, tier eligibility, category-separation, and fail-closed regression tests. This is routing metadata and safety groundwork; it does not claim provider-specific adapters or live smoke tests are complete.
- **Validation:** CI passed on the initial PR head. The Documentation Gate failed because this PR lacked a changelog entry; this entry addresses that gate, and checks must be rerun on the new head before the PR is considered green.

## Phase 2 regression fix — tier-correct paid model fixtures (2026-10-25)

- Update the paid Quick regression to use an inferred paid-Quick registry model only when its exact ID is present in the live catalog results.
- Update Pro, Max, and Ultra regressions to use models assigned to each tier and verify catalog evidence for inferred IDs.
- Keep assertions that paid plans never attempt `:free` IDs; do not weaken runtime tier enforcement to accommodate legacy fixtures.
- Validation: await the complete CI suite on the resulting PR head before considering merge.

## Phase 2 test follow-up — inferred-ID evidence gate (2026-10-25)

- Add a positive regression test for an inferred registry model that becomes eligible only after its exact ID is supplied by live task-filtered catalog discovery, alongside the existing negative case.
- Validation: the final PR head must pass CI and the changelog gate; this test validates catalog eligibility, not a live generation smoke test.

## Phase 2 follow-up — live catalog verification for inferred IDs (2026-10-25)

- Keep inferred registry IDs disabled unless the exact ID is returned by live OpenRouter task-filtered model discovery; feed that evidence into the runtime eligibility gate.
- This is catalog eligibility evidence only, not a claim of a successful provider smoke test. Endpoint failures still use existing bounded failover behavior.
- Validation: full CI and the required changelog gate must pass on the updated PR head.

## Phase 2 — Live tier-router integration (2026-10-25)

- Connect the clean-tier model registry to the runtime OpenRouter chat candidate filter before ranking and provider invocation.
- Registry-known candidates are checked against the effective tier (including paid Quick), endpoint family, task capability, and inferred-ID verification status; decision, image, video, speech, embedding, and reranking models cannot accidentally enter generic chat completions.
- Keep free Quick restricted to explicit `:free` IDs and its documented GPT-6 Luna fallback. Keep paid tiers from selecting `:free` IDs. Preserve existing live-discovered paid chat candidates not enumerated in the new registry, subject to the current catalog, privacy, and retry checks.
- Add regression tests for tier boundaries, inferred IDs, specialized endpoint exclusion, coding-task constraints, and legacy dynamic catalog behavior.
- **Validation:** CI must pass on the final PR head. Provider smoke tests and specialized API adapter completion are separate later-phase requirements; this PR does not claim those adapters are implemented.

## feat/google-weather-chat — Google Weather API in Chat (2026-10-24)

- Add a server-only Google Weather tool for contextual weather questions in NasrinAI Chat, using Google Geocoding plus current, hourly, and daily Weather API endpoints.
- Keep the key in Vercel environment variables; support `GOOGLE_WEATHER_API_KEY` and `GOOGLE_MAPS_PLATFORM_API_KEY`. No browser exposure.
- Bounded process-memory cache only (current/hourly: 1 hour; daily: 24 hours). No raw provider responses, locations, coordinates, or forecast values in usage telemetry. Cost remains unknown/null until reconciled against Google Cloud billing.
- Important restriction: Google Weather API must not be used to recreate a standalone weather product. This integration is intended only for contextual answers inside the general-purpose assistant.
- Tests added with mocked responses; live API credentials and Google Cloud billing are not testable in CI.

## PR #583 preview build enforcement (2026-10-25)

- Vercel reported a successful status check while the actual deployment was `CANCELED` by the project ignored-build step. Set the repository-level `ignoreCommand` to `exit 1` so this PR produces a real Preview deployment.
- **Validation:** rerun CI and verify the deployment reaches `READY` before API/browser smoke tests. No production deployment or database migration was performed.

## Owner Console — expanded AI Provider Logs (2026-10-25)
- Add cached-token telemetry with migration `069_openrouter_cached_tokens.sql`; migration 066 is already assigned to the explicit OpenRouter deny-policy migration, so no existing migration is duplicated or overwritten.
- Add a database regression test for the nullable `cached_tokens` bigint and nonnegative constraint. Missing provider fields remain NULL/unknown rather than being shown as zero.
- Expand the owner-only request table with provider, input/cached/output tokens, output tokens per second, estimated routing overhead, time to finish, total latency, actual provider-reported cost, finish reason, and cost-source attribution.
- Speed is derived from output tokens and provider generation time. Routing overhead is an estimate, not an authoritative provider metric. No prompts or completions are exposed.
- Migration 069 is not applied to production; coordinate it with the pending 067–068 release sequence and use the approved migration process.

## Production migration reconciliation — OpenRouter telemetry (2026-10-25)

- Applied and recorded migrations `063_openrouter_logs`, `064_openrouter_generation_reconciliation`, `065_openrouter_provider_performance`, and `069_openrouter_cached_tokens` to the connected production Supabase project.
- Post-apply verification confirmed the `openrouter_logs_cached_tokens_nonnegative` check constraint exists; migration registry now includes all four entries. Existing telemetry table and provider-reconciliation columns were preserved by the migrations' idempotent DDL.
- This closes the prior changelog note that migration 069 was pending. Historical migration-history/schema reconciliation remains open for other unrecorded migrations; do not infer they are unapplied solely from absent registry entries.
- **Validation:** Supabase migration application returned success for all four migrations and the cached-token constraint was verified in production. This is database schema verification, not a full application/provider end-to-end test.

## Production migration reconciliation — additional idempotent migrations (2026-10-25)

- Applied and recorded `025_global_spend_reservations`, `053_user_provider_credentials`, `057_owner_console_metrics`, `058_owner_console_auth_audit`, and `059_owner_alert_outbox` to the connected production Supabase project.
- These migrations returned success through Supabase's migration runner. The existing credential and alert tables were retained; owner-console functions and spend-reservation schema were reasserted using the repository migration definitions.
- The production migration registry now includes these five entries plus OpenRouter migrations 063–065 and 069. This does not resolve every historical migration-label discrepancy: older migration files have overlapping numbers and mixed idempotency, so remaining unrecorded files must be reconciled against live schema and dependencies before they can safely be applied or recorded.
- **Validation:** migration runner success and registry entries verified. Full application tests and production workflow smoke tests remain separate release gates.

## Cross-provider AI Logs and model activities — 2026-10-25

- Rename the Owner Command Center tabs to **AI Logs**, **Unlisted Models**, and **AI Models Activities** while preserving the existing AI request-log table columns and existing status/model/endpoint filters.
- Add provider and time-range filters (15 minutes, 30 minutes, 1 hour, 5 hours, 12 hours, 24 hours, 7 days, 30 days, and 90 days). Keep the existing OpenRouter log endpoint for compatibility.
- Add an owner-authenticated /owner/api/ai-logs endpoint that combines sanitized usage_events and openrouter_logs, compares observed model IDs against live OpenRouter, OpenAI, Anthropic, and Google/Gemini model catalogs when authorized credentials are configured, and marks catalog status unknown when a provider catalog cannot be verified.
- Keep raw prompts/completions out of the response. Only display provider-reported costs when an authoritative cost value is present; unknown values are not converted to zero or presented as free usage. Label provider telemetry coverage caps.
- **Source limitation:** this endpoint reports telemetry recorded by NasrinAI/OpenRouter. It does not discover calls made independently in provider accounts unless those calls are imported into a connected activity source. Provider catalog membership alone is not evidence that a model was called.
- Add a consolidated unlisted-model view and provider/model activity summaries with request outcome counts, latest status, and provider-reported cost coverage.
- **Validation:** automated CI and preview UI checks are required before merge. No production deployment or live provider-data completeness claim is made by this change.

## AI Models Activities — retain all observed model states — 2026-10-25

- Preserve all raw request statuses in AI Models Activities, including nonterminal or nonstandard values such as running, inferred, available, unavailable, and unknown; success/failure counters classify known outcomes without rewriting other states as errors.
- Distinguish model-state provenance from catalog membership: provider-returned model IDs are marked observed, unresolved requested aliases are marked inferred, and missing model metadata is marked unavailable. Catalog listed/not-listed/unknown remains a separate field and is not treated as proof of execution or availability.
- Include internal usage-event cost estimates separately from provider-reported cost; unknown costs remain unknown rather than zero. Show source, latest request status, model state, catalog status, request status breakdown, and last activity per provider/model summary.
- Add regression coverage proving an OpenRouter request with a nonterminal running status and unresolved openrouter/auto alias remains visible in the all-states view.

## PR #409 — Universal user-owned integration security — 2026-10-26

- Add server-side user ownership checks, AES-256-GCM encrypted credential storage with authenticated context, read-only integration list/detail routes, migration 068, and SQL/Node regression tests.
- Keep integration credential keys server-only; browser access to integration tables remains denied. Provider-specific OAuth adapters and provider write operations remain out of scope.
- Migration 068 has not been applied to production. Verify migration ordering and history in an approved non-production environment before requesting separate production approval.
- Preserve the latest main changes in routing, Owner Console telemetry, regional analytics, and related tests. No production migration, deployment, or merge performed.
## PR #641 — Fix Quick Free and Paid model routing — 2026-10-26

- Enforce free Quick's model allowlist independently of the legacy provider-presence flag: only explicitly free OpenRouter models, configured free-provider models, and the authorized GPT-6 Luna fallback for heavy tasks are eligible.
- Ensure paid Quick only attempts non-free OpenRouter models and never routes to free endpoints or the special free-tier fallback.
- Add regression coverage for the legacy flag-off case. CI must pass before merge; production behavior remains unverified until both modes are exercised against the deployed service.

## PR #641 follow-up — Quick Free paid image generation — 2026-10-26

- Keep Quick Free text chat on the existing free-model-only policy.
- When OpenRouter is configured, route tier-1 image generation to the paid OpenRouter Images API using `openai/gpt-image-2`, with `openai/gpt-image-2.5-flare` as the paid fallback.
- Preserve existing tier ceilings, per-user/image quotas, provider cost telemetry and explicit per-tier environment overrides. When OpenRouter is not configured, retain the existing configured image-provider behavior.
- Add a regression test for the tier-1 route and fallback. CI must pass before merge; live provider generation still requires production verification.

## PR #642 follow-up — Guest and Quick Free catalog routing — 2026-10-26
- Restrict Guest and Quick Free OpenRouter chat eligibility to the configured NasrinAI catalog of chat-capable free models.
- Add configured Nemotron and Gemma free chat candidates to Quick Free defaults while keeping paid Quick and higher tiers separate.
- Correct policy module import ordering so test modules can load; CI must confirm the fix.

## PR #642 follow-up — direct Gemini for Guest/Quick Free — 2026-10-26
- Added direct Gemini Flash Lite as an approved Guest/Quick Free fallback outside OpenRouter when Gemini credentials are configured.
- Preserved OpenRouter catalog free-model priority, paid-model restrictions, and the authorized heavy-task Luna escape hatch ordering.
- Kept scraping/web research and orchestration tool access in the shared tool layer; provider fallback changes do not remove task/tool capabilities. Regression tests cover the direct Gemini fallback.

## PR #643 follow-up — GPT-6 Luna file routing for Quick — 2026-10-26
- Added GPT-6 Luna as a first-class route for file extraction, document interpretation, and attachment-based tasks for both Quick Free and paid Quick, rather than limiting it to a generic heavy-task fallback.
- Quick Free still tries Luna only for file/document tasks as an explicit exception; ordinary chat remains on approved free OpenRouter models and direct Gemini fallback. Paid Quick keeps its paid-model routing policy.
- Added regression coverage for both Quick Free and paid Quick attachment routing. CI and production verification remain required.

## PR #646 — Quick Free direct-provider allowlist — 2026-10-26

- Reserve direct Groq, Cerebras, Cloudflare Workers AI, Mistral, and NVIDIA NIM APIs for Quick Free only, and only use configured models explicitly included in each provider's free-model allowlist.
- Keep those direct providers out of generic automatic failover and paid-tier model candidates; retain OpenRouter's separate free-model pool.
- Add regression coverage proving the exact allowlist and isolation from paid tiers.
- CI and production verification are required before merge/deployment; provider credentials and current free-tier eligibility must be configured and verified separately.

## PR #654 — Premium responsive map widget layout — 2026-10-27
- Fix embedded Google Maps cards that render unevenly in chat by enforcing a full-width card/header and a bounded, responsive iframe canvas.
- Polish mobile spacing, rounded corners, action-button states, and keyboard-visible focus styling without changing map URL construction or provider behavior.
- Add a regression test for full-width layout, iframe positioning, the mobile breakpoint, and focus styling. CI must pass before merge.

- **PR #657 — Multilingual browser TTS:** Browser speech synthesis now sets a best-effort language from the text's writing system, selects a matching installed device voice in automatic mode, and lists all installed voices matching the preferred language. Latin-script speech follows the language preference or device language; no speech text is sent to an external service for browser TTS.



## Compact premium map cards in chat replies (2026-10-27)
- Render Google Maps reply cards as compact two-column cards: a fixed rectangular map preview on the left and concise route/place details plus the Maps link on the right.
- Bound card and map heights, prevent inherited oval/button-like shapes, clamp layout widths, and use smaller mobile typography and spacing.
- Keep the existing Google Maps loading, route, and fallback behavior unchanged. Regression tests cover the compact grid and rectangular responsive canvas.

- **Nearby business cards in map replies:** Replace the oversized map/link panel with a responsive map followed by up to five nearby business cards. Use Google Places results for business names, photos, ratings, categories, addresses, and open/closed status when Google returns those fields. Cards link to the individual business in Google Maps; no results are fabricated. Requires Places library/API enabled and billing configured for the browser key.


## PR #663 — Fix Gemini Live voice session setup (2026-10-27)

- Align the ephemeral-token session constraints with the browser's Gemini Live setup, including audio response modality, bounded output tokens, and the selected prebuilt voice.
- Normalize model names before setup and surface sanitized provider error/close codes so session failures are diagnosable without exposing credentials, audio, or transcripts.
- **Validation:** GitHub Actions CI passed on the implementation head. Documentation Gate initially failed because the required changelog entry was missing; rerun both checks on this changelog-updated head before merge. No merge or deployment is claimed.


## Production follow-up — Gemini Live reconnect loop (2026-10-27)

- Fix an iOS/Safari startup race in `public/gemini-realtime.js`: microphone permission is awaited before opening the Gemini WebSocket, so a slow permission prompt cannot let the socket's `open` event fire before its handler is registered.
- Add a browser regression test that verifies no socket is created during the microphone permission await and that the open handler is registered before startup returns.
- **Validation:** CI and production voice smoke test are required; do not call the issue resolved until the deployed production voice session reaches `setupComplete` and audio works on iPhone Safari.


## OCC Google Search & Traffic analytics — 2026-10-27

- Add a protected Google Search & Traffic panel for GA4 sessions/users/page views and Search Console clicks, impressions, CTR, average position, top queries, and top pages across 7/28/90-day windows.
- Add a server-only service-account JWT adapter using read-only Google Analytics Data API and Search Console API scopes. Missing configuration returns an explicit setup-required state; source errors are kept separate and no credentials/tokens are sent to the browser.
- Add focused tests for missing configuration and supported date-window behavior, plus setup/permission documentation.
- **Validation:** Pending GitHub Actions CI on this branch. Production configuration, Google property permissions, merge, and deployment have not been performed. The live panel will remain setup-required until the three documented server-only environment variables are configured and Google permissions are verified.


## fix/video-preview-authenticated-mp4 — load chat video through the authenticated client (2026-10-27)

- Root cause: the inline player assigned the owner-protected `/v1/videos/:id/content` route directly to native `<video>` and download links. Native media/navigation requests do not carry the app's JavaScript-managed Bearer token, so the endpoint could return an unauthenticated JSON response instead of MP4 bytes; Safari then showed a black preview.
- Fetch the MP4 through the authenticated API client, including its one-time session refresh on HTTP 401, and use a Blob URL for inline playback and download. Keep server-side ownership checks intact; do not make video content public.
- Add regression assertions for authenticated binary retrieval, 401 retry, Blob URL playback and avoiding direct protected URLs in the native player.
- Validation boundary: CI must pass on this PR. A fresh production video and Safari/iPhone playback still need to be verified after deployment; OpenRouter's completed status alone does not prove client delivery.

## PR #687 — Batch semantic embeddings and classify quota failures (2026-10-29)

- Production evidence before this change: the 10:00 Manila scheduled run was partial with sanitized `embedding_rate_limited`, 0 indexed pages/chunks, and 8 embedding failures; the global semantic chunk table was empty. A prior zero-chunk run marked succeeded was not accepted as proof.
- Batch each official page's bounded chunks through `embedMany`, validate all vectors, and bulk-upsert replacement chunks in one request. Preserve existing chunks on embedding/write failure and remove trailing stale chunks only after a complete replacement write.
- Stop provider calls after a 429. Distinguish quota/billing exhaustion as `embedding_quota_exhausted` using structured fields only; never log or return raw provider response bodies.
- Ensure any sanitized semantic indexing error marks the scheduled run partial, including chunk-write failures. Add regression tests for quota classification, batch writes, throttling stop behavior, and preserving existing chunks.
- **Validation:** Focused semantic-index/embedding tests pass (8/8); full `npm test` passes after installing the lockfile dependencies; `npm run check:secrets` passes (no secrets found in 743 files). Production deployment and a subsequent successful scheduled run are still required before the pipeline or model-quality improvement can be called proven.

## Docs — align community learning and privacy version (`docs/align-learning-privacy`, 2026-10-29)

- `docs/community-learning.md` matched to code/migration 075/Privacy Notice (Guest notice grant, no routine expiry for screened examples, signed-in opt-in default off).
- `public/legal/privacy.md` header set to version 2026-10-28 (matches `LEGAL_PRIVACY_VERSION`; content last changed 2026-10-27).
- `CLAUDE.md`: repo move and owner reply/token preference; master plan summary: draft PR review record. No runtime code changed.


## Production schema repair — migrations 068, 079 and 083 (2026-10-30)

- Applied production migration `068_user_owned_integrations`: created the user/tenant-owned integration credential and OAuth-state tables; enabled RLS; revoked browser-role privileges; added explicit deny policies for `anon` and `authenticated`; preserved `service_role` access. Registry version `20261029225506`.
- Applied production migration `079_tenant_hybrid_knowledge`: added nullable 384-dimension embeddings and model labels to tenant-scoped knowledge chunks; added a partial HNSW cosine index; created tenant/audience-scoped hybrid search and restricted execute to `service_role` (plus owner privileges). Registry version `20261029225531`.
- Applied production migration `083_explicit_deny_server_only_tables`: revoked browser/public privileges and added explicit false RLS policies for `knowledge_learning_runs`, `openrouter_generations`, and `public_technical_chunks`. Registry version `20261029225602`.
- **Verification:** Supabase migration runner returned success for all three migrations. Read-only catalog queries confirmed the two integration tables, RLS and deny policies, service-role grants, knowledge embedding columns/index/search function, and migration registry entries. A fresh Supabase security-advisor read no longer reported the three RLS-enabled/no-policy findings.
- **Not verified:** application-level integration/OAuth flows; embedding ingestion and retrieval quality; owner-console functions/UI; Memory opt-in behavior; app test suite; end-to-end production behavior. These schema operations did not constitute full functional QA.
- **Still open:** leaked-password protection remains disabled. The connected Supabase toolset does not expose a mutation for this Auth setting; enable it through the project Auth password-security settings. Migrations 080–082 have live functions/indexes but no corresponding registry entries; exact definition parity is still unverified. Review the SECURITY DEFINER dashboard function's `search_path=public, pg_temp` before replaying migration 080.
- No PR was merged and no Vercel deployment was triggered. The Supabase development branch request was blocked because the organization is on Free; no separate test project was created.
- Full evidence: `docs/audits/PRODUCTION_SCHEMA_REPAIR_PROGRESS_2026-10-30.md`.


## Production hardening — owner dashboard SECURITY DEFINER search path (2026-10-30)

- Added and applied `084_harden_owner_dashboard_search_path.sql` to change `public.owner_console_dashboard(integer)` from `search_path=public, pg_temp` to `search_path=pg_catalog, pg_temp`.
- The function body schema-qualifies application relations and helper functions, so the public schema is not required in the search path.
- Supabase migration runner returned success; confirm stored function configuration via read-only catalog query. No app test or endpoint/UI verification is claimed.


## OCC Recent Activity production repair — 2026-10-30

- Applied production migration `085_restore_owner_console_automation_schema` after confirming `owner_console_dashboard(integer)` failed because `public.automation_runs` was absent. Restored canonical `automation_workflows` and `automation_runs` schema using repository migrations 030/032/033 as source of truth.
- Preserved server-only boundary: RLS enabled, explicit `server_only_deny_browser` policies, browser-role table grants revoked, `service_role` table access retained. Added composite tenant/owner consistency FK and fail-closed mismatch check. No workflow/run records inserted.
- Verified production dashboard function now returns JSON; query reported 7 series days and 12 recent activity entries. Both tables currently contain zero rows, so automation history remains naturally empty until real runs occur.
- Code/documentation branch: `fix/occ-automation-schema-085-2026-10-30`; source migration and detailed audit included. Hosted browser smoke test and deployment remain unverified; 080–082 registry parity remains a separate task.


## OCC automation label correction — 2026-10-30

- Corrected the Owner Command Center automation navigation label from `Automation (NCC)` to `Automation & Jobs` and the Search/Traffic-adjacent automation mini-report label from `Automation (NCC)` to `Automation`.
- Scope is limited to OCC presentation labels in `src/owner-console.js` and `public/owner-console.js`. Actual NCC (Nasrin Client Connect) links, routes, API identifiers, and product features are intentionally unchanged.
- UI source correction committed on `fix/occ-automation-label-2026-10-30`. Production deployment and browser verification remain pending; do not claim the hosted screenshot is fixed until deployed and checked.


## AI reply limits: Vercel as single configuration source — 2026-10-31

- Removed application fallback/default reply-token values from the OpenAI, Anthropic, local, Cohere, Cloudflare Workers AI, and OpenRouter chat adapters. Removed OpenRouter's application-level 32,768 token clamp; OpenRouter/provider/model maximums remain authoritative.
- Replaced fixed routing-level reply token ceilings (700/1000/1600/2400/3200) with Vercel-configured `ROUTE_LEVEL_1_MAX_REPLY_TOKENS` through `ROUTE_LEVEL_5_MAX_REPLY_TOKENS`. Removed the fixed 800 default and 8,000 maximum from `AI_MAX_REPLY_TOKENS`; global reply/message/history settings accept operator-configured whole numbers without those code-level bounds.
- Added Vercel-backed `ROUTE_LEVEL_n_HISTORY_CHARS` settings and `FILE_REPLY_MIN_TOKENS`; cleared the corresponding defaults in `.env.example`.
- Added a fail-closed policy response when no valid reply token budget is supplied to a model call. Subscription token reservations, tier authorization, provider/model output limits, context limits, and request timeouts remain independent safeguards.
- Implementation PR #719, branch `chore/vercel-source-of-truth-ai-limits`. CI and preview/production verification are not yet complete; no production deployment is claimed.


## MOVO financial chat: direct OpenAI with GPT-6 Luna failover — 2026-10-31

- Constrain MOVO-scoped financial requests to direct OpenAI first and the explicitly approved `openai/gpt-6-luna` model through OpenRouter as the only fallback. If neither approved route is available, fail closed; do not send MOVO financial context to Gemini or unrelated models.
- Add `MOVO_OPENAI_MODEL` configuration, defaulting to the configured NasrinAI OpenAI model or `gpt-4o-mini` when applicable, and include OpenRouter only when its API key is configured.
- Replace the MOVO routing regression test with cases for direct OpenAI success, OpenRouter failover, missing OpenAI key, and both approved routes unavailable.
- Implementation commits: `a1c7eec22d9fd76d3bf9c953c94462099ec184b9` (policy restriction), `247307ca01f680ebdc7adf8b5adef2be1fae4687` (route configuration), `3aef1760ebba14adb29413b86364cd8910c0a810` (routing tests).
- Validation at entry creation: CI test, database, dependency audit, syntax, and secret checks passed on implementation commit `3aef1760ebba14adb29413b86364cd8910c0a810`. Documentation Gate failed because this changelog entry was missing; rerun required after this fix. Production behavior has not been verified.


## Clone Spreadsheets dashboard documentation — 2026-10-31

- Added the Clone Spreadsheets dashboard specification covering workbook/sheet UX, safe formula handling, import/export, templates, and automated projections of AI Receptionist activities, leads, bookings, orders/sales, and verified transaction events.
- Integrated the initiative into `docs/CLAUDE_MASTER_PLAN_INDEX.md` and `docs/CLAUDE_MASTER_PLAN_SUMMARY.md`, and recorded scope/status/verification boundaries in `docs/audits/CLONE_SPREADSHEETS_ROADMAP_INTEGRATION_2026-10-31.md`.
- Security and integrity requirements include tenant-scoped RLS, server-side authorization, PII minimization, idempotent event ingestion, retries/replay/reconciliation, formula-injection protection, and keeping MOVO financial data isolated by default.
- This is documentation only: spreadsheet runtime implementation, database/RLS integration, event capture, UI, and production behavior are not implemented or verified by this change.
- PR #726, branch `docs/clone-spreadsheets-dashboard-upgrade`. CI passed on the documentation commit; the Documentation Gate failed because this required changelog entry was absent. This entry addresses that gate failure; rerun CI to verify.

## Reconcile the historical audit ledger with main — 2026-12-05

- Preserve the current release summary and restore the October audit as dated evidence. Repair relative links to the archived check records. Documentation only.

## Monitoring checkpoint — 2026-10-30 15:08 Asia/Manila

- Reconciled the central audit ledger with main after merges #713 (coding workspace/time guard), #714 (batched commands and sandbox reuse), and #715 (parallel read-only tools, up to four pictures, up to ten file blocks).
- Exact-head CI and Documentation Gates passed for all three merged PRs; main push CI #41012161842 passed. Full test totals were 1,287/1,286 pass/0 fail/1 skipped for #713; 1,294/1,293/0/1 for #714; and 1,297/1,296/0/1 for #715.
- Production deployment dpl_HiEJFRKoymqDcVX2PMN88GmCtBqY is READY at main SHA 85db3be07e8fa895a835fa7736e2de8ea07b9ed5; root, app.js and creative-intent.js return HTTP 200. This is static delivery evidence, not authenticated feature QA.
- PR #716 adds a planning-only Video Studio adoption backlog with explicit GPL-3.0-only licensing precautions and tenant/project isolation acceptance criteria. Its initial Documentation Gate failed for a missing changelog entry; commit bfc83e87e47e142c5d93096013ade2d4e635958d added the entry, and corrected-head CI #41018566624 plus Documentation Gate #41018566645 passed.
- Rate-limit hardening remains open: src/tools/agent.js limited() returns true when store.rateHit is absent. Supported stores implement the method, so this is a defense-in-depth gap, not a demonstrated production exploit.
- Ledger branch refresh is documentation-only; PR #712 remains open/draft and exact-head validation is required after the current-main reconciliation.
