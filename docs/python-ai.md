# Python AI services (ADR-005)

The AI side of NasrinAI moves to Python in phases. Each phase is one PR, off by default, with the JavaScript
version as the fallback until the Python version is verified live.

| Phase | Area | Status |
|---|---|---|
| 1 | Link reader + same-site crawl (`nasrinai_ai/web/read_link.py`, `api/py/read_link.py`) | Merged (#735). Off by default (`PY_LINK_READER`) |
| 2 | Web search, citations, page previews (`src/web/*`) | 2a citations merged (#737). 2b preview metadata implemented behind `PY_PAGE_PREVIEWS`. 2c Google Custom Search implemented behind `PY_GOOGLE_SEARCH`. OpenRouter search migration pending. |
| 3 | RAG: knowledge retrieval, embeddings, semantic cache (`src/knowledge`, `src/ai/embeddings.js`, `src/semanticCache.js`) | Planned |
| 4 | Agents and tools: tool engine, MCP client, research agent (`src/tools`, `src/mcp`, `src/research*.js`) | Planned |
| 5 | Model routing and orchestration: classify, policy, router, professional AI, planning council (`src/ai/*`) | Planned; needs the shared spend ledger from Python |
| 6 | Browser app to TypeScript (`public/*.js`) | Theme bootstrap, creative intent, shortcuts, and citation formatting migrated. Other scripts pending. |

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
   - `PY_AI_URL` = the same environment's `/api/py/read_link` URL. For production use `https://nasrinai.com/api/py/read_link`.
   - `PY_LINK_READER` = `true`
2. Redeploy, paste a link in a chat, and check that it is read. If anything looks wrong, set `PY_LINK_READER=false`.

## Phase 2a: citations

- `nasrinai_ai/web/cite.py`: Python port of `src/web/cite.js` (`docs/citations.md`). It reads the page with the
  phase 1 reader (same SSRF rules), parses its publication tags and JSON-LD, and asks Crossref for a DOI's record.
  Small helpers reproduce the JavaScript string, truthiness and property rules the parser relies on.
- `api/py/cite.py`: the Vercel function, at `/api/py/cite`. Same gate as the reader (`nasrinai_ai/endpoint.py`, shared
  by both functions now): fails closed without `PY_AI_SECRET`, Bearer secret, 8 KB input, `url`/`doi` strings up to
  2,000 characters, nothing logged, and an unexpected error answers a plain 500 with no trace.
- `src/web/py-ai.js` (`createPythonCite`) + `remote` in `src/web/cite.js`: when `PY_CITE=true`, the lookup asks Python
  after the Node rate limit. Only a well-formed citation is used (title, url, type, authors, `from` crossref/page);
  anything else, including Python's own "no citation" answers, runs the JavaScript lookup. The access date is still
  added by Node. Injected test networks never go to Python. The function's address is derived from `PY_AI_URL`
  (`…/api/py/read_link` → `…/api/py/cite`), so there is no new address to set.
- Parity: `test/fixtures/cite-parity.json` is generated from the JavaScript parser by
  `node scripts/py-parity/cite.mjs` (DOIs, names, 16 pages, 5 Crossref records) and checked by
  `test/test_py_cite.py` and `test/py-ai-cite.test.js`.
- Known differences: dates that do not start with a year are read from a fixed list of shapes (RFC 2822, "March 2024",
  "January 5, 2023", "5 Jan 2023", "03/04/2023"), where JavaScript's `Date` accepts more; such a date is then left out
  rather than guessed. Crossref answers over 2 MB are refused (the JavaScript has no cap). A Crossref `type` that is not a
  string counts as unknown (`article`) instead of being turned into text.

### Owner steps to turn it on

1. Phase 1's `PY_AI_URL` and `PY_AI_SECRET` must be set (above).
2. Vercel → nasrinai → Settings → Environment Variables (Production and Preview): `PY_CITE` = `true`. Redeploy.
3. Ask for a citation of a journal article link and of a DOI. If anything looks wrong, set `PY_CITE=false`.

## Phase 2b · Page previews

The internal link reader accepts `{"op":"preview","url":"…"}` and returns the final source URL and up to three candidate image URLs. Node keeps the public API, the preview cache, and image fetching and validation. If the Python response is unavailable or invalid, Node reads the page directly. Crawl and citation fallbacks also stay in JavaScript after a failed Python request.

For a Vercel preview, configure that environment's `PY_AI_URL` and sensitive `PY_AI_SECRET`, then set `PY_PAGE_PREVIEWS=true`. Check an article with a preview image and verify that previewing still works when Python is unavailable. The flag defaults to off independently of the reader and citation flags. Set it to `false` to roll back the preview metadata change.

## Phase 2c · Google Custom Search

With `PY_GOOGLE_SEARCH=true`, Node sends the normalized search query to the authenticated `/api/py/google_search` function.
The Python standard-library adapter uses the existing Google API key and engine ID from its environment, requests up to ten
results with SafeSearch active, and bounds the provider response before returning candidate links and snippets. Node applies
the same URL validation and deduplication to both runtimes. The primary OpenRouter search, stream handling, and usage accounting
stay in Node.

Node tries the JavaScript adapter within the original search deadline if the Python endpoint explicitly refuses the request
because its configuration or internal authentication is unavailable. A timeout, invalid response, or provider failure ends
the Google lookup without replaying the request. A valid empty result is authoritative. Both paths use the same Node result
normalization and are checked against `test/fixtures/google-search-parity.json`. The internal handler logs neither queries
nor provider URLs and adds no storage.

In a Vercel Preview environment, set `PY_AI_URL` and the sensitive `PY_AI_SECRET` as above, keep `WEB_GOOGLE_API_KEY`
and `WEB_GOOGLE_CX` configured, and set `PY_GOOGLE_SEARCH=true`. Redeploy Preview and test a real Google result with
OpenRouter search off in that environment. Use `PY_GOOGLE_SEARCH=false` and redeploy to return to the JavaScript adapter.
Google plans to discontinue the [Custom Search JSON API](https://developers.google.com/custom-search/v1/overview)
on January 1, 2027, which affects both runtimes.

## Browser TypeScript

Run `npm run build:browser` after editing `browser/theme.ts`, `browser/creative-intent.ts`, or `browser/cite.ts`. Commit each generated asset in `public/` with its TypeScript source. `npm test` recompiles the assets in a temporary directory and checks for drift. The HTML uses the original script URLs.

The theme loader runs synchronously from `/theme.js` before first paint. It uses the existing local-storage keys for appearance, palette, the mobile tab bar, and reduced motion. If a saved value is unreadable, the loader still applies the other preferences.

## TypeScript runtime sources

`typescript/runtime/` mirrors the runtime paths for the Node server, Vercel entry points, browser scripts, tools, and tests. Edit the `.ts`, `.mts`, or `.cts` source there and run `npm run build:typescript`. Sources already in `browser/` use the existing strict TypeScript build. Generated `.js` and `.mjs` files retain their existing paths for imports, API endpoints, browser script URLs, and test commands. `npm test` rejects stale outputs and executable JavaScript files without a TypeScript source. The initial migration preserves legacy behavior. Strict typing of legacy modules is separate from migrating their source files.

Backend services move to Python when their existing contracts pass parity, deployment, and rollback checks. Migrate evaluation tools to Python when their measured behavior can be compared against the existing baseline.
