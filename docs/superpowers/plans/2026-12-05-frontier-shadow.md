# Frontier shadow evaluation implementation plan

Goal: evidence-based recommendations without runtime route changes.
Reuse policy-screened candidates. Offline evaluation reads private tasks,
passes only prompts to an executor and grades exact canonical answers.
Retry malformed output at most once, never feed grading back. Sign evidence
with an operator Ed25519 key. Compare matching suite, task, tier, resource
profile, revision and age. Require at least 30 paired cases and conservative
confidence bounds. No production wiring, paid calls or route changes.
Offline Benchmark Lab reads verified aggregates, not raw cases.

1. Red/green tests for grading, bounded repair, tamper rejection, comparison.
2. Add optional policy observation; retain selection and spending controls.
3. Measure credential-free local deterministic baseline; never label AI score.
4. Browser-test offline lab at mobile, tablet and desktop.
5. Full regression, document results, verify committed blob hashes.

Preserve PRs #752/#759. No merge, migrations, publication or dependencies.
