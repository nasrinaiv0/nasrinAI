import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPublicAddress, checkUrl, htmlToText, linksIn, readLink, crawlSite, useRemoteReader } from '../src/web/read-link.js';
import { createPythonReader } from '../src/web/py-ai.js';
import { createPagePreviews, previewImageUrls } from '../src/web/page-preview.js';
import { loadConfig } from '../src/config.js';

const parity = JSON.parse(readFileSync(new URL('./fixtures/read-link-parity.json', import.meta.url), 'utf8'));

test('the shared parity fixture still matches the JavaScript reader (the Python reader is held to it too)', () => {
  for (const [ip, expected] of parity.addresses) assert.equal(isPublicAddress(ip), expected, ip);
  for (const [raw, expected] of parity.urls) assert.equal(checkUrl(raw)?.href ?? null, expected, raw);
  for (const [html, expected] of parity.html) assert.deepEqual(htmlToText(html), expected);
  for (const [text, expected] of parity.links) assert.deepEqual(linksIn(text), expected);
});

test('a trailing dot does not get localhost past the URL check', () => {
  assert.equal(checkUrl('http://localhost./'), null);
  assert.equal(checkUrl('http://db.internal../'), null);
});

const reply = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test('python reader: sends the secret, returns valid answers, null on failure', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return { ok: true, status: 200, json: async () => ({ url: 'https://a.example/', title: 'T', text: 'hi' }) }; };
  const reader = createPythonReader({ url: 'https://x.example/api/py/read_link', secret: 's'.repeat(40), fetchImpl });
  assert.deepEqual(await reader.readLink('https://a.example/', { maxChars: 50 }), { url: 'https://a.example/', title: 'T', text: 'hi' });
  assert.equal(seen.init.headers.authorization, 'Bearer ' + 's'.repeat(40));
  assert.deepEqual(JSON.parse(seen.init.body), { url: 'https://a.example/', maxChars: 50, withHtml: false, allowedOrigin: null });
  assert.equal(await createPythonReader({ url: 'u', secret: 's', fetchImpl: reply(503, {}) }).readLink('https://a.example/'), null);
  assert.equal(await createPythonReader({ url: 'u', secret: 's', fetchImpl: reply(200, { nope: 1 }) }).readLink('https://a.example/'), null);
  assert.equal(await createPythonReader({ url: 'u', secret: 's', fetchImpl: async () => { throw new Error('down'); } }).readLink('https://a.example/'), null);
  assert.equal(await createPythonReader({ url: 'u', secret: 's', fetchImpl: reply(200, { pages: [{ bad: 1 }] }) }).crawlSite('https://a.example/'), null);
});

test('readLink uses the python reader, falls back to JavaScript when it cannot answer, and never for injected test networks', async () => {
  const calls = [];
  try {
    useRemoteReader({ readLink: async (raw) => { calls.push(raw); return raw.includes('py') ? { url: raw, title: 'P', text: 'from python' } : null; }, crawlSite: async () => null });
    assert.equal((await readLink('https://py.example/')).text, 'from python');
    // Python unavailable → the JavaScript reader's own checks answer.
    assert.equal((await readLink('http://127.0.0.1/')).error, 'not a public web address');
    // An injected network (tests, crawler) never goes to Python.
    const getImpl = async () => ({ statusCode: 404, headers: {}, resume() {} });
    assert.equal((await readLink('https://py.example/', { getImpl })).error, 'the site answered 404');
    assert.deepEqual(calls, ['https://py.example/', 'http://127.0.0.1/']);
    assert.equal((await crawlSite('http://localhost/'))[0].error, 'not a public web address');
  } finally {
    useRemoteReader(null);
  }
});

test('a failed remote crawl falls back without sending any page reads back to the remote reader', async () => {
  const calls = [];
  useRemoteReader({
    crawlSite: async () => { calls.push('crawl'); return null; },
    readLink: async () => { calls.push('read'); return null; }
  });
  try {
    const input = 'not a URL';
    assert.deepEqual(await crawlSite(input), [{ url: input, error: 'not a public web address' }]);
    assert.deepEqual(calls, ['crawl']);
  } finally {
    useRemoteReader(null);
  }
});

test('config: the python reader is off by default and needs https and a strong secret', () => {
  const base = { NODE_ENV: 'test' };
  assert.equal(loadConfig(base).web.python, null);
  const on = { ...base, PY_LINK_READER: 'true', PY_AI_URL: 'https://nasrinai.com/api/py/read_link', PY_AI_SECRET: 'a'.repeat(64) };
  assert.deepEqual(loadConfig(on).web.python, { url: 'https://nasrinai.com/api/py/read_link', secret: 'a'.repeat(64) });
  const http = loadConfig({ ...on, PY_AI_URL: 'http://nasrinai.com/api/py/read_link' });
  assert.equal(http.web.python, null);
  assert.ok(http.warnings.some((w) => w.startsWith('PY_AI_URL')));
  const weak = loadConfig({ ...on, PY_AI_SECRET: 'short' });
  assert.equal(weak.web.python, null);
  assert.ok(weak.warnings.some((w) => w.startsWith('PY_AI_SECRET')));
});

test('page-preview candidates match the shared Python and JavaScript fixture', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./fixtures/page-preview-parity.json', import.meta.url), 'utf8'));
  for (const { pageUrl, html, imageUrls } of fixtures) assert.deepEqual(previewImageUrls(html, pageUrl), imageUrls);
});

test('Python page previews opt in separately and require the shared service configuration', () => {
  const base = { NODE_ENV: 'test', PY_AI_URL: 'https://nasrinai.com/api/py/read_link', PY_AI_SECRET: 'a'.repeat(40) };
  assert.equal(loadConfig(base).web.pythonPagePreviews, null);
  const config = loadConfig({ ...base, PY_PAGE_PREVIEWS: 'true' });
  assert.equal(config.web.python, null);
  assert.equal(config.web.pythonPagePreviews.url, base.PY_AI_URL);
  assert.equal(loadConfig({ ...base, PY_PAGE_PREVIEWS: 'true', PY_AI_SECRET: '' }).web.pythonPagePreviews, null);
});

test('page previews use Python metadata and fall back to JavaScript when the service fails', async () => {
  const url = 'https://example.com/article';
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const preview = { pageUrl: url, imageUrls: ['https://example.com/cover.png'] };
  for (const [status, response, expectedImage] of [
    [200, { preview }, 'https://example.com/cover.png'],
    [503, {}, 'https://example.com/fallback.png'],
    [200, { preview: { ...preview, imageUrls: ['data:image/png;base64,AAAA'] } }, 'https://example.com/fallback.png']
  ]) {
    let sent;
    const reader = createPythonReader({
      url: 'https://service.example/api/py/read_link',
      secret: 's'.repeat(40),
      fetchImpl: async (_endpoint, request) => {
        sent = JSON.parse(request.body);
        return reply(status, response)();
      }
    });
    const images = [];
    const previews = createPagePreviews({
      remotePreview: reader.pagePreview,
      readLinkImpl: async () => ({ url, html: '<meta property="og:image" content="/fallback.png">' }),
      readBytesImpl: async (imageUrl) => {
        images.push(imageUrl);
        return { bytes: png };
      }
    });
    assert.deepEqual(await previews.preview(url), { type: 'image/png', bytes: png, pageUrl: url });
    assert.deepEqual(sent, { op: 'preview', url });
    assert.deepEqual(images, [expectedImage]);
  }
});
