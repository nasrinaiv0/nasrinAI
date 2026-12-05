# NasrinAI — Claude Handoff & Progress Snapshot

> Original status audit 2026-10-18; this is a running record. The latest reconciled snapshot is 2026-10-30. Historical entries may be stale; always follow the current audit report, GitHub PR state, CI, deployment, and database evidence. See [claude-code-handoff.md](claude-code-handoff.md) for the upgrade backlog and [CLAUDE_MASTER_PLAN_INDEX.md](CLAUDE_MASTER_PLAN_INDEX.md) for the plan index and continuity rules.

Last updated: 2026-10-30
Repository: https://github.com/nasrinaiv0/nasrinAI

## Production reconciliation update — 2026-10-30 (direct Supabase changes)

**Latest observed database status:** migrations `068_user_owned_integrations`, `079_tenant_hybrid_knowledge`, and `083_explicit_deny_server_only_tables` were applied successfully to production Supabase after the user explicitly asked to execute the updated repair plan. Do not rely on the earlier historical lines below that say these changes are pending; this dated update supersedes them for these three migrations.

- `068_user_owned_integrations` — **Implemented (schema only)**. Both `public.integration_connections` and `public.integration_oauth_states` now exist. RLS is enabled; explicit `server_only_deny_browser` policies deny `anon` and `authenticated`; table privileges are revoked from browser roles; `service_role` retains access. Migration registry entry version: `20261029225506`. Application-level OAuth/credential persistence and ownership behavior have not been exercised end-to-end.
- `079_tenant_hybrid_knowledge` — **Implemented (schema only)**. `knowledge_chunks.embedding` and `embedding_model` exist; `knowledge_chunks_embedding_hnsw` exists; `search_knowledge_hybrid` exists as SECURITY DEFINER with fixed `search_path=pg_catalog, public, extensions`; routine privileges observed for `postgres` and `service_role`, with browser roles revoked. Registry version: `20261029225531`. Semantic embeddings are not populated/validated by this schema change; runtime retrieval remains **Not verified**.
- `083_explicit_deny_server_only_tables` — **Implemented (security hardening)**. Explicit false policies now exist for `anon` and `authenticated` on `knowledge_learning_runs`, `openrouter_generations`, and `public_technical_chunks`; no table privileges were found for `PUBLIC`, `anon`, or `authenticated`. Registry version: `20261029225602`. Supabase security advisor no longer reports the three RLS-enabled/no-policy findings.
- **Still Blocked:** leaked-password protection remains disabled. The available Supabase connector exposes no Auth security-settings mutation, so this must be enabled through the Supabase Dashboard's Auth password-security settings by an authorized owner.
- **Still Not verified:** migrations `080_owner_console_dashboard`, `081_owner_console_api_keys`, and `082_user_message_recall` have relevant functions/indexes present in the live schema, but their migration registry entries are absent and exact definition parity has not been established. Do not blindly replay 080: its repository migration sets `search_path=public, pg_temp` on a SECURITY DEFINER dashboard function; review and harden that definition before reconciling history.
- **Still Not verified:** end-to-end integration connection/OAuth flows, tenant hybrid retrieval, memory opt-in behavior, owner dashboard/API-key UI, PR #702 and #703 conflict resolution, and production app behavior.
- **Test/deployment boundary:** these were direct production database changes. Migration runner success and read-only catalog/advisor verification are confirmed; no app test suite or end-to-end test was run for these DB changes. No GitHub PR was merged and no Vercel deployment was initiated as part of this pass.
- **Environment constraint:** Supabase development branches are unavailable on the current Free plan; the approved `$0.01344/hour` branch could not be created. No separate test project was created.

Detailed evidence and exact SQL: [production schema repair progress](audits/PRODUCTION_SCHEMA_REPAIR_PROGRESS_2026-10-30.md).


## How to use this file
Read this before making changes. Treat GitHub's current `main`, open PRs, workflow results, and Vercel deployment state as the source of truth. Do not assume an open PR is merged or that a successful deployment status means every test passed. Inspect the actual diff and run the applicable checks before changing code.

## Working rules
- Quality and security take priority over speed. Avoid speculative fixes and broad refactors when a narrow fix is safer.
- Never claim tests, deployment, OAuth, or UI behavior are verified unless the relevant evidence was checked.
- Keep environment configuration in Vercel; do not introduce hardcoded production secrets or default secret values.
- Preserve authentication, Supabase RLS, provider routing, streaming, and plan/rate/token limits when modifying adjacent code.
- Treat provider permissions as least-privilege. Read/write checkboxes describe requested access only; actual grants must be confirmed by provider OAuth scopes.
- Never expose OAuth tokens or secrets to the browser/model. Write operations need server-side authorization, audit logging, and explicit user confirmation.
- Keep user-facing UI premium, restrained, consistent, accessible, responsive, and especially reliable on mobile Safari.
- After each meaningful change, update this handoff with the PR, commit, test state, limitations, and next steps so Claude can resume without guessing.

## Current verified state — 2026-10-30 04:26 Asia/Manila

- **Main:** 3a2c705461ac5b9920191ef67e5b25213dff0222 (merge of PR #692).
- **Production deployment:** Vercel reports deployment dpl_GkNLFAzWEnU2Sb8okP4X5an1iJSE as READY at the same commit. READY is not end-to-end functional verification.
- **Critical DB blocker:** migration 068 is missing from the production registry, and public.integration_connections / public.integration_oauth_states are absent even though current main queries integration_connections. See [the detailed audit](audits/NASRINAI_PROGRESS_AUDIT_2026-10-30.md).
- **Migration drift:** migration 079 is absent from the registry; existing `knowledge_docs.tenant_id`, `knowledge_chunks.tenant_id`, and `knowledge_chunks_tenant_idx` are present, but `embedding`, `embedding_model`, `knowledge_chunks_embedding_hnsw`, and `search_knowledge_hybrid` are absent. Migrations 080/081 are absent from the registry even though their owner-console functions exist and have service_role-only execution grants. Do not blindly replay migrations.
- **Open PRs:** #693–#698 have passing CI and Documentation Gate on the observed heads but are not merged; #695 addresses the no-database dev-start regression. Draft PRs #651, #652, and #673 have a failing Documentation Gate because docs/pr-change-log.md is absent from the current PR diff.
- **Security:** Supabase still warns that leaked-password protection is disabled (documented as owner-deferred); three RLS-enabled server-only tables have no policies and no anon/authenticated SELECT/INSERT grants, with service_role grants present.
- **Unverified:** owner-console/API-key live flows, universal integration persistence, tenant-hybrid retrieval, coding/reasoning benchmark baseline, hourly learning invocation, and live media/provider end-to-end behavior.
- **Scope boundary:** this handoff and scheduled audit cover only NasrinAI. MOVO/MOVI workstreams and product-specific changes are excluded.

Read [NASRINAI_PROGRESS_AUDIT_2026-10-30.md](audits/NASRINAI_PROGRESS_AUDIT_2026-10-30.md) before acting on historical status entries. The 04:26 refresh rechecked current PR heads/gates and live schema metadata (audit report commit de171326b2be76bf42ff1119226b0542dc37c1c6); the new documentation head must pass fresh CI and Documentation Gate checks before merge.

## Historical task snapshot — plugin settings mobile layout (2026-10-18)
### PR #383
URL: https://github.com/primusco20/nasrinAI/pull/383
Branch: `fix/plugin-settings-mobile-overlap`
Base: `main`
Latest known head at snapshot: `ebaf14a049008e14ce0a997200bf9f83d955188c`
Status at snapshot: open, not merged.

Purpose: fix overlapping/inconsistent text in per-app plugin settings shown in mobile Safari screenshot. CSS changes in `public/app.css` give account and information rows independent grid columns, allow safe wrapping, stack values under labels at widths <= 420px, and normalize spacing/line heights/action button wrapping. A regression test was added to `test/github.test.js`.

Validation observed on 2026-10-18:
- Vercel status for the PR head: success.
- GitHub Actions CI workflow run #2721: completed successfully.
- This does not prove live iPhone rendering has been manually verified. Check the PR is still on the same head and all required checks remain green before merging. Then inspect the settings page on mobile Safari and desktop.

## Recent plugin settings / access work
### PR #382
PR #382 was previously reported merged. It added per-app access settings and scoped Google OAuth authorization options. Verify current `main` before relying on exact implementation details.
- Gmail scopes: read-only (`gmail.readonly`) and write-capable (`gmail.modify` plus `gmail.send`).
- Calendar scopes: read-only (`calendar.readonly`) and event-write (`calendar.events`).
- OAuth scopes alone do not implement send/modify actions. Current tools may remain read-oriented until dedicated safe server-side write endpoints, confirmation UX, and audit logging are implemented.
- Other providers need provider-specific OAuth/API/tool support before their permissions can truthfully be shown as granted.
- UI should display access based on scopes actually granted by Google, not merely the requested setting.
- A settings-sheet bug was identified where opening Plugins could leave both `#pluginsList` and `#pluginCatalogSettings` visible; ensure the panel state is reset when reopening.

## Earlier plugin catalog work
### PR #378 and follow-up history
- Requested removing the Google Cloud catalog entry and adding Google Meet, Google Keep, Google Search, and Google Maps.
- Catalog entries were placeholders / “Coming soon” unless provider APIs, OAuth, and tools were implemented. Do not represent catalog presence as a functioning integration.
- Product icon implementation used Simple Icons CDN URLs; do not call them verified official Google-approved assets without checking source and branding requirements.
- Google Keep API support and Google Search implementation approach require verification before promising functionality.

## Chat answer citations and follow-up forms
The user requested:
- Replies should include resources/citations, especially when data comes from the internet.
- Clarifying follow-up questions should be organized in bullet points like ChatGPT, while preserving free-text answers and letting users select suggested answers.
When implementing, preserve keyboard/mobile accessibility, source attribution, and user ability to type custom answers. Test both structured suggestions and free-text entry.

## Broader product constraints
- NasrinAI settings should consistently expose settings for catalog apps that are actually implemented, including account connection, reconnect/disconnect, configure access, requested read-only/read-write permissions, and app information.
- Avoid false “connected” state for unsupported integrations.
- Main buttons and critical flows must not regress; run the relevant regression suite.
- Keep all production environment values in Vercel; do not add hardcoded env defaults.
- Security and quality are more important than speed.

## Other tracked work (historical; re-check GitHub before acting)
- PR #363: performance optimization handoff document; prior context said open and documentation-only. Baseline audit and measured optimization were still required; no Lighthouse/performance results should be assumed.
- PR #365: documentation-only master summary; prior context said open and mergeability needed review.
- PR #366: production-quality upgrade documentation; prior context said open, required checks pending.
- PR #352: Vercel-only environment configuration and OCC AI voice front desk planning; prior context did not establish it was merged or deployed.
These statuses are historical snapshots and may have changed.

## Immediate next steps for Claude
1. Fetch current `main`, PR #383 diff/head, and current required-check results.
2. Confirm PR #383 CSS and test match the intended settings markup; run full CI and relevant tests.
3. Check mobile layout at narrow widths and desktop, including long account/provider names and action buttons.
4. Merge only if checks pass and diff is safe; otherwise fix the failing check without unrelated changes.
5. After merge, verify the actual deployment and mobile rendering. Do not claim visual verification unless it happened.
6. Update this file with final PR/merge/deployment/test status and the next concrete task.


## Update — plugin account entry and provider-family categorization (2026-10-18)
### Follow-up to PR #382
PR #382 is already merged into `main`; merged PRs cannot be edited. Follow-up changes are being prepared on branch `feat/plugin-family-categories-add-account` for a new PR.

Changes in this follow-up:
- Corrected plugin family classification explicitly: Google apps (including Gmail, Google Calendar, Drive, Meet, Keep, Search, Maps, and Google Team) map to Google; Outlook, OneDrive, Teams, Excel, and PowerPoint map to Microsoft; Canva is classified under Design; Facebook, Instagram, Threads, X, Messenger, and WhatsApp are Social & messaging; GitHub is Developer tools.
- Moved Canva out of the Microsoft catalog section and gave it a Design section.
- Added an Add account action to the plugin settings account area for supported integrations.
- Safety limitation: current Google connection handling stores one connected account for the integration. When that account is already connected, Add account explains that multi-account linking is not implemented and does not launch OAuth or replace the current account. True multi-account support requires backend token storage keyed by provider/account, account selection, isolated authorization state, disconnect-one-account behavior, and security tests.
- Added regression tests for provider-family classification, Add account markup, and the one-account guard.
- These changes are not yet merged. Run full CI and inspect the diff before merge. Do not claim multi-account support until the backend is implemented and verified.


### CI failure fix — PR #384 (2026-10-18)
- CI run #2730 failed in the Node test job; database tests and dependency audit passed, and Vercel status was successful.
- The single failing test was `plugins: catalog apps are grouped by provider family and add-account is guarded`. The implementation correctly uses the quoted object key `'Google Calendar': 'Google'`, but the test expected the invalid unquoted form `Google Calendar: 'Google'`.
- Corrected the test assertion to match the actual valid JavaScript key. No runtime application code was changed for this test-only fix.
- Commit: `d6a941a9f2b0e83026faf892250e3dbd813b387a`.
- Re-run CI and confirm all checks pass before merging; results for this new commit are pending.


## Update — plugin accordion, account actions, and catalog cleanup (2026-10-18)
- Removed the legacy Google Team pseudo-plugin from the Google catalog; Team remains a workspace Settings feature.
- Google plugin cards now enforce a single-open accordion: opening one collapses the others.
- Consolidated connect/disconnect into one state-aware action for supported Google integrations. Connected apps show a disconnect action; disconnected apps show connect.
- Improved small-screen plugin action wrapping and catalog row wrapping.
- Add-account limitation remains: the Google connection table/API is keyed to one row per tenant/user and the OAuth callback upserts on that key. The UI now explicitly avoids launching OAuth from Add account while multi-account storage is unsupported, preventing accidental replacement. True Add account requires a schema/API migration to provider/account-keyed rows and per-account token selection/disconnect before safely enabling it.
- PR #384 was already merged; these changes are being committed directly to main rather than creating another PR, per request. Tests and deployment status must be checked after these commits.

- Follow-up implementation note: removed the legacy extra click listener so the single state-aware connect/disconnect control cannot launch connect and disconnect handlers together. Latest direct-main commit: `705492d00ca5c9aebfc50e3878f819fc50327012`. At last check Vercel status was pending and no PR-triggered workflow runs were returned for this direct-main commit; do not claim deployment or tests passed until verified.


## Update — independent Google app connections and stale test (2026-10-18)
- Fixed `test/google-team-settings.test.js`: its Google catalog assertion still expected the removed `Google Team` pseudo-plugin.
- Changed Google connection storage to use a `service` key per user/tenant and added independent Gmail/Calendar status, OAuth callback upserts, token refresh updates, and service-scoped disconnects. Existing encrypted token payloads retain the existing AAD so the migration can duplicate the prior connection safely.
- Added migration `042_google_service_connections.sql` to split the legacy connection row into Gmail and Calendar rows according to existing granted scopes, and change the primary key to `(tenant_id,user_id,service)`. Apply this migration to Supabase before deploying the backend code; until it is applied, the new endpoints cannot work.
- Gmail and Calendar UI now load status independently and disconnect only the selected app. The legacy `both` OAuth choice maps to Calendar; new UI flows use the per-app service values.
- Migration 042 is live in production Supabase (checked read-only on 2026-10-18: `google_connections` primary key is `(tenant_id, user_id, service)`). CI and Vercel results for the code remain to be confirmed per PR.


- Final test correction commit: `8e1d11b397d0ab27c864e344020746f1b0224492`; the Google catalog regression now asserts Google Maps remains and Google Team is absent. Latest observed Vercel status is pending; no PR-triggered workflow runs were returned by the status wrapper. Full CI has not been confirmed.

## PR #385 conflict resolution handoff (2026-10-18)
- PR #385 branch diverged from `main` (8 commits ahead, 21 behind). The current `main` already contains the Google Team catalog removal and stale-test correction; preserve current main application code and tests.
- Reapply only the Team directory copy changes to `public/index.html` and record this conflict resolution. Do not overwrite newer `main` app code with stale PR snapshots.
- Team directory remains browser-local/account-scoped; it is not yet automatically consumed by every integration.
- Validation required after conflict resolution: run CI and verify the mergeability status before merging.


## Plugin settings layout cleanup (2026-10-18)
- Removed Google Meet, Google Keep and Google Maps from the lower generic catalog because their per-app connection cards already render in the upper plugin list. The independent connection cards and their status/actions remain intact.
- Kept Google Search in the Google catalog because it is a distinct entry and is not one of those existing connection cards.
- Added a separate **Developer tools** group with GitHub, Vercel, Render, Supabase and Cloudflare, each opening its official dashboard in a new tab.
- The separate GitHub coding connection card and its OAuth/account controls remain unchanged. The developer-catalog GitHub row links to GitHub; it does not claim Vercel, Render, Supabase or Cloudflare are connected to NasrinAI.
- Preserved Microsoft, Design, and Social & messaging catalog entries.
- Validation is pending: run the targeted and full tests in CI, then visually verify the layout in iPhone Safari before merging or deploying.

## Plugin read/write capabilities (PR #386, 2026-10-18)
- Added Gmail message reading, sending, and read/unread status updates, plus Google Calendar event updates and deletion.
- All external mutations use the existing server-side one-time confirmation flow; model output cannot approve its own action.
- Each operation checks the current user's actual Google OAuth scopes before calling the provider. Missing or insufficient scopes fail closed; tokens remain server-side.
- Added regression coverage for tool registration, Gmail send payloads, denied scopes, Calendar deletion, and incomplete event-time validation.
- Catalog-only providers remain clearly marked as unsupported/coming soon until provider-specific functionality is implemented.
- Local validation: `npm test` passed 687 tests with 1 skipped. CI must also pass before merge; production OAuth verification and configuration remain separate requirements.


## Production quality and anti-vibe-coding upgrade (PR #366)

- **Specification:** [NasrinAI Production Quality & Anti-Vibe-Coding Upgrade](nasrinai-production-quality-anti-vibe-coding-upgrade.md).
- **Goal:** make NasrinAI look intentionally designed and professionally engineered: routing, SEO, metadata, 404 handling, favicon and share images, performance, console and source-map hygiene, copy integrity.
- **Status (2026-10-19):** partly implemented. Done: 404 page, `robots.txt`, `sitemap.xml`, page descriptions, canonical and share tags (#405, see [seo.md](seo.md)); unstyled FAQ and registry pages fixed (#431); performance measured (#432, see [performance-baseline.md](performance-baseline.md)). Not done: route inventory, structured data, source-map and console review, live verification of the 404 page and the `www` redirect.
- **Constraints:** audit before changing architecture; preserve behaviour and security; no hardcoded production configuration; use Vercel environment variables.
- **Acceptance:** section 13 of the specification. Record evidence, tests, remaining risks and deployment verification before marking anything complete.


## Continuous Intelligence / Hourly Learning — 2026-10-29

- Detailed upgrade: [nasrinai-continuous-intelligence-upgrade.md](nasrinai-continuous-intelligence-upgrade.md).
- Branch: `feat/continuous-intelligence-hourly-learning`.
- Initial implementation adds a curated official programming documentation source registry and a protected hourly route using the existing crawler. Queue insertion is intended to be idempotent so hourly seeding does not reset crawl scheduling.
- Target behavior: retrieve trusted knowledge for relevant tasks, evaluate coding/reasoning outcomes, and promote only validated, privacy-safe improvements. Database ingestion alone is not model training; fine-tuning remains a separate later phase.
- Status: in progress. Run CI and inspect the final diff; confirm the deployed cron and live Supabase schema before production claims.


## Continuous Intelligence and hourly learning — deployed baseline; phase 2 open — 2026-10-29

- **Status:** PR #674 is merged and the Vercel production deployment is READY. CI #7706 passed 1,189 Node tests (1,188 passed, 0 failed, 1 skipped), database tests, dependency audit, OpenRouter activity-sync tests, JavaScript syntax checks, and secret scanning. Documentation Gate #1808 passed.
- **Runtime evidence:** Live Supabase contains 19 indexed `owner_seed` queue rows and 41 official-host pages; the latest official page fetch observed was 2026-10-28 22:35 UTC. This verifies that official crawl data exists, but does not by itself prove the exact hourly Cron invocation or a successful authenticated OCC request.
- **Security:** Live crawl tables exist; RLS is enabled and anonymous/authenticated policies deny access. The claim function has a fixed search_path and execution grants limited to service_role/postgres. Migration-history drift remains: objects exist but migration 044 is absent from the migration list. Do not blindly reapply migration 044.
- **Deployed behavior:** Curated official programming seeds, protected hourly queue seeding, idempotent queue insertion, same-host traversal for owner-seeded sources, bounded locally ranked keyword retrieval for platform coding questions, official HTTPS host allowlisting, secret-pattern exclusions, untrusted-context handling, source citations, and an owner-only OCC panel/API with bounded metadata samples.
- **Known gaps:** Current retrieval is keyword-based, not semantic/vector RAG, and does not train model weights. Production schema has no enabled `vector` extension; existing `knowledge_docs`/`knowledge_chunks` require tenant IDs, so global public docs must not be mixed into tenant-owned records. Semantic index requires a reviewed schema/permission boundary and embedding-provider cost controls. Direct cron-invocation/OCC runtime evidence, persistent per-run history, and a fixed coding/reasoning evaluation benchmark remain open.
- **Next:** Confirm a successful hourly route invocation and authenticated OCC response from production logs; reconcile migration history; design a separate RLS-protected public-doc index or explicit public scope; select an embedding provider and budget; implement semantic retrieval and fixed benchmark only after security review.


## Continuous Intelligence full-text indexing follow-up — in development — 2026-10-29

- **Scope:** Add idempotent, content-hash-aware ingestion of trusted crawler pages into the existing platform knowledge search, rather than relying only on the crawler keyword fallback.
- **Implementation:** Migration 076 adds managed-document content hashes and a service-role-only SECURITY DEFINER upsert RPC with fixed search_path, platform-tenant validation, HTTPS URL validation, chunk size/count limits, and a 200-document cap. The server indexer filters to the official host allowlist and processes up to five changed documents per hourly run.
- **Retrieval:** Uses existing knowledge_docs/knowledge_chunks and search_knowledge full-text ranking. Public docs are labelled untrusted reference data. This is full-text RAG, not vector embeddings or model-weight training.
- **OCC:** Extends owner-only telemetry with managed knowledge-document sample count and latest indexed timestamp, without returning page bodies or raw errors.
- **Validation:** Migration/database regression tests and unit tests have been added; CI and Documentation Gate are pending on the follow-up PR.
- **Rollout gate:** Do not merge or deploy until CI passes. Apply migration 076 to production only after CI; then verify RLS/grants, idempotent indexing, and actual search_knowledge retrieval. Existing migration-history mismatch for crawler migration 044 must not be “fixed” by blindly rerunning it.
- **Remaining:** Semantic embeddings/vector ranking, persistent per-run history, a measured coding/reasoning benchmark, and optional fine-tuning remain separate phases.


## Continuous Intelligence full-text indexing — deployed — 2026-10-29

- **Status:** PR #678 merged as `df7f9f1ecef8e2dc8409cadf22ff682cc737f723`; production Vercel deployment `dpl_2YBLzFCp62TnyxDqiHWq15g8a5Zy` is READY.
- **Migration 076:** Applied to production. Verified `source_content_hash`, the unique partial index, and the SECURITY DEFINER RPC with fixed search_path; execution is denied to anon/authenticated and granted to service_role.
- **Implementation:** Trusted HTTPS crawl pages are hashed, chunked, and upserted into the existing platform knowledge store; changed pages refresh their chunks; legacy illustrative examples can be upgraded in place. Up to five changed docs are indexed per hourly run.
- **Validation:** CI #7753 passed: 1,191 passed, 0 failed, 1 skipped out of 1,192 Node tests; database tests, dependency audit, OpenRouter activity-sync tests, syntax check, and secret scan passed. Documentation Gate #1818 passed.
- **Still to verify:** The first post-deployment hourly run, real indexed-doc counts, and retrieval impact in live platform answers. Semantic embeddings/vector ranking, persistent per-run history, and a measured coding/reasoning benchmark remain follow-up phases.


## Draft PR review — 2026-10-29

- Closed as outdated/duplicate: #543 (superseded by main), #631 and #635 (duplicate PR audits), #626 (dated audit snapshot).
- Kept as drafts: #409 (integration security; conflicts in `src/main.js`, `src/routes.js`, changelogs; decide whether its vault replaces the GitHub/connector encryption), #652 (video adapter; tests pass but nothing calls it yet), #673, #671, #651, #650, #599 (docs/plans; most conflict only in `docs/pr-change-log.md`).
- PR statuses for #352, #363, #365, #366 above are historical; recheck GitHub before relying on them.
- Docs aligned with code: `docs/community-learning.md` now matches migration 075 and the Privacy Notice (Guest notice grant, no routine expiry for screened examples); Privacy Notice header set to version 2026-10-28 to match `LEGAL_PRIVACY_VERSION`.
- Repository moved to `nasrinaiv0/nasrinAI` (old `primusco20/nasrinAI` URLs redirect; `gh api repos/...` fails on the redirect, use the GitHub MCP tools).


### Follow-up — owner dashboard SECURITY DEFINER search path (2026-10-30)

- Applied migration `084_harden_owner_dashboard_search_path` (registry version `20261029225731`) to set `public.owner_console_dashboard(integer)` to `search_path=pg_catalog, pg_temp`, replacing the riskier `public, pg_temp` setting.
- Source file: `db/migrations/084_harden_owner_dashboard_search_path.sql`; detailed record: `audits/PRODUCTION_SCHEMA_REPAIR_PROGRESS_2026-10-30.md`.
- Migration runner returned success. Read-only catalog verification confirmed `search_path=pg_catalog, pg_temp`. Owner dashboard auth, endpoint behavior and UI remain **Not verified**.


## OCC Recent Activity repair — 2026-10-30

- **Production repair implemented:** migration `085_restore_owner_console_automation_schema` restores the canonical server-only `automation_workflows` and `automation_runs` tables required by the existing owner dashboard function. Production registry version: `20261029230728`.
- **Root cause:** `owner_console_dashboard(7)` failed with PostgreSQL `42P01` because `public.automation_runs` was missing. The dashboard had existed; blindly replaying migration 080 was not the fix.
- **Verification:** dashboard SQL now executes and returns a JSON object with 7 daily series points and 12 recent-activity entries. Both automation tables have RLS enabled, explicit deny policies, and no `anon`/`authenticated` SELECT grants. Tables are empty; no fake activity was inserted.
- **Source and evidence:** `db/migrations/085_restore_owner_console_automation_schema.sql`; `docs/audits/OCC_AUTOMATION_SCHEMA_REPAIR_2026-10-30.md`.
- **Still not verified:** hosted owner-console browser/API smoke test and deployment. Migration history for 080–082 still needs exact source/live definition reconciliation. Do not fabricate registry records or blindly replay those migrations.


## OCC automation label correction — 2026-10-30

- Corrected the Owner Command Center automation navigation label from `Automation (NCC)` to `Automation & Jobs` and the Search/Traffic-adjacent automation mini-report label from `Automation (NCC)` to `Automation`.
- Scope is limited to OCC presentation labels in `src/owner-console.js` and `public/owner-console.js`. Actual NCC (Nasrin Client Connect) links, routes, API identifiers, and product features are intentionally unchanged.
- UI source correction committed on `fix/occ-automation-label-2026-10-30`. Production deployment and browser verification remain pending; do not claim the hosted screenshot is fixed until deployed and checked.


## Clone Spreadsheets dashboard module — requirements documented; runtime not verified (2026-10-31)

- **Specification:** [Clone Spreadsheets dashboard upgrade](architecture/clone-spreadsheets-dashboard-upgrade.md); tracking entry: [Master Plan Index](CLAUDE_MASTER_PLAN_INDEX.md).
- **PR:** [#726 — docs: specify Clone Spreadsheets dashboard upgrade](https://github.com/nasrinaiv0/nasrinAI/pull/726). Documentation-only scope; do not infer app implementation or production readiness from this PR.
- **Product scope:** dedicated dashboard spreadsheet workspace with multi-sheet grid, safe formulas, import/export, business templates, and permissioned AI query/update/report tools. Automatically project receptionist activity, leads, bookings, sales/orders, and verified payment events without replacing canonical source records.
- **Security/data boundaries:** reuse existing NasrinAI auth/Supabase conventions after audit; enforce tenant RLS and server-side authorization; prevent formula injection/resource exhaustion; minimize customer PII; preserve product isolation and keep MOVO financial data separate by default.
- **Reliability requirements:** stable source IDs, idempotent upserts, durable event/outbox pattern where feasible, bounded retries, dead-letter tracking, controlled replay, reconciliation, and visible sync status.
- **Implementation order:** (0) audit current dashboard routes, schema, RLS, canonical entities, and event hooks; (1) secure workbook foundation; (2) grid/templates/import/export; (3) event capture/recovery; (4) AI tools/reporting; (5) full regression/security/deployment verification.
- **Current status:** requirements and acceptance criteria documented. Existing architecture audit, application code, migrations, feature tests, CI result for PR #726, deployment, and production behavior are **not verified** by this change. No claim that the feature is implemented or live.
- **Next action:** implementation must start with Phase 0 evidence and update this running record, the index, detailed spec, and change log at each meaningful milestone. Include exact files/routes/schema/policies, migration reconciliation, test commands/results, deployment evidence, remaining gaps, and status labels: Implemented / Partially implemented / Not implemented / Not verified.


## Clone Spreadsheets dashboard module — documented, runtime not verified (2026-10-31)

- Specification: docs/architecture/clone-spreadsheets-dashboard-upgrade.md; PR #726 is documentation-only.
- Scope: dashboard spreadsheet workbooks/grid, safe formulas and import/export, business templates, and permissioned AI query/update/report tools. Project receptionist activities, leads, bookings, sales/orders, and verified transaction events without replacing canonical records.
- Guardrails: audit existing routes/schema/RLS/event hooks first; enforce tenant isolation and server authorization; protect imported/exported data; minimize PII; keep MOVO financial data isolated by default.
- Reliability: stable source IDs, idempotent upserts, durable event delivery where feasible, bounded retries, failed-event visibility, controlled replay, and reconciliation.
- Phases: audit; secure workbook foundation; spreadsheet workflows; event capture/recovery; AI tools/reports; production verification.
- Status: requirements documented. Application code, migrations, feature tests, CI result, deployment, and production behavior are not verified by this change. Do not claim the feature is live. Implementation must start with Phase 0 audit and record exact evidence and remaining gaps.


## Unified User Dashboard & AI Workforce architecture — 2026-10-30

**Status: Architecture documented; implementation not started/verified by this documentation change.** Target document: [unified-user-dashboard-ai-workforce.md](architecture/unified-user-dashboard-ai-workforce.md).

- Scope: `dashboard.nasrinai.com`, user workspaces for NasrinAI, MOVO, NasrinAI Connect, NasrinAI Code, NasrinAI Studio, NasrinAI Cloud, NasrinAI Receptionist, NasrinAI Client Connect, Library, Projects, AI Workforce Builder, and CRM & Business Operations.
- Architecture decision: use a shared experience shell, control plane (identity/authorization, entitlements, projects, versioned agent/workflow configuration, integrations, budgets), and execution/data plane (existing orchestrator, tool broker, bounded workflow workers, CRM service, usage/billing, observability). Reuse current Node.js/Vercel, Supabase, auth, orchestrator, and metering where verified; no framework rewrite or duplicate foundational services by default.
- AI professions are versioned configurations, not separate foundation models or privileged identities. Tool calls are authorized server-side. Lifecycle: draft → validate → test → review → stage → approve → deploy → monitor/rollback.
- CRM uses a metadata-driven grid and shared record service, not a hardcoded schema per profession. Required Attention must be based on real events/rules and deduplicate alerts.
- Recruitment example covers approved-source research, source provenance, job-related evidence, deduplication, recruiter review, and constrained outreach; no access-control bypass or automated final hiring decisions.
- Safety gates: tenant/project isolation, RLS/grants review, API key hashing/revocation/scopes, sandboxed code, bounded async jobs, idempotent side effects and billing, server-enforced quotas, preview isolation, approval for consequential actions, privacy/retention controls, sanitized audit logs.
- Implementation phases: repository/schema audit; dashboard foundation; projects/configuration registry; AI Workforce Builder; workflow runtime + CRM; product/API integrations; usage/billing; production readiness.
- Naming risk to resolve during audit: existing docs distinguish NasrinAI Connect (website/widget integrations) from NCC/Nasrin Client Connect (CRM/client management/automation). Do not silently rename or merge these products.
- Validation: documentation-only change. No code, migrations, production configuration, tests, deployment, or feature completion verified by this change. Audit repository contracts and existing schema before implementation.

## Historical audit ledger

The [master change ledger](engineering/MASTER_CHANGE_LEDGER.md) preserves the dated October 30 monitoring and release evidence.
