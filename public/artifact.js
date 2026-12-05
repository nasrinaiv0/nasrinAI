// @ts-check
// Artifacts in the chat (docs/artifacts.md): live Preview of HTML/SVG and Run for
// JavaScript in an isolated, offline frame (/artifact/frame.html, opened with
// sandbox="allow-scripts": an opaque origin with no access to this page, its
// cookies, storage or API), and Run for Python through the server's isolated
// sandbox (POST /v1/code/run, signed-in people only). Output is shown as text only.
(() => {
  'use strict';

  /** @typedef {string} Kind */
  /** @typedef {{ level: string, text: string }} Line */
  /** @typedef {(language: 'python' | 'javascript', code: string) => Promise<RunResult>} RemoteRunner */
  /** @typedef {{ ok?: boolean, exit_code?: number, stdout?: string, stderr?: string, message?: string, error?: string }} RunResult */

  const FRAME = '/artifact/frame.html';
  const RUN_LIMIT_MS = 10_000;
  const START_LIMIT_MS = 6_000;
  const MAX_LINES = 300;
  const MAX_CODE = 200_000;
  const MAX_VERSIONS = 12;

  /** @type {Map<Window, (msg: { type: string, data: any }) => void>} */
  const frames = new Map();
  addEventListener('message', (e) => {
    const handler = e.source && frames.get(/** @type {Window} */ (e.source));
    const m = e.data;
    if (e.origin !== 'null' || !handler || !m || m.nasrinArtifact !== 1 || typeof m.type !== 'string') return;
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
    const descriptor = /** @type {any} */ (window).NasrinFormat?.artifactKind(kind);
    if (!block || !descriptor || descriptor.kind !== kind || typeof code !== 'string') return;
    const label = descriptor.label;
    const limit = descriptor.mode === 'remote' ? 20_000 : MAX_CODE;
    const existing = block.nextElementSibling;
    if (existing && existing.classList.contains('artifact')) { existing.querySelector('button')?.focus(); return; }

    const card = el('section', 'artifact is-' + kind);
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', label);
    const head = el('div', 'artifact-head');
    const title = el('span', 'artifact-title', label);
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
    const visual = descriptor.mode === 'frame';
    const passive = descriptor.mode === 'text';
    let disposed = false;
    let remoteBusy = false;
    let generation = 0;
    const versions = [code];
    let activeVersion = 0;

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
      if (code.length > limit) { setStatus('Too large'); print({ level: 'error', text: 'This code is too long to run here.' }); return; }
      setStatus(visual ? 'Loading…' : 'Running…');
      const f = /** @type {HTMLIFrameElement} */ (el('iframe', visual ? 'artifact-frame' : 'artifact-frame is-hidden'));
      f.setAttribute('sandbox', 'allow-scripts');
      f.setAttribute('referrerpolicy', 'no-referrer');
      f.setAttribute('title', label);
      f.setAttribute('loading', 'eager');
      f.src = FRAME;
      frame = f;
      stage.replaceChildren(f);
      const win = f.contentWindow;
      if (!win) return;
      timer = window.setTimeout(() => { setStatus(''); print({ level: 'error', text: 'The preview could not start.' }); stop(); }, START_LIMIT_MS);
      let started = false;
      frames.set(win, (msg) => {
        if (msg.type === 'ready') {
          if (started) return;
          started = true;
          clearTimeout(timer);
          win.postMessage({ nasrinArtifact: 1, type: 'render', kind, code }, '*');
          if (!visual) timer = window.setTimeout(() => { print({ level: 'warn', text: 'Stopped after ' + RUN_LIMIT_MS / 1000 + ' seconds.' }); setStatus('Stopped'); stop(); }, RUN_LIMIT_MS);
        } else if (msg.type === 'console') {
          print({ level: String(msg.data.level || 'log'), text: typeof msg.data.text === 'string' ? msg.data.text.slice(0, 4000) : '' });
        } else if (msg.type === 'done') {
          if (!visual) { clearTimeout(timer); setStatus('Finished'); if (!output.children.length) print({ level: 'log', text: '(no output)' }); stop(); }
          else setStatus('');
        }
      });
    };

    const runPython = async () => {
      if (remoteBusy || disposed) return;
      output.replaceChildren();
      if (code.length > limit) { setStatus('Too large'); return; }
      if (!runRemote) { print({ level: 'error', text: 'Running Python is not available here.' }); return; }
      remoteBusy = true;
      const ticket = ++generation;
      setStatus('Running in a secure sandbox…');
      try {
        const r = await runRemote('python', code);
        if (disposed || ticket !== generation) return;
        setStatus(r.ok ? 'Finished' : r.exit_code != null ? 'Exited with code ' + r.exit_code : '');
        if (r.stdout) for (const t of String(r.stdout).split('\n')) print({ level: 'log', text: t });
        if (r.stderr) for (const t of String(r.stderr).split('\n')) print({ level: 'error', text: t });
        if (r.message) print({ level: r.ok ? 'log' : 'warn', text: String(r.message) });
        if (!r.stdout && !r.stderr && !r.message) print({ level: 'log', text: '(no output)' });
      } catch (err) {
        if (disposed || ticket !== generation) return;
        setStatus('');
        print({ level: 'error', text: err instanceof Error ? err.message : 'The code could not run.' });
      } finally { remoteBusy = false; }
    };

    const renderText = () => {
      stop();
      output.replaceChildren();
      output.hidden = true;
      const pre = el('pre', 'artifact-source');
      if (code.length > limit) { stage.replaceChildren(); setStatus('Too large'); return; }
      let display = code;
      if (kind === 'json') {
        try { display = JSON.stringify(JSON.parse(code), null, 2); setStatus('Valid JSON'); }
        catch (_) { setStatus('Invalid JSON · source shown'); }
      } else setStatus('Source preview');
      pre.textContent = display;
      stage.replaceChildren(pre);
    };
    const run = () => {
      if (disposed || remoteBusy) return;
      if (passive) renderText();
      else if (kind === 'python') void runPython();
      else runInFrame();
    };

    const toolbar = el('div', 'artifact-workspace-tools');
    const editor = /** @type {HTMLTextAreaElement} */ (el('textarea', 'artifact-editor'));
    editor.setAttribute('aria-label', 'Artifact source');
    editor.spellcheck = false;
    editor.maxLength = limit;
    editor.hidden = true;
    const history = /** @type {HTMLSelectElement} */ (el('select', 'artifact-history'));
    history.setAttribute('aria-label', 'Session version history');
    const note = el('span', 'artifact-note', 'Session only · closing discards edits' + (visual || descriptor.mode === 'worker' ? ' · exported code may execute outside NasrinAI' : kind === 'csv' ? ' · CSV exported as plain text' : ''));
    const textButton = (/** @type {string} */ text, /** @type {() => void} */ action) => {
      const button = /** @type {HTMLButtonElement} */ (el('button', 'artifact-tool', text));
      button.type = 'button';
      button.addEventListener('click', action);
      return button;
    };
    const updateHistory = () => {
      history.replaceChildren();
      versions.forEach((_, i) => {
        const option = /** @type {HTMLOptionElement} */ (el('option', '', i === 0 ? 'Original' : 'Version ' + i));
        option.value = String(i);
        history.append(option);
      });
      history.value = String(activeVersion);
    };
    const clearPreview = () => {
      ++generation;
      stop();
      stage.replaceChildren();
      output.replaceChildren();
      output.hidden = true;
      if (passive) renderText();
      else setStatus('Source changed · run to preview');
    };
    const selectVersion = (/** @type {number} */ index) => {
      if (remoteBusy || !Number.isInteger(index) || index < 0 || index >= versions.length) { updateHistory(); return; }
      activeVersion = index;
      code = versions[index];
      editor.value = code;
      clearPreview();
      updateHistory();
    };
    history.addEventListener('change', () => selectVersion(Number(history.value)));
    const apply = textButton('Save version', () => {
      if (remoteBusy) { setStatus('Wait for the current run'); return; }
      const value = editor.value;
      if (!value.trim() || value.length > limit) { setStatus('Empty or too large'); return; }
      if (value !== code) {
        if (versions.length >= MAX_VERSIONS) { setStatus('Version limit reached'); return; }
        versions.push(value);
        selectVersion(versions.length - 1);
      }
      editor.hidden = true;
      apply.hidden = true;
      edit.focus();
    });
    apply.hidden = true;
    const edit = textButton('Edit source', () => {
      editor.hidden = !editor.hidden;
      apply.hidden = editor.hidden;
      if (!editor.hidden) { editor.value = code; editor.focus(); }
    });
    const download = textButton('Export .' + descriptor.extension, () => {
      if (code.length > limit) { setStatus('Too large'); return; }
      // CSV is exported as text to avoid treating formula-bearing source as a spreadsheet.
      const blob = new Blob([code], { type: descriptor.mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'artifact.' + descriptor.extension;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    toolbar.append(edit, apply, history, download, note);
    head.after(toolbar, editor);
    updateHistory();

    actions.append(iconButton(passive ? 'Refresh source' : visual ? 'Reload' : 'Run again', ICON.reload, run));
    const expand = iconButton('Full screen', ICON.expand, () => {
      const full = card.classList.toggle('is-full');
      expand.title = full ? 'Exit full screen' : 'Full screen';
      expand.setAttribute('aria-label', expand.title);
      expand.querySelector('path')?.setAttribute('d', full ? ICON.shrink : ICON.expand);
      document.body.classList.toggle('artifact-open', full);
    });
    const leaveFull = () => {
      if (!card.classList.contains('is-full')) return;
      card.classList.remove('is-full');
      document.body.classList.remove('artifact-open');
      expand.title = 'Full screen';
      expand.setAttribute('aria-label', expand.title);
      expand.querySelector('path')?.setAttribute('d', ICON.expand);
    };
    const cleanup = () => {
      disposed = true;
      ++generation;
      stop();
      leaveFull();
      observer.disconnect();
    };
    const observer = new MutationObserver(() => { if (!card.isConnected) cleanup(); });
    observer.observe(document.body, { childList: true, subtree: true });
    actions.append(expand, iconButton('Close', ICON.close, () => {
      cleanup();
      card.remove();
      block.querySelector('button.code-preview, button.code-run')?.focus();
    }));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') leaveFull();
    });
    run();
    card.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /** @type {any} */ (window).NasrinArtifact = Object.freeze({ open });
})();
