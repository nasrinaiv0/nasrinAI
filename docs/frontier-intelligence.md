# Frontier Intelligence: Phase 1 and Phase 2 design

Frozen main: 6a55286074c4ba9bcad3742dee94d9cdca38e398 (2026-12-05).
Scope: offline benchmark integrity and capability inventory only. No production
writes, dependencies, model calls, entitlement changes, migrations or merge.

## Reuse inventory

- Routing: src/ai/policy.js, router.js, openrouter-tier-routing.js,
  model-capabilities.js and provider billing. Preserve eligibility, spend,
  privacy and modality checks before evidence-based ranking.
- Planning: src/ai/planning-council.js, policy-injected candidates.
- Execution: src/tools/agent.js, registry.js, confirm.js, src/github/browser-runner.js.
- Context: src/knowledge/memory.js, rag-orchestrator.js, programming-context.js.
- Evaluation: scripts/eval/run.js and coding, quality, redteam suites;
  src/knowledge/quality-benchmark.js and scripts/run-knowledge-benchmark.js.
- Artifacts: public/artifact.js and frame.html. PR #759 adds registry and
  session versions; durable binary artifacts remain separate.

All 19 open PRs inspected at metadata level, not exhaustively code-reviewed:
#740 -> #743 -> #746 -> #747 -> #748 -> #750 -> #751 -> #752 -> #754 -> #756
form the stacked cancellation, checkpoint, workflow and progress chain.
Preserve it. #759 is separate artifacts. #744 -> #749 are UI fixes.
#739 auth; #736 TypeScript; #733 skills; #717 workforce; #716 video;
#712 documentation. All drafts. Exact-head CI, Documentation Gate and
Vercel status for #752 and #759 reported success, not browser acceptance.

## Reproducible evidence

Isolated Vercel desktop, Node 24.22.3: npm ci succeeded; baseline
npm test 1371 passed, 0 failed, 1 skipped. No provider benchmark was run.
Red/green tests reproduce malformed score acceptance and missing catalog,
plus empty, duplicate and sparse evidence. Targeted candidate tests: 16 passed. Full candidate Node tests: 1375 passed,
0 failed, 1 skipped. Browser TypeScript build and secret scan passed. Python
parity tests: 38 passed. Chromium smoke: five viewport sizes, local fake
provider and in-memory storage; consent, input and model menu interactions;
no document horizontal overflow or page errors. Screenshot contact sheet
shows possible pre-existing narrow menu clipping and short landscape overlap;
UI acceptance is not claimed. No UI changes in this branch.
Run offline with no credentials:

    npm run benchmark:knowledge -- --catalog
    node --test test/frontier-benchmark.test.js test/knowledge-benchmark-cli.test.js test/semantic-knowledge-index.test.js
    npm test

Catalog names 14 capability areas and proposed internal measurement methods,
not implemented datasets or authorization. All scores null, status not_run,
official=false. Six-task regex rubric is a smoke gate, not a frontier score.
Structurally valid rows do not prove a model generated answers. Real scores
require trusted runner, exact model ID, pinned dataset/harness, split, revision,
grading, resource limits and evidence. Keep hidden tasks out of retrieval,
prompts, training and public reports. Separate fixture, infra and model failures.

## Phase 2 design (not enabled in production)

Compare model-only, tool-assisted, auto routing and council configurations
on identical held-out tasks and budgets. Ingest signed or independently
verified evidence; reject absent provenance and stale results. Shadow-rank
only eligible routes; abstain without comparable samples. Integrate durable
graphs after reconciling existing workflow PRs; preserve owner checkpoints,
bounded attempts, cancellation and approvals. Reuse artifact and sandbox
services. Benchmark Lab must distinguish not-run, blocked, failed and measured;
keyboard, reduced-motion and device acceptance required.

## Independent review

Challenge scoring invariants, coverage, retrieval failures, catalog truthfulness,
and lack of route activation. Reproduce on Node 22; inspect dependency and
secret gates. Review stacked workflow/artifact changes before integration.
No merge or promotion.

## Phase 2 candidate — 2026-12-05

Frozen parent e0704c22a8aa88a0723eec642edc33c269936728, PR #760.
Default-off server-injected shadow observer uses the existing policy-screened
candidates. It does not dispatch or modify routes, budget, council or approvals.
Sensitive, attachment, tool, MOVO and non-Max/Ultra requests are excluded.
No new public route, provider credentials, dependencies or database changes.

Versioned exact grader, pinned source revision, suite digest, Ed25519 report
signature with independently trusted key, executed identity check, one repair
for malformed output, bounded timeout and total deadline. Incorrect answers
are never retried. Do not store private cases or grading keys in retrieval,
training, logs or git. Trusted executors must enforce cancellation: the runner
cannot forcibly terminate a non-cooperative promise. A signature alone does not
establish dataset independence or truth of the signer's assertions.
Shadow ranks comparable signed provider evidence only: >=30 cases, age <=30 days,
identical suite/profile/revision/tier/time limits, no infra/invalid output,
nonoverlapping 95% Wilson intervals plus a 2-point margin. This is a conservative
heuristic, not a paired significance test. No actual provider scores exist.

Offline Benchmark Lab renders verified non-fixture aggregates. Local CLI:
    node scripts/eval/run-frontier-local.js /path/to/private-manifest.json /path/to/new-output-directory
Manifest: {"suites":[{"version":"...","task":"reasoning","split":"heldout","cases":[{"id":"...","prompt":"...","expected":"..."}]}]}
Use private storage outside the repository; local signer is ephemeral; the
command exports only the public key and calls no providers.

Actual Python-generated private arithmetic and percentage suites: 40/40 each;
0 invalid, infrastructure failures or repairs. Measures unchanged deterministic
logic only, NOT an AI or official benchmark. SHA256 suite digests:
- 36188fc32392881a31872ba60e04bc7881d96589d7598458474014ddefce908a
- f395ea757bd2f4582166d7811210e9b1fc804123866be424b7363bc18428bb8b

Isolated Vercel Node 24.22.3: full regression 1384 passed, 0 failed, 1 skipped.
Chromium: 320x568, 390x844, 768x1024, 1440x900, 844x390; both themes;
10/10 passed, no horizontal overflow, page errors or external requests.
Native details expanded by keyboard and collapsed by pointer. Screenshot
contact sheet inspected via headless capture after desktop relay failed.
Start-aligned grid cards address excess space; browser rerun passed.

Review gate: verify evidence trust boundary, actual executed identity and
cost reservation, no private case contamination, unchanged policy behavior,
failure classifications, accessibility and offline status. Independent Claude
review is prepared, not obtained. Production integration, provider benchmark
execution, persistent Owner Console Lab and advanced task graphs remain pending.
No merge, production migration or publication.

## Frontend coding and browser acceptance

Code now asks for a clear visual hierarchy, reusable styles and components,
coherent loading, empty, error and success states, effective keyboard and
touch controls, and motion that respects `prefers-reduced-motion`. The isolated
[browser tool](github.md#browser-render-test-screenshot-and-recording) renders
current workspace edits and an optional cumulative diff. It reports measured
viewport, overflow, and appearance settings separately from the test exit code.

Run the credential-free frontend reference suite with Chromium available:

```sh
AGENT_BROWSER_EXECUTABLE_PATH=/usr/bin/chromium npm exec --yes --package=agent-browser@0.39.1 -- python scripts/eval/run_frontier_ui.py
```

The reference fixture runs seven checks on each of twelve profiles. Profiles
cover phone, tablet, and desktop in light and dark mode, with standard and
reduced motion. They check measured viewport and responsive layout, theme,
headings and empty-state content, keyboard interaction and visible focus,
touch target size and contrast, and motion duration. A deliberate regression
control injects overflow, removes the focus outline, and ignores reduced
motion. The run fails if those regressions escape detection. The reported
fraction covers this public reference fixture, never feeds shadow routing,
and carries no provider result. Evaluating generated UI requires independently
graded held-out tasks and the existing authorized evidence workflow.

## Phase 3 recovery — 2026-12-05

Recovered the isolated Phase 3 patch from PR #760's final head 2a0aaf43f37ac7816d590afb5a55f5c036a79abf onto main 8e0e7157af27ff3ddc78df6f1837f9cb0566f455. Upstream cancellation safeguards and PRs #752/#759 are preserved.

The isolated operator library requires signed expiring owner/tenant-bound approvals, exact suite digest, source revision, configured direct routes, token limits, and USD micro-unit limits. It uses the existing policy, router, adapters and spend ledger. No fallback, tools, retrieval or council calls during evaluation. Tests exercise the real router, adapter and budget with synthetic transport. No paid provider calls. The trusted operator must supply a private manifest, verified cost ceiling, atomic claim and signing key; injected isolation controls are trusted assertions, not OS sandbox enforcement. No web execution endpoint. Upstream model identity is checked; vendor alias stability is not guaranteed. The attempt allocation is a conservative ceiling, not actual billed cost. Real provider execution, provider-side spending limits, signer trust and independent review remain gated.

Draft migration 089 adds append-only service-only claims and evidence storage with browser-deny RLS and owner-scoped keys. Protected owner session, same-origin POST and explicit import confirmation bind evidence to the owner. Every read re-verifies signatures and schema. Service-role access spans owners; direct client access is denied. Retention, signer rotation and provider claim attestation need release review. Optional FRONTIER_EVIDENCE_PUBLIC_KEY is a trusted Ed25519 public PEM; private keys remain outside Vercel. Unset means not configured. Do not migrate production or enable keys without approval.

Benchmark Lab is integrated into AI Ops Center with genuine verified results, provenance, Wilson intervals and comparable regression history. Browser acceptance used actual dashboard HTML/JS/CSS, real signature/evidence code and intercepted local API transport backed by an in-memory test adapter. Separate HTTP tests cover owner authentication and same-origin import. Two reused private local math suites remeasured 40/40 each; not provider or official frontier scores. PostgreSQL 18.6 full migration suite, SQL permissions/replay and token concurrency checks passed. Chromium mobile 390x844, tablet 768x1024 and desktop 1440x900, light and dark, passed confirmation, rendered cards, keyboard provenance and overflow/page-error checks; actual contact sheet inspected. No live preview browser acceptance or production changes. Independent Claude review pending.

## Phase 3 trust-boundary follow-up — 2026-12-05

Frozen parent 943c7dfa482f8259322a156a5131c699a4676cd5 (PR #764).
No paid calls, production migrations or promotion. Provider-mode execution
fails closed pending independent isolation and verified provider-side spending
ceilings. Explicit Node test-context fixtures are regression only; test flags
are not security boundaries. Import/read accepts signed local evidence only.

Draft 087/088: 90-day insertion-age evidence purge (service role only);
signed timestamps also checked on admission/read. Preserve replay tombstones.
Physical purge needs separate authorized scheduling. Active key for new
imports/claims; up to four previous public keys for historical verification.
Remove compromised keys immediately. Retention is proposed, not legal advice.

Atomic claim RPC binds owner, tenant, approval digest and expiry; direct
service-role claim insertion revoked. Application verifies Ed25519; RPC trusts
service caller, not independent cryptographic verification. No live owner
signing workflow enabled. PostgreSQL 18.6 full scratch migration suite
passed, including 32-way replay (1 accepted, 31 rejected) and token concurrency.

Linux local deterministic runner uses fresh user/network namespace and cleared
environment, 40/40 arithmetic and 40/40 percentages. Host PostgreSQL TCP
connect denied. Not an arbitrary-code filesystem jail or provider sandbox.
Bubblewrap unavailable. Provider-side ceilings remain a hard blocker.

Real Owner Console HTTP and persistent scratch PostgreSQL used a fictional
token verifier and service-role SQL test adapter, not production Supabase or
PostgREST transport. Six Chromium mobile/tablet/desktop light/dark checks
passed and actual screenshot contact sheet inspected. Duplicate import left
confirmation/file active; reproduced then reset both on 409 and refreshed.
All six rechecks passed. Python 38/38, TypeScript browser build, secret scan
and diff check passed. Independent Claude review remains required: privileges,
revocation, replay binding, retention schedule, isolation, provider hard gate,
cost attestation and responsive frontend.

## Final trust acceptance — 2026-12-05

Frozen parent e91c13a0783f09fabbe0d56115625987c90bb73b (PR #764).
No production changes, paid evaluation, provider configuration changes or merge.

The network-only runner exposed host /etc/passwd and /proc/1/status. The
fixed local evaluator stages allowlisted source, Node/runtime libraries and
private manifest in a fresh root; Linux user, mount, PID, network, IPC and UTS
namespaces, read-only root/input, writable output, chroot, dropped capability
bounding set, no-new-privileges, cleared env, file-size and heap caps and
deadline. No shell or host process table. Unsupported namespace setup fails
closed; eight actual probes passed. This is a fixed trusted evaluator, not
a general hostile-code VM or network-enabled provider worker. Committed
evaluator files must match recorded revision. Private outputs stay outside git.
Test: bash scripts/eval/verify-frontier-isolation.sh.

Signer revocation: FRONTIER_EVIDENCE_REVOKED_FINGERPRINTS accepts explicit
lowercase SHA256 SPKI fingerprints. Active revoked key disables admission
and reads; revoked historical keys no longer verify records. Invalid list
fails closed. Existing 90-day admission/read, restricted purge and claim
tombstones preserved. Operator must distribute revocations across instances
and separately authorize physical purge scheduling. PostgreSQL 18.6 full
scratch migrations twice, retention, privilege, token concurrency and
32-way replay (1 accepted, 31 rejected) passed.

Independent signed spend observation verifier rejects wrong approval,
scope, stale data, duplicate provider, soft alerts, unknown overshoot bound,
non-dedicated scopes, insufficient headroom or aggregate ceiling above
authorization. Distinct approval and attestor keys. Synthetic tests only.
A signature attests the observer, not vendor truth.
OpenAI: https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform
Hard enforcement must be explicitly enabled; tracked spend can overshoot.
Anthropic: https://platform.claude.com/docs/en/manage-claude/workspaces
No account-specific ceiling or bounded overshoot verified. Keep provider
execution and evidence admission closed.

Real isolated Auth/PostgREST: GoTrue v2.199.0 source commit
0725a1d90cd9fbbb2a26f3baf18afd400a436f66 built with Go 1.27.4 locked
modules; 78 Auth migrations passed. PostgREST 16.7 official Linux archive
SHA256 c1c292f547fba55bf42f1328124d317f56116242382375ed069eee0d9216805e.
Dedicated scratch PostgreSQL 18.6, random local credentials, no hosted
project connections. Auth role database search_path auth,public,extensions;
REST authenticator noinherit, member of anon/authenticated/service_role.
App migrations applied on real Auth schema. Opt-in
scripts/eval/frontier-auth-browser-acceptance.mjs uses real Auth verifier
and REST store, loopback prefix translation (no mocked responses), actual
signup JWTs, owner session, non-owner/direct role denial, wrong-owner and
cross-origin rejection, persistent signed local evidence and duplicate
rejection. Six Chromium mobile/tablet/desktop light/dark checks passed,
keyboard provenance, no horizontal overflow or page errors; contact sheet
inspected. Local services only, not production hosted acceptance.
