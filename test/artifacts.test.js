import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createApp } from '../src/http/app.js';
import { createStatic } from '../src/http/static.js';
import { createClosedGateway } from '../src/gateway/index.js';
import { buildRoutes } from '../src/routes.js';
import { ARTIFACT_CSP, PAGE_CSP } from '../src/http/headers.js';
import { PUBLIC_DIR } from '../src/main.js';
import { buildSystemPrompt } from '../src/ai/prompt.js';
import { testConfig, memoryLogger, serve, buildTestApp, postJson, bearer, USER_TOKEN } from './helpers.js';

const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');

// Minimal DOM for public/format.js (it builds nodes with createElement/textContent only).
function fakeDom() {
  class Node {
    constructor(tag) { this.tagName = tag; this.children = []; this.className = ''; this.dataset = {}; this.attrs = {}; this._text = ''; }
    get classList() { return { add: (c) => { this.className = (this.className + ' ' + c).trim(); } }; }
    removeAttribute(k) { delete this.attrs[k]; }
    appendChild(c) { if (c.isFragment) this.children.push(...c.children); else this.children.push(c); return c; }
    append(...cs) { for (const c of cs) this.appendChild(c); }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    get textContent() { return this.tagName === '#text' ? this._text : this._text + this.children.map((c) => c.textContent).join(''); }
    set textContent(v) { this._text = String(v); this.children = []; }
    set innerHTML(v) { throw new Error('innerHTML must never be used'); }
    get lastElementChild() { return this.children.at(-1) || null; }
    querySelector() { return null; }
    all(cls) { const out = []; const walk = (n) => { for (const c of n.children) { if (String(c.className).split(' ').includes(cls)) out.push(c); walk(c); } }; walk(this); return out; }
  }
  const document = {
    createElement: (t) => new Node(t.toUpperCase()),
    createElementNS: (ns, t) => new Node(t.toUpperCase()),
    createTextNode: (t) => { const n = new Node('#text'); n._text = String(t); return n; },
    createDocumentFragment: () => { const n = new Node('#fragment'); n.isFragment = true; return n; }
  };
  return { document, location: { origin: 'https://nasrinai.com' }, URL };
}
async function format() {
  const sandbox = fakeDom(); sandbox.window = sandbox;
  vm.runInNewContext(await read('../public/format.js'), sandbox);
  return sandbox.window.NasrinFormat;
}

test('finished registered blocks get their capability-specific action; unfinished and unknown blocks get neither', async () => {
  const { render } = await format();
  const buttons = (md) => {
    const { node } = render(md);
    return [...node.all('code-preview'), ...node.all('code-run')].map((b) => [b.textContent, b.dataset.kind]);
  };
  assert.deepEqual(buttons('```html\n<p>hi</p>\n```'), [['Preview', 'html']]);
  assert.deepEqual(buttons('```svg\n<svg></svg>\n```'), [['Preview', 'svg']]);
  assert.deepEqual(buttons('```javascript\nconsole.log(1)\n```'), [['Run', 'js']]);
  assert.deepEqual(buttons('```py\nprint(1)\n```'), [['Run', 'python']]);
  assert.deepEqual(buttons('```html\n<p>still streaming'), [], 'no button while the block is still being written');
  assert.deepEqual(buttons('```bash\nls\n```'), []);
  for (const [alias, canonical] of Object.entries({ txt:'text', md:'markdown', json:'json', csv:'csv', yml:'yaml', xml:'xml', sql:'sql', ts:'typescript', css:'css' })) {
    assert.deepEqual(buttons('```' + alias + '\nexample\n```'), [['Open', canonical]]);
  }
  for (const [alias, canonical] of Object.entries({pdf:'pdf',docx:'docx',xlsx:'xlsx',pptx:'pptx',ipynb:'ipynb',png:'png',jpg:'jpeg'})) {
    assert.deepEqual(buttons('```' + alias + '\nexample\n```'), [['Open', canonical]]);
  }
  for (const [alias,canonical] of Object.entries({tsx:'tsx',jsx:'jsx',mmd:'mermaid'})) assert.deepEqual(buttons('```' + alias + '\nexample\n```'), [['Preview',canonical]]);
  for (const alias of ['constructor', '__proto__', 'toString', 'zip', 'exe', 'bash']) {
    assert.deepEqual(buttons('```' + alias + '\nexample\n```'), []);
  }
  assert.deepEqual(buttons('```html\n\n```'), [], 'an empty block has nothing to preview');
});

test('the artifact frame is isolated: opaque-origin sandbox, own offline policy, checked messages, text-only output', async () => {
  const [frame, artifact, app, index] = await Promise.all([read('../public/artifact/frame.html'), read('../public/artifact.js'), read('../public/app.js'), read('../public/index.html')]);
  assert.match(artifact, /setAttribute\('sandbox', 'allow-scripts'\)/);
  assert.doesNotMatch(artifact, /allow-same-origin|allow-top-navigation|allow-popups|allow-forms/);
  assert.doesNotMatch(artifact, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
  assert.match(artifact, /frames\.get\(/, 'only messages from a frame this page opened are handled');
  assert.match(artifact, /RUN_LIMIT_MS = 10_000/);
  assert.match(frame, /e\.source !== parent/);
  assert.match(frame, /m\.kind !== 'js'/);
  assert.doesNotMatch(frame, /renderHtml|DOMParser/);
  assert.match(frame, /new Worker\(url\)/, 'plain JavaScript runs in a worker so a loop cannot freeze the chat');
  assert.doesNotMatch(frame, /\bsrc=|href=|https?:\/\//, 'the frame loads nothing from anywhere');
  assert.match(app, /window\.NasrinArtifact\?\.open\(/);
  assert.match(app, /request\('\/v1\/code\/run'/);
  assert.match(index, /<script src="\/artifact\.js" defer><\/script>/);
});

test('artifact policy blocks the network and only NasrinAI may frame it; the app may frame itself', () => {
  for (const d of ["default-src 'none'", "connect-src 'none'", "frame-src 'none'", "form-action 'none'", "base-uri 'none'", "frame-ancestors 'self'"]) assert.ok(ARTIFACT_CSP.includes(d), d);
  assert.doesNotMatch(ARTIFACT_CSP, /https?:|\*/);
  assert.match(PAGE_CSP, /frame-src 'self' /);
  assert.match(PAGE_CSP, /frame-ancestors 'none'/, 'the app itself still cannot be framed');
});

test('vercel.json serves the frame with the same policy as the server, and keeps page headers off it', async () => {
  const config = JSON.parse(await read('../vercel.json'));
  const page = config.headers[0];
  const art = config.headers.find((h) => h.source === '/artifact/(.*)');
  const value = (rule, key) => rule.headers.find((h) => h.key === key)?.value;
  assert.equal(value(art, 'Content-Security-Policy'), ARTIFACT_CSP);
  assert.equal(value(art, 'X-Frame-Options'), 'SAMEORIGIN');
  assert.ok(!new RegExp('^' + page.source + '$').test('/artifact/frame.html'), 'the app page policy (frame-ancestors none, DENY) must not also apply');
  assert.ok(new RegExp('^' + page.source + '$').test('/artifact.js'), 'the parent script is an ordinary page file');
});

test('the local server sends the artifact policy for the frame and the strict page policy elsewhere', async () => {
  const gateway = createClosedGateway();
  const srv = await serve(createApp({ config: testConfig(), logger: memoryLogger(), gateway, routes: buildRoutes({ config: testConfig(), gateway }), serveStatic: createStatic(PUBLIC_DIR) }));
  try {
    const f = await fetch(srv.url + '/artifact/frame.html');
    assert.equal(f.status, 200);
    assert.equal(f.headers.get('content-security-policy'), ARTIFACT_CSP);
    assert.equal(f.headers.get('x-frame-options'), 'SAMEORIGIN');
    const p = await fetch(srv.url + '/');
    assert.equal(p.headers.get('content-security-policy'), PAGE_CSP);
    assert.equal(p.headers.get('x-frame-options'), 'DENY');
  } finally { await srv.close(); }
});

test('POST /v1/code/run: signed-in only, validated, and runs through the run_code sandbox', async () => {
  const calls = [];
  const codeRunner = { run: async (args, ctx) => { calls.push({ args, ctx }); return { ok: true, exit_code: 0, stdout: '2', stderr: '', sandboxed: true }; } };
  const built = buildTestApp({ codeRunner });
  const srv = await serve(built.app);
  try {
    const guest = (await (await fetch(srv.url + '/v1/guest/sessions', { method: 'POST' })).json()).token;
    assert.equal((await postJson(srv.url + '/v1/code/run', { language: 'python', code: 'print(2)' }, bearer(guest))).status, 403);
    assert.equal((await postJson(srv.url + '/v1/code/run', { language: 'ruby', code: 'p 2' }, bearer(USER_TOKEN))).status, 400);
    assert.equal((await postJson(srv.url + '/v1/code/run', { language: 'python', code: '  ' }, bearer(USER_TOKEN))).status, 400);
    assert.equal((await postJson(srv.url + '/v1/code/run', { language: 'python', code: 'x'.repeat(20_001) }, bearer(USER_TOKEN))).status, 400);
    assert.equal(calls.length, 0);
    const r = await postJson(srv.url + '/v1/code/run', { language: 'python', code: 'print(1 + 1)' }, bearer(USER_TOKEN));
    assert.equal(r.status, 200);
    assert.deepEqual((await r.json()).result, { ok: true, exit_code: 0, stdout: '2', stderr: '', sandboxed: true });
    assert.deepEqual(calls[0].args, { language: 'python', code: 'print(1 + 1)' });
    assert.equal(calls[0].ctx.actor.type, 'user');
  } finally { await srv.close(); }
  const off = await serve(buildTestApp().app);
  try {
    assert.equal((await postJson(off.url + '/v1/code/run', { language: 'python', code: 'print(1)' }, bearer(USER_TOKEN))).status, 404);
  } finally { await off.close(); }
});

test('the system prompt asks for self-contained, offline artifacts', () => {
  const prompt = buildSystemPrompt({});
  assert.match(prompt, /Artifacts: .*ONE complete, self-contained HTML document in a ```html block/);
  assert.match(prompt, /no external scripts, fonts, images or network requests/);
  assert.match(prompt, /Never claim you ran code unless a tool ran it/);
});
