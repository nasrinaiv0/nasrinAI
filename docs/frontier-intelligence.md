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

## Phase 2 (not enabled)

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
