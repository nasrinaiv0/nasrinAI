# Offline change scope preflight and upstream adoption review

Frozen NasrinAI main: a8c20824bd3aeb432efba404de736e03ec2bf492
Upstream awesome-llm-apps: 6927eee5c8d460b17bf44c05915d15ca9bd94098
Root upstream LICENSE: Apache-2.0. No upstream source copied or installed.

## Gap review (targeted, not exhaustive)

The upstream README catalog, selected source excerpts and dependency manifests were inspected. NasrinAI already has policy-backed multi-model planning (src/ai/planning-council.js), provider eligibility and spend controls, RAG (src/knowledge/rag-orchestrator.js), memory, MCP (docs/mcp.md), signed held-out shadow evidence (src/ai/frontier-shadow.js), and Python migration plan (docs/python-ai.md). Do not replace them or create a competing orchestration engine. Existing review skill provides prose guidance but the targeted search found no matching exact-path offline CLI. Preserve open drafts #752, #759 and #764.

Upstream advisor-orchestrator-worker uses a permission-bypass CLI flag and API fallback; an empty working directory is not isolation. Reject this execution pattern. Upstream skill optimizer uses a caller-selected model and writes GOOGLE_API_KEY into process-wide environment; never import this path or enable live calls. Trust-gated team illustrates hash chaining; local trust scores and self-generated hashes are not independent authorization or immutable evidence. Reuse existing policy and signed evidence. Corrective/typed RAG, knowledge graphs, scheduled agents and generative UI are review candidates, not verified missing features. Keep retrieval tenant-scoped, separate held-out data, and route any future workers through existing spend and approval checks. No provider scores or external authorization claims.

Source references:
- https://github.com/Shubhamsaboo/awesome-llm-apps/tree/6927eee5c8d460b17bf44c05915d15ca9bd94098/agent_skills/scope-creep-detector
- https://github.com/Shubhamsaboo/awesome-llm-apps/tree/6927eee5c8d460b17bf44c05915d15ca9bd94098/agent_skills/advisor-orchestrator-worker
- https://github.com/Shubhamsaboo/awesome-llm-apps/tree/6927eee5c8d460b17bf44c05915d15ca9bd94098/agent_skills/self-improving-agent-skills
- https://github.com/Shubhamsaboo/awesome-llm-apps/tree/6927eee5c8d460b17bf44c05915d15ca9bd94098/advanced_ai_agents/multi_agent_apps/trust_gated_agent_team

## Candidate

First-party, Python standard library only. Compare actual changed paths with an explicit exact-path allowlist, not inferred keywords. Read only bounded stdin; no filesystem, network, subprocess, model, secret or app service access in the CLI. No automatic rollback or mutation. Case-sensitive, rejects ambiguous path encoding, traversal, control characters and malformed framing; names with spaces are supported.

Manual run in a reviewed checkout with Bash and trusted exact BASE/HEAD values:
    
    set -o pipefail
    git diff --no-renames --name-only -z "$BASE" "$HEAD" -- |
      python -I scripts/check_change_scope.py --allow scripts/check_change_scope.py --allow test/test_py_change_scope.py --allow docs/pr-change-log.md --allow docs/engineering/python-change-scope-preflight.md

Use --no-renames to ensure both sides of renames are included. An empty list is valid only if the Git producer succeeds; pipefail is required. Generate the allowlist independently of the diff. This checks paths only, not file contents, semantics, untracked files, Git status, authorization or input provenance. Review unexpected paths rather than auto-reverting. Exit 0 within scope, 1 review required, 2 invalid input. Rollback by not using the CLI; no deployment or env configuration.

## Observed evidence and independent review

Isolated Python 3.13.5: six focused unittest cases passed (valid and invalid framing, bounds, exact names, sibling/case mismatch, rename path fixture, CLI exits). Synthetic 1,000 paths / 50 in-process calls: median 1.108 ms, p95 1.303 ms, one unexpected path found. Fixture timing includes fixture construction, is environment-dependent and not a comparison against upstream. No paid calls. Existing CI discovers test_py_*.py on Python 3.12. CI/full regression and automatic preview status pending at commit time; no app/UI changes or visual acceptance claim.

Independent Claude review: inspect exact head, confirm no duplicate scope checker, run Python 3.12 tests, exercise real Git rename and malformed inputs, test resource limits and error propagation, verify allowlist is independently approved, review changelog and CI/Vercel SHA. No permission bypass, merge, paid calls or production writes. Future RAG and skill evaluation changes require separately reviewed parity and held-out evidence.
