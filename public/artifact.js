// @ts-check
// Artifacts in the chat (docs/artifacts.md): live Preview of HTML/SVG and Run for
// JavaScript in an isolated, offline frame (/artifact/frame.html, opened with
// sandbox="allow-scripts": an opaque origin with no access to this page, its
// cookies, storage or API), and Run for Python through the server's isolated
// sandbox (POST /v1/code/run, signed-in people only). Output is shown as text only.
(() => {
  'use strict';

  /** @typedef {'html' | 'svg' | 'js' | 'python'} Kind */
  /** @typedef {{ level: string, text: string }} Line */
  /** @typedef {(language: 'python' | 'javascript', code: string) => Promise<RunResult>} RemoteRunner */
  /** @typedef {{ ok?: boolean, exit_code?: number, stdout?: string, stderr?: string, message?: string, error?: string }} RunResult */

  const FRAME = '/artifact/frame.html';
  const RUN_LIMIT_MS = 10_000;
  const START_LIMIT_MS = 6_000;
  const MAX_LINES = 300;
  const MAX_CODE = 200_000;
  const LABEL = { html: 'HTML preview', svg: 'SVG preview', js: 'JavaScript output', python: 'Python output' };

  /** @type {Map<Window, (msg: { type: string, data: any }) => void>} */
  const frames = new Map();
  addEventListener('message', (e) => {
    const handler = e.source && frames.get(/** @type {Window} */ (e.source));
    const m = e.data;
    if (!handler || !m || m.nasrinArtifact !== 1 || typeof m.type !== 'string') return;
    handler({ type: m.type, data: m.data && typeof m.data === 'object' ? m.data : {} });
  });

  /**
   * @param {string} tag
   * @param {string} [className]
   * @param {string} [text]
   */
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  /**
   * @param {string} label
   * @param {string} icon SVG path data
   * @param {() => void} onClick
   */
  const iconButton = (label, icon, onClick) => {
    const b = /** @type {HTMLButtonElement} */ (el('button', 'artifact-btn'));
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', icon);
    svg.appendChild(path);
    b.appendChild(svg);
    b.addEventListener('click', onClick);
    return b;
  };

  const ICON = {
    reload: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
    expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
    download: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
    close: 'M6 6l12 12M18 6 6 18'
  };

  /**
   * Opens (or replaces) the artifact panel under a code block.
   * @param {{ block: HTMLElement, kind: Kind, code: string, runRemote?: RemoteRunner | null }} options
   */
  function open({ block, kind, code, runRemote = null }) {
    if (!block || !LABEL[kind] || typeof code !== 'string') return;
    const existing = block.nextElementSibling;
    if (existing && existing.classList.contains('artifact')) existing.remove();

    const card = el('section', 'artifact is-' + kind);
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', LABEL[kind]);
    const head = el('div', 'artifact-head');
    const title = el('span', 'artifact-title', LABEL[kind]);
    const status = el('span', 'artifact-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const actions = el('div', 'artifact-actions');
    head.append(title, status, actions);
    const stage = el('div', 'artifact-stage');
    const output = /** @type {HTMLOListElement} */ (el('ol', 'artifact-console'));
    output.setAttribute('aria-label', 'Output');
    output.hidden = true;
    card.append(head, stage, output);
    block.after(card);

    /** @type {HTMLIFrameElement | null} */
    let frame = null;
    let timer = 0;
    const visual = kind === 'html' || kind === 'svg';

    /** @param {Line} line */
    const print = (line) => {
      output.hidden = false;
      if (output.children.length >= MAX_LINES) output.firstElementChild?.remove();
      const li = el('li', 'artifact-line is-' + (['error', 'warn'].includes(line.level) ? line.level : 'log'), line.text);
      output.appendChild(li);
      output.scrollTop = output.scrollHeight;
    };
    const setStatus = (/** @type {string} */ text) => { status.textContent = text; };
    const stop = () => {
      clearTimeout(timer);
      if (frame) { if (frame.contentWindow) frames.delete(frame.contentWindow); frame.remove(); frame = null; }
    };

    const runInFrame = () => {
      stop();
      output.replaceChildren();
      output.hidden = true;
      if (code.length > MAX_CODE) { print({ level: 'error', text: 'This code is too long to run here.' }); return; }
      setStatus(visual ? 'Loading…' : 'Running…');
      const f = /** @type {HTMLIFrameElement} */ (el('iframe', visual ? 'artifact-frame' : 'artifact-frame is-hidden'));
      f.setAttribute('sandbox', 'allow-scripts');
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.setAttribute('title', LABEL[kind]);
      f.setAttribute('loading', 'eager');
      f.src = FRAME;
      frame = f;
      stage.replaceChildren(f);
      const win = f.contentWindow;
      if (!win) return;
      timer = window.setTimeout(() => { setStatus(''); print({ level: 'error', text: 'The preview could not start.' }); stop(); }, START_LIMIT_MS);
      frames.set(win, (msg) => {
        if (msg.type === 'ready') {
          clearTimeout(timer);
          win.postMessage({ nasrinArtifact: 1, type: 'render', kind, code }, '*');
          if (!visual) timer = window.setTimeout(() => { print({ level: 'warn', text: 'Stopped after ' + RUN_LIMIT_MS / 1000 + ' seconds.' }); setStatus('Stopped'); stop(); }, RUN_LIMIT_MS);
        } else if (msg.type === 'console') {
          print({ level: String(msg.data.level || 'log'), text: String(msg.data.text ?? '') });
        } else if (msg.type === 'done') {
          if (!visual) { clearTimeout(timer); setStatus('Finished'); if (!output.children.length) print({ level: 'log', text: '(no output)' }); stop(); }
          else setStatus('');
        }
      });
    };

    const runPython = async () => {
      output.replaceChildren();
      if (!runRemote) { print({ level: 'error', text: 'Running Python is not available here.' }); return; }
      setStatus('Running in a secure sandbox…');
      try {
        const r = await runRemote('python', code);
        setStatus(r.ok ? 'Finished' : r.exit_code != null ? 'Exited with code ' + r.exit_code : '');
        if (r.stdout) for (const t of String(r.stdout).split('\n')) print({ level: 'log', text: t });
        if (r.stderr) for (const t of String(r.stderr).split('\n')) print({ level: 'error', text: t });
        if (r.message) print({ level: r.ok ? 'log' : 'warn', text: String(r.message) });
        if (!r.stdout && !r.stderr && !r.message) print({ level: 'log', text: '(no output)' });
      } catch (err) {
        setStatus('');
        print({ level: 'error', text: err instanceof Error ? err.message : 'The code could not run.' });
      }
    };

    const run = () => { if (kind === 'python') void runPython(); else runInFrame(); };

    actions.append(iconButton(kind === 'python' || kind === 'js' ? 'Run again' : 'Reload', ICON.reload, run));
    if (visual) {
      const expand = iconButton('Full screen', ICON.expand, () => {
        const full = card.classList.toggle('is-full');
        expand.title = full ? 'Exit full screen' : 'Full screen';
        expand.setAttribute('aria-label', expand.title);
        expand.querySelector('path')?.setAttribute('d', full ? ICON.shrink : ICON.expand);
        document.body.classList.toggle('artifact-open', full);
      });
      actions.append(expand, iconButton('Download', ICON.download, () => {
        const blob = new Blob([code], { type: kind === 'svg' ? 'image/svg+xml' : 'text/html' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = kind === 'svg' ? 'artifact.svg' : 'artifact.html';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }));
    }
    actions.append(iconButton('Close', ICON.close, () => { stop(); document.body.classList.remove('artifact-open'); card.remove(); }));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.classList.contains('is-full')) { card.classList.remove('is-full'); document.body.classList.remove('artifact-open'); }
    });
    run();
    card.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /** @type {any} */ (window).NasrinArtifact = Object.freeze({ open });
})();
