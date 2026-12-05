# Artifacts: preview and run code in the chat

When a reply contains a finished code block, the chat can show it live:

| Block | Button | Where it runs |
|---|---|---|
| ```` ```html ````, `htm`, `xhtml` | **Preview** | The person's browser, in the isolated artifact frame |
| ```` ```svg ```` | **Preview** | Same frame |
| ```` ```js ````, `javascript`, `mjs` | **Run** | Same frame, inside a Web Worker; console output shown under the block |
| ```` ```python ````, `py` | **Run** | The server's isolated Vercel Sandbox (`POST /v1/code/run`), signed-in people only |

The buttons appear only once a block is closed, so a page still being streamed is never previewed half-written.
The panel under the block has Reload / Run again, Full screen, Download (`.html` / `.svg`) and Close.

## Isolation (why it is safe to run code a model wrote)

- **Frame:** `public/artifact/frame.html`, loaded as `<iframe sandbox="allow-scripts">` with no
  `allow-same-origin`. It runs in an opaque origin: it cannot read NasrinAI's cookies, storage or
  DOM, cannot call the API as the person, and cannot open pop-ups, navigate the page or submit forms.
- **Its own policy:** `ARTIFACT_CSP` in `src/http/headers.js` (also in `vercel.json` for `/artifact/(.*)`):
  `default-src 'none'`, `connect-src 'none'`, `frame-src 'none'`, `form-action 'none'`, images/fonts/media
  only from `data:`/`blob:`, `frame-ancestors 'self'`. Generated code may run (`'unsafe-inline'`,
  `'unsafe-eval'`, `blob:` workers) but cannot reach the network, so it cannot send anything anywhere.
  This is the one page allowed an inline script: the generated code needs it, and the frame has nothing to protect.
- **The app itself** keeps its strict policy (no inline scripts, `frame-ancestors 'none'`); its `frame-src` gained `'self'`
  only so it can embed the frame. The page policy is not applied to `/artifact/` paths.
- **Messages:** the parent handles only messages whose `source` is a frame it opened; the frame accepts a render
  request only from its parent, once, up to 200,000 characters. Output is shown with `textContent` only.
- **Runaway code:** JavaScript runs in a Worker and is stopped after 10 seconds, so `while (true) {}` cannot freeze the chat.
  An HTML page with an endless loop can still slow its own tab; Close removes it.
- **Python:** the same `run_code` sandbox as the model tool (`src/tools/agent.js`): fresh Vercel Sandbox, `deny-all`
  network, 30-second limit, shared hourly limit, deleted after the run. Guests get "Sign in to run code."

Artifacts are self-contained: external scripts, fonts, images and requests are blocked. The system prompt
(`src/ai/prompt.js`, "Artifacts:") asks the model for one complete HTML document with inline CSS and JavaScript.

## Files

`public/artifact/frame.html`, `public/artifact.js` (`// @ts-check`, JSDoc types), the buttons in `public/format.js`,
the click handler in `public/app.js`, styles at the end of `public/app.css`, `POST /v1/code/run` in `src/routes.js`,
tests in `test/artifacts.test.js`.
