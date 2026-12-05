# ADR-005: Python for NasrinAI's AI services

- **Status:** Accepted (owner request, 2026-12-04)
- **Amends:** ADR-002 (no third-party runtime packages), for the Python services only

## Decision

NasrinAI's AI work moves to Python, one area at a time, as Vercel Python functions in the same project and domain:
skills, RAG and knowledge retrieval, agents and tools, crawling and fetching, research, and model orchestration.
The backend migration target now includes auth, payments, plans, NCC, Connect, storage, the HTTP app, and server tooling.
Node 22 retains ownership until each replacement passes its compatibility and production acceptance checks. The browser
app moves to TypeScript and continues to ship JavaScript. HTML, CSS, SQL, and configuration keep their runtime formats.

## Rules

- **Standard library first.** A Python package may be added only with its own ADR line here, pinned with hashes in
  `requirements.txt`, and covered by tests. Phase 1 adds none.
- **Strangler migration.** Each moved area runs behind an opt-in setting, with the JavaScript version as the fallback,
  until the Python version has passed CI, the Vercel preview and a live check. Only then is the JavaScript copy removed,
  in its own PR.
- **Same behaviour.** A moved area ships with a shared fixture that both versions are tested against
  (`test/fixtures/*-parity.json`). Python may be stricter on a security check, never looser.
- **Internal only.** Python functions are called by the Node server with `PY_AI_SECRET`; without it they refuse every
  request. No secret, prompt or customer content is logged.
- **Same limits.** Python services use the same server-side entitlements, spend reservations and provider billing as the
  Node server; they never accept model IDs, prices or plan claims from the client.

## Why

The owner wants Python's strengths for AI work (RAG, agents, crawling, evaluation tooling). Keeping the rest in
JavaScript avoids rewriting auth and payments, which are working and security-sensitive, and keeps the live site safe.

## Security implications

- A second runtime doubles what must be reviewed; the parity fixtures and the fallback limit the blast radius.
- Supply-chain risk stays low while Phase 1 uses only the standard library.
