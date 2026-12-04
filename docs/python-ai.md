# Python AI services (ADR-005)

The AI side of NasrinAI moves to Python in phases. Each phase is one PR, off by default, with the JavaScript
version as the fallback until the Python version is verified live.

| Phase | Area | Status |
|---|---|---|
| 1 | Link reader + same-site crawl (`nasrinai_ai/web/read_link.py`, `api/py/read_link.py`) | This PR. Off by default (`PY_LINK_READER`) |
| 2 | Web search, citations, page previews (`src/web/*`) | Planned |
| 3 | RAG: knowledge retrieval, embeddings, semantic cache (`src/knowledge`, `src/ai/embeddings.js`, `src/semanticCache.js`) | Planned |
| 4 | Agents and tools: tool engine, MCP client, research agent (`src/tools`, `src/mcp`, `src/research*.js`) | Planned |
| 5 | Model routing and orchestration: classify, policy, router, professional AI, planning council (`src/ai/*`) | Planned; needs the shared spend ledger from Python |
| 6 | Browser app to TypeScript (`public/*.js`) | Theme bootstrap pilot. Other browser modules are planned. |

## Phase 1: link reader

- `nasrinai_ai/web/read_link.py`: Python port of `src/web/read-link.js`. It uses only the standard library and connects
  to the exact public address it checked, so DNS rebinding cannot get through. The URL check is stricter than the
  JavaScript one for legacy numeric hosts, backslashes, spaces and trailing dots.
- `api/py/read_link.py`: the Vercel function, at `/api/py/read_link`. It fails closed without `PY_AI_SECRET` (32+ characters),
  needs `Authorization: Bearer <secret>`, accepts at most 8 KB of input, and logs no URLs or bodies.
- `src/web/py-ai.js` + `useRemoteReader` in `src/web/read-link.js`: when `PY_LINK_READER=true`, `readLink` and `crawlSite`
  ask Python first. On any failure (timeout, 4xx/5xx, unexpected answer) the JavaScript reader answers, with the same checks.
  Code that injects its own network (tests, the background crawler's fetcher) never goes to Python.
- Tests: `test/test_py_read_link.py` (Python, run in CI) and `test/py-ai-reader.test.js` (Node). Both check
  `test/fixtures/read-link-parity.json`, which is generated from the JavaScript reader.

### Owner steps to turn it on (after the PR is merged)

1. Vercel → nasrinai → Settings → Environment Variables (Production and Preview):
   - `PY_AI_SECRET` = the output of `openssl rand -hex 32` (mark as Sensitive)
   - `PY_AI_URL` = `https://nasrinai.com/api/py/read_link`
   - `PY_LINK_READER` = `true`
2. Redeploy, paste a link in a chat, and check that it is read. If anything looks wrong, set `PY_LINK_READER=false`.

## Phase 6: browser TypeScript

The pre-paint theme loader lives in `browser/theme.ts`. Run `npm run build:browser` after editing it and commit the generated `public/theme.js`. Existing HTML continues to load a synchronous classic script from `/theme.js`. The page still uses the same local-storage keys, palettes and defaults. An unreadable value affects only its own preference.

The dev-only TypeScript compiler is pinned in the lockfile. `npm test` compiles to a temporary directory and compares the output with the committed asset. Vercel can serve the same static file and Node retains its existing runtime requirement. To roll back the pilot, revert its PR and redeploy through the normal release process.
