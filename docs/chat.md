# Chat: streaming, Stop, Retry, Edit, Regenerate

## MOVO-scoped server requests

Trusted server-to-server callers may use `context_scope: "movo"` with a bounded JSON `context` containing only `accounts`, `recent_transactions`, and `budgets`. This mode is accepted only for a secret service key, rejects conversation IDs, project IDs, attachments, model overrides, tools/modes and other context sources, and requires a fresh request each turn.

The financial JSON is appended to the current provider message only in memory after the user message has been saved; it is not persisted in the upstream conversation transcript. The system prompt explicitly limits the reply to the current question and this supplied context. Successful responses include `context_scope: "movo"` so an integrating server can fail closed if the upstream deployment does not enforce the scope. This mode disables platform/founder/product knowledge, personal memory, Library, prior-conversation recall, community learning, programming knowledge retrieval, web search, tools, image recall, and exact/semantic answer caches. It also avoids saving the turn into shared learning.

Use this only for an authenticated server integration with explicit consent and owner-scoped source data. A prompt is not an access-control boundary; the route must enforce the scope before any retrieval or tool call. Regression tests must verify that a platform key cannot retrieve founder portfolio content in this mode and that the transient context is not saved in chat history.

## Streaming

`POST /v1/chat` with `"stream": true` answers as NDJSON (`application/x-ndjson`),
one JSON object per line:

| Event | Meaning |
|---|---|
| `start` | `conversation_id`, `user_message_id` (the message is saved) |
| `delta` | `text`: the next whole sentence(s), already cleaned |
| `reset` | a model attempt failed and another is tried: drop the text so far |
| `done` | the normal final reply (same shape as the non-streamed answer) |
| `error` | `code`, `message`: something failed after the stream started |

Only OpenAI (SSE, `stream_options.include_usage`) and the fake provider
stream; others answer in one piece. Replies with tool calls are not streamed.
Text is passed through `keepIdentity`, `cleanPiece` and the length cap a
sentence at a time (`liveText` in `src/chat.js`), so the screen never shows
text the final reply would not. Errors before `start` are normal JSON errors.
Whether Vercel delivers the stream in pieces cannot be verified from the
repository; the page also works when the whole answer arrives at once.

### Reading while it streams

A reply fades in as it appears. The chat follows new text only while the
person is at the bottom: as soon as they scroll up (wheel, finger or keys), it
stays where they are reading and never pulls them back down. Scrolling back to
the bottom, or sending a message, makes it follow again. Only the person's own
scrolling stops following; the page's own scrolling never does
(`scrollToEnd` in `public/app.js`). Reduced motion turns the fade off.

### While something is being made

Making a picture, a video or a file shows a loader instead of the plain
thinking line: a small pixel screen that lights up in diagonal waves under a
moving scan line, with what is happening and the seconds so far
(`genLoader` in `public/app.js`). The picture loader is the size of the
picture to come; a file being written gets a slim one under the reply text;
a video shows its progress (%). Built from elements only (strict CSP), announced
as a status, and still when motion is reduced.

### Cleaning a messy spreadsheet

Attach a `.xlsx` or `.csv` and ask to clean, tidy or organize it: the file is
cleaned on the device by fixed rules (no AI, nothing sent) and shown as clean
tables, a dashboard and a cleaned workbook to download, with a check that no
value was lost. See `docs/file-cleaner.md`.

## Stop

Closing the request (the Stop button) aborts the model call. The part
already written is saved as the reply, and usage is estimated and counted,
so stopping cannot be used to get around limits.

## Regenerate, Retry, Edit

- `"regenerate": true` answers the last user message again; answers after it
  are deleted. Retry after an error uses the same path when the message was
  saved, otherwise it resends. Retry and Regenerate resolve slash skills from
  the saved turn. A failed request is reported as interrupted without making an
  assumption about the device's internet connection.
- `"edit_message_id"` must be the last user message: it and everything after
  it are deleted and the new text is answered.
- Picture turns cannot be regenerated or edited this way (use the picture's
  own Regenerate). Attachments are not resent.

## Read aloud

Each reply has one round **play/stop** button, the same size as the other reply actions:

- idle: a play icon, labelled "Play reply aloud";
- loading or reading: a stop icon, labelled "Stop reading aloud".

Tapping it while loading or reading stops, and no second voice request is made. It works for natural voices (Web Audio) and the device voice (`speechSynthesis`). The automatic "Read replies aloud" setting presses the same button. Test: `test/play-stop-audio.test.js`.

## Malformed archive metadata

Supported archive/document parsers must treat truncated archives, malformed manifest paths, and other invalid archive metadata as unreadable or skip the invalid entry. ZIP parsing must reject buffers too short to contain an end-of-central-directory record before reading fixed offsets. User-supplied files must not cause an unhandled parser exception or take down a chat request. Regression tests belong in `test/attachments.test.js`; parsing stays bounded and never executes archive contents.


ZIP archive validation is intentionally limited to classic single-disk ZIP files. The parser rejects inconsistent entry counts, central-directory bounds, truncated directory records, unsupported ZIP64 sentinel values, local-header mismatches, and entry payloads that extend into the central directory. Extracted data must match its declared uncompressed size and stay within existing per-entry and per-file limits.

## Sending with the keyboard

- **Desktop** (mouse and keyboard, `(hover: hover) and (pointer: fine)`): **Enter** sends; **Shift+Enter** starts a new line.
- **Phones and tablets** (touch): Enter starts a new line; the Send button sends (owner's 2026-10-07 rule).
- Typing with an input method (IME, e.g. Japanese or Chinese) never sends early (`isComposing`, key code 229).
- Enter never stops or interrupts a reply that is being written; the text stays in the box.

Test: `test/desktop-enter.test.js`.

## Reply formatting

Replies use a small, safe subset of Markdown that `public/format.js` turns into DOM nodes with `textContent` (never `innerHTML`):

- headings, paragraphs, bullet lists, numbered steps (tickable) and quotes;
- `**bold**`, `` `code` `` and links;
- code blocks with a **Copy** button that copies the exact code;
- tables.

**Tables:** a header row, a `---` separator row, then body rows. They render inside a box that scrolls sideways on phones, so the page never does. The box is keyboard-focusable and labelled. At most 8 columns and 50 rows; cells allow inline formatting only. A line with pipes but no separator row stays text. `plain()` (copy and read-aloud) turns rows into `a · b` lines.

The system prompt (`src/ai/prompt.js`) asks for:

- the direct answer first, then short paragraphs;
- every piece of code, command, configuration or data to copy in a fenced block with its language;
- tables only for comparisons (at most 6 columns);
- depth matched to the person: simple or in depth on request;
- Markdown only, never HTML.

Tests: `test/reply-format.test.js` runs `format.js` against a small fake DOM that fails on any `innerHTML` use.

**Richer replies (2026-10-29):** all still DOM-only and CSP-safe.

- **Code highlighting:** a small tokenizer per language family (JS/TS, Python, shell, SQL, Go, Rust, C-like, CSS, JSON, YAML, HTML/XML) wraps keywords, strings, numbers, comments, function and type names in `tok-*` spans. Unknown languages and code over 30,000 characters stay plain. Unclosed strings or comments run to the end, so the patterns stay linear. Copy still copies the exact code.
- **Diffs:** ```` ```diff ```` blocks color added, removed and `@@` lines.
- **Long code:** more than 28 lines starts folded behind **Show all N lines** (handled in `app.js`).
- **Math:** `$$…$$` or `\[…\]` on their own lines (display) and `$…$` or `\(…\)` inline become MathML, built by a bounded LaTeX subset (fractions, roots, powers, subscripts, Greek letters, common operators, `\text`). `$…$` counts as math only when it looks like math (contains `\`, `^`, `_` or `=`, or is one letter), so prices such as `$5 and $10` stay text. Anything outside the subset (for example `\begin{matrix}`) shows its source in a code span.
- **Callouts:** `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` and `[!CAUTION]` render as a titled box. Consecutive `>` lines form one quote.
- **Nested lists:** an item indented two or more spaces nests under the item above (one level).
- **Headings:** `#####` and `######` render like `####`.

Tests: `test/reply-rendering-rich.test.js`.




**Comparisons as tables:** a message asking to compare ("A vs B", "compare…",
"difference between…", "which is better…", "pros and cons…") adds
`COMPARE_RULE` to that turn's instructions (`isComparison` in
`src/ai/prompt.js`; also on Regenerate of such a message). The reply gives
the direct answer in one sentence, then a table (items as columns, at most 5;
more items as rows), facts only with "—" for anything unknown, then a short
**Bottom line** when they asked which to choose. Not in the coding chat or
spoken replies.
## Read-aloud control

Each assistant reply has one icon-only read-aloud control. It toggles between Play and Stop in the same button, with no visible button background in its idle, hover, pressed, or playing states. Accessible labels and a title identify the current action; no separate Stop control is shown.


## Instant small-talk replies

In smart routing, plain greetings and brief acknowledgements from the NasrinAI platform chat use deterministic local replies after normal request validation, limits, message persistence, history loading, and policy checks. They do not call an AI provider. Requests with attachments, voice, professional selection, project context, personal context, or regeneration/edit operations continue through the normal path.


## Greeting shortcut ordering

The local small-talk shortcut must run only after the per-turn `extra` context array is initialized and populated. This prevents a temporal-dead-zone `ReferenceError` when a greeting reaches the shortcut. Regression tests must cover a plain greeting and verify it returns a local logic response without calling the model provider.


## Composer controls render immediately

The model-tier selector and Professional AI mode control must both be present in the initial HTML without `hidden`. Their initial labels are Quick and Automatic. Model/professional catalogs may hydrate asynchronously and update available choices, but loading or API failures must not hide either control. The server remains authoritative for tier access and professional availability; a visible control is not an access grant.


## Excel workbook export

Downloads match what was made: documents (plans, meal plans, lists, letters, reports, guides) are `.pdf` unless the person asks for another format (`.docx` to edit). `.html`, `.css`, `.js` and other code extensions are for coding work or an asked-for web page only. If the model still hands a plain document over as `.html` and nothing in the person's recent messages asks for web or code work, `src/ai/file-types.js` turns it into a `.pdf` in the reply format before the reply is saved.

When creating an `.xlsx` deliverable, the assistant may return up to 8 named worksheet blocks inside one file block. Each worksheet uses `[[sheet name="Cleaned Data"]]`, comma-separated or tab-separated rows, and `[[/sheet]]`. The browser builds a real workbook with separate tabs, safe formulas, frozen header rows, and filters. This is not in-place editing of the uploaded workbook and does not create native Excel pivot tables or chart objects. Those capabilities must not be claimed until separately implemented and tested.

## Voice typing (the mic button)

With an empty message box, the round button at the right is the mic. Tap it
and talk; your words appear in the box as you speak.

- **While listening**, the button shows **Stop** (a square) and is named
  "Stop listening", even after words arrive: a tap stops listening and keeps
  the text. It never sends while listening.
- **After that**, with text in the box, it is **Send** (the arrow); with an
  empty box it is the mic again.
- The browser's own speech recognition is used; nothing extra is recorded or
  kept. If it keeps failing, voice typing stops with a plain reason.

Test: `test/dictation-button.test.js`.



## Status line

While a reply is prepared the stream may send `{ type: 'status', stage }` with one of `files`, `links`, `library`, `memory`, `web` (fixed words, never free text). The page turns it into the thinking line ("Browsing the internet", "Remembering", …); without one it guesses from the message, then shows "Putting it together" and "Almost done".


## Universal slash commands

NasrinAI uses an execute-first convention for supported slash commands. The browser registry and supported command list are documented in [Universal slash commands](features/universal-slash-commands.md). Chat shortcuts use the normal chat/tool pipeline; image and video shortcuts dispatch to the existing media endpoints. Media shortcuts skip optional brief questions and the extra confirmation sheet, but server-side plan, legal, ownership, budget, and safety checks remain in force. A reference-image command such as `/clone` or `/blur` requires an attached image. Unknown commands fall through to normal chat.

## Replies keep going when you switch chats

A reply that is still being written is never stopped by leaving its chat:
New chat, opening another chat from Your chats or the menu, and a project's
Chat/Code buttons all detach it from the screen (`detachTurn` in
`public/app.js`). It finishes on the server and is saved in its own chat;
the page says "Your previous reply is continuing in the background and will
be saved in Your chats." Only Stop (or voice "stop") ends a reply early.

## Multitasking (2026-10-30)

- **Tools at the same time:** when the model asks for several tools in one step, independent read-only tools run together (up to `MAX_PARALLEL_TOOLS`, 4). Workspace edits (`code_edit`, `code_write`, `code_revert`), `remember` and anything needing Confirm run one by one, in the model's order, and wait for the tools before them. Results go back in the order the model asked. If two coding runs of one chat overlap, the second gets its own sandbox.
- **Several files per reply:** up to 10 `[[file]]` blocks (for example the same report as .pdf, .docx and .xlsx); the page shows up to 10 (`MAX_FILES` in `public/files.js`). They must all fit in one reply (about 18,000 characters).
- **Several pictures:** see `docs/features/image-creation.md`.

Tests: `test/multitask.test.js`.



## Resilience when optional services fail

For standard chat, memory retrieval, saved Library references, programming/product enrichment, prior-chat retrieval, link reading, and optional learning are best-effort. One of these failing must not turn a successful model response into an error. Required knowledge for a knowledge-only tenant is different: failure to retrieve that business's verified knowledge must fail closed, not produce an off-topic or ungrounded answer. The core chat still requires authentication, plan and quota checks, provider spending reservations, and successful user and assistant message persistence. After saving an assistant message, optional memory/community/web-answer archiving errors are logged in sanitized form and never erase the reply.


## Numeric prose must not require tools (2026-11-06)

Plain numbers in writing requests such as "Explain this in 15 words" or "Give 3 examples" do not activate the tool calling interface. Tool-capable routing remains reserved for explicit calculations, date/time queries, conversions, retrieval and action requests. This keeps text-only fallback providers eligible without compromising tool permissions or finance/token limitations. When troubleshooting streaming, treat HTTP 200 with an NDJSON `error` event as a failed reply, not a success.
