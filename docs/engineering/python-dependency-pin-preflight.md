# Offline dependency pin triage

NasrinAI baseline: a8c20824bd3aeb432efba404de736e03ec2bf492
Upstream baseline: 6927eee5c8d460b17bf44c05915d15ca9bd94098
Upstream root license is Apache-2.0; no upstream source or packages imported. This independent first-party utility draws on the general dependency-doctor concept (https://github.com/Shubhamsaboo/awesome-llm-apps/tree/6927eee5c8d460b17bf44c05915d15ca9bd94098/agent_skills/dependency-doctor). No changes to runtime manifests or existing CI CVE scanner.

## Targeted manifest findings

NasrinAI requirements-openrouter-sync.txt (blob c68d000efd3dda0710947da1fae12a17dad9a408): pandas>=2.2,<4 and requests>=2.32,<3 are ranged. Existing Node package.json pins direct runtime and dev dependencies, and package-lock.json is subject to npm audit and drift checks in CI. A complete transitive vulnerability/license scan was not run.

Upstream trust_gated_agent_team/requirements.txt (blob 65365dd5a63507c60b3c3f7026e1aebfba45ae37): openai and streamlit use lower bounds only. Upstream self-improving-agent-skills/backend/requirements.txt (blob c2213f43c28ab08ea7c6e10fcfec6bb45d414a4f): fastapi, uvicorn, google-genai, google-adk, pydantic and python-multipart use lower bounds only. All eight require dependency resolution, lock/hashes, CVE and license review before import. Range findings are not proof of known vulnerabilities. No packages installed or registry calls made.

Future dependency adoption gate: pin immutable upstream revision; inspect file notices/NOTICE and SPDX obligations, resolve complete dependency graph in an isolated environment; collect hashes, SBOM and reviewed licenses including transitive packages, run vulnerability and malicious-package checks; require independent review and preserve existing CI. No live provider calls, broad dependencies, auto-upgrades or production config.

## Usage

    python -I scripts/check_dependency_pins.py requirements < requirements-openrouter-sync.txt
    python -I scripts/check_dependency_pins.py npm < package.json

Exit 0 means no direct pin findings in the supported subset; 1 means review required; 2 means invalid input. This is a bounded lexical triage, not a PEP 508/440 or SemVer resolver, lock verification, security scanner, license scanner or CI policy. Unsupported Python include files, URL/VCS requirements, markers and continuations are reported for manual review, not followed. Valid complex pin forms can be conservatively flagged. Peer ranges are intentionally excluded from install-pin counting. Stdlib name matches are potential collisions, not proof of malicious packages. Does not print raw specifiers or URLs. Package names and locations can still be sensitive; keep output within authorized engineering context.

## Observed validation

Seven focused unittest cases passed in isolated Python 3.13.5, including CLI exits, duplicate JSON keys, malformed encodings, size limits, URL redaction, ranges, duplicate names, unsupported syntax and lexical pins. Synthetic 1,000 requirements / 50 in-process calls: median 2.851 ms, p95 3.203 ms on pre-final duplicate-report fix; subsequent full focused rerun passed. This is not an upstream speed comparison, model score or production result. Python 3.12 CI, full regression, preview status and independent review pending at commit time.

Independent Claude review: inspect exact head, validate parser's supported subset and false positives, hostile inputs and bounded resource use; check that unsupported directives never trigger filesystem or network access, review privacy of output, verify no package changes or dependency installation, reproduce Python 3.12 tests and inspect CI. Reconcile changelog independently with the separate scope preflight draft before integration. Rollback by not invoking the script. No merge, provider spending, production changes or deployment promotion.
