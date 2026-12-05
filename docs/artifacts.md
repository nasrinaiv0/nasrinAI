# Universal artifact workspace

Draft continuation of PR #759. The artifact registry in `public/format.js`
selects the capability; `public/artifact.js` provides one editor, preview,
history and export panel. `public/artifact-files.js` contains deterministic,
dependency-free browser codecs. Only complete, nonempty fenced blocks receive
artifact controls; unknown labels fail closed.

## Supported source and export contracts

| Fence | Source | Preview/export |
|---|---|---|
| html, htm, xhtml, svg | Self-contained markup | Signed-in, isolated **static** screenshot; source download |
| js, javascript, mjs | Standalone JS | Existing bounded browser worker; source download |
| python, py, python3 | Python program | Existing signed-in Vercel code sandbox; source download |
| text, markdown, json, yaml, xml, sql, css, typescript | Text source | Plain source, formatted JSON, source export |
| csv | CSV text | Plain source; exported as .txt to prevent automatic spreadsheet formula execution |
| jsx, tsx, mermaid | Source | Source-only; compilation/diagram rendering not yet supported |
| pdf | Printable ASCII text | Basic paginated PDF with Helvetica; Unicode refused explicitly |
| docx | Unicode paragraph text | Real Word OOXML document |
| xlsx | JSON array of scalar rows | Real Excel OOXML workbook; bounded table preview; strings never formulas |
| pptx | JSON array of objects with title and body strings | Real PowerPoint OOXML slides; bounded content preview |
| ipynb | JSON object with code/markdown cells | Jupyter v4.5 export; strips outputs, attachments and untrusted metadata; explicit one-shot Python run |
| png, jpeg, jpg | Raw base64 raster bytes, not URL | Raster preview and binary export, capped dimensions; no SVG/animated PNG accepted as raster |

The basic document generators are deliberately limited: source ≤200,000
characters, Word ≤4,000 paragraphs, Excel ≤500 rows × 32 scalar cells, slides
≤40 (title 100/body 500 characters), notebook ≤100 cells. No macros, formulas,
external relationships or arbitrary embedded binary objects. PDF is ASCII-only;
use DOCX for Unicode. Structured workbook and slide previews show content, not
pixel-perfect Office rendering. Notebook execution joins ordinary Python code
cells into one program (≤20,000 characters) in a fresh sandbox. It is not a
persistent Jupyter kernel; no cell output persistence, magics or package installs.

## Persistence and account boundary

The existing Library stores owner-scoped text in `library_files` and
`library_chunks`, not binary artifact objects. Explicit **Save to Library**
writes one immutable JSON snapshot containing the canonical kind, original and
up to 11 edited source versions, and selected version index, ≤200,000 characters
total. Each explicit save creates a separate Library item. Reopen it from its
Library item view. Saved active source never executes automatically.
There is no overwrite or global "latest" artifact pointer, automatic save, new
storage table, or cross-device synchronization beyond existing Library reads.
Unsaved edits remain in the panel and disappear on close or re-render.

The existing Library server derives owner/tenant from the caller token and
applies existing rate, size, retention, deletion and export controls. A new
client helper pins the account and sends authenticated requests without
cross-account retries; stale responses are ignored. Project snapshot saving is
disabled until add-and-link is atomic, because the existing API creates the
Library item before linking to a project. The snapshot text is subject to
existing Library search and optional AI retrieval preferences. Binary exports
are generated in the browser on demand; actual binary object persistence,
artifact-level concurrency/quotas, project save transactions, and durable
per-artifact version metadata require separate design and acceptance.

## Execution boundary

- HTML/SVG no longer run active scripts in the chat iframe. The signed-in
  POST /v1/artifacts/render endpoint uses the already configured
  AGENT_BROWSER_SNAPSHOT_ID, a fresh disposable 45-second browser sandbox,
  deny-all networking, no public port or bootstrap, no user/provider secrets,
  and a bounded opaque data URL (≤20,000 UTF-8 source bytes). Only bounded JPEG
  screenshot bytes are returned, never live HTML, remote URLs or iframes.
  The service fails closed on missing configuration, invalid source, unavailable
  rate store, rate limit (12 per owner/hour), or browser errors. Sandboxes stop
  in finally; their timeout is a backstop. This is a static screenshot, not an
  interactive application or a full browser session. Actual deployed snapshot
  acceptance, egress verification and resource-exhaustion tests are required
  before release. No legacy active HTML fallback.
- The existing iframe accepts only JavaScript worker requests. Parent checks
  opaque origin and exact frame source; CSP remains unchanged and blocks
  external resources. Worker execution is bounded to 10 seconds. Python uses
  the original signed-in run_code sandbox with deny-all networking.
- Raster previews validate PNG CRCs/structure, reject animated PNG, and check
  JPEG headers and dimensions (≤4096 per side and 8 megapixels); browser decode
  failures are surfaced. Blob URLs are revoked on replacement/removal. Exported
  active source may execute outside NasrinAI and is not certified safe.

## Responsive UI

The source editor and preview are one grid. Expanded desktop/tablet at 760px+
uses two panes; narrower widths stack. Keyboard Escape closes full screen,
controls retain focus affordances, touch targets are bounded, and transitions
respect reduced motion. Visual acceptance remains a release gate.

## Review and release gates

- Validate actual snapshot-based browser launch, data URL support, egress denial,
  cleanup, resource exhaustion, JPEG output and failed configuration with
  fictional source; test HTML/SVG on exact-head preview. React/JSX/TSX and
  Mermaid rendering need a pinned offline runtime in a dedicated sandbox;
  do not add a CDN or local active fallback.
- Verify full-app browser keyboard/touch, signed-in Library save/reopen, account
  switches during execution and save, browser downloads and light/dark at
  phone/tablet/desktop widths. Validate native Office compatibility and
  Unicode/font/layout limits; independent parser roundtrips are not full Office
  rendering acceptance.
- Independent Claude review: audit server auth, rate limits, SDK sandbox network
  policy, cleanup, snapshot provenance, CSP, frame message handling, malformed
  codecs/ZIP/XML/PDF bounds, PNG/JPEG validation, literal spreadsheet cells,
  snapshot ownership/deletion, stale responses and project isolation. Improve
  frontend padding, typography, button sizing, focus, layout, reduced motion
  and performance only with reproducible tests. Report exact reviewed commit
  and do not merge.
- Privacy notice updated for explicit snapshot saves and sandbox rendering.
  No new runtime dependency, database migration, production configuration change,
  or deployment promotion. Keep PR #759 draft. Revert this continuation commit
  to roll back code, or disable the isolated preview configuration; do not
  delete user Library items automatically.
