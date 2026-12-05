import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { doiOf, personOf, metaFromHtml, metaFromCrossref, createCite } from '../src/web/cite.js';
import { createPythonCite } from '../src/web/py-ai.js';
import { loadConfig } from '../src/config.js';
import { useRemoteReader } from '../src/web/read-link.js';

const parity = JSON.parse(readFileSync(new URL('./fixtures/cite-parity.json', import.meta.url), 'utf8'));

test('the citation parity fixture still matches the JavaScript parser (the Python port is held to it too)', () => {
  for (const [text, expected] of parity.dois) assert.equal(doiOf(text), expected, String(text));
  for (const [raw, expected] of parity.people) assert.deepEqual(personOf(raw), expected, String(raw));
  for (const [html, url, expected] of parity.html) assert.deepEqual(metaFromHtml(html, url), expected, url);
  for (const [record, doi, expected] of parity.crossref) assert.deepEqual(metaFromCrossref(record, doi), expected, doi);
});

const CITATION = { type: 'article-journal', title: 'T', authors: [], published: null, url: 'https://doi.org/10.1/a', doi: '10.1/a', from: 'crossref' };

test('python cite: sends the secret and the request, keeps only well-formed citations', async () => {
  let seen;
  const fetchImpl = async (url, init) => { seen = { url, init }; return { ok: true, status: 200, json: async () => ({ citation: CITATION }) }; };
  const remote = createPythonCite({ url: 'https://x.example/api/py/cite', secret: 's'.repeat(40), fetchImpl });
  assert.deepEqual(await remote.lookup({ url: 'https://a.example/', doi: null }), CITATION);
  assert.equal(seen.url, 'https://x.example/api/py/cite');
  assert.equal(seen.init.headers.authorization, 'Bearer ' + 's'.repeat(40));
  assert.deepEqual(JSON.parse(seen.init.body), { url: 'https://a.example/', doi: null });
  const answer = (status, body) => createPythonCite({ url: 'u', secret: 's', fetchImpl: async () => ({ ok: status < 300, status, json: async () => body }) });
  assert.equal(await answer(200, { error: 'no_citation' }).lookup({ url: 'https://a.example/' }), null);
  assert.equal(await answer(200, { citation: { ...CITATION, title: '' } }).lookup({ url: 'https://a.example/' }), null);
  assert.equal(await answer(200, { citation: { ...CITATION, from: 'model' } }).lookup({ url: 'https://a.example/' }), null);
  assert.equal(await answer(503, {}).lookup({ url: 'https://a.example/' }), null);
  assert.equal(await createPythonCite({ url: 'u', secret: 's', fetchImpl: async () => { throw new Error('down'); } }).lookup({ doi: '10.1/a' }), null);
});

const limiter = (ok = true) => ({ cite: async () => ok });
const now = () => new Date('2026-12-04T10:00:00Z');

test('cite uses Python first, after the rate limit, and adds the access date', async () => {
  const calls = [];
  const cite = createCite({ limiter: limiter(), now, remote: { lookup: async (req) => { calls.push(req); return CITATION; } } });
  assert.deepEqual(await cite.lookup({}, { doi: 'doi:10.1234/A' }), { citation: { ...CITATION, accessed: '2026-12-04' } });
  assert.deepEqual(calls, [{ url: '', doi: 'doi:10.1234/A' }]);
  await assert.rejects(createCite({ limiter: limiter(false), remote: { lookup: async () => { throw new Error('not called'); } } }).lookup({}, { doi: '10.1234/a' }), { status: 429 });
  await assert.rejects(createCite({ limiter: limiter(), remote: { lookup: async () => { throw new Error('not called'); } } }).lookup({}, {}), { status: 400 });
});

test('cite falls back to JavaScript when Python cannot answer, and skips Python for injected networks', async () => {
  const page = { url: 'https://p.example/', title: 'Page title', html: '<meta name="citation_title" content="From JS">' };
  let remoteCalls = 0;
  const remote = { lookup: async () => { remoteCalls += 1; return null; } };
  const readLinkImpl = async () => page;
  // Injected reader: Python is never asked.
  const injected = await createCite({ limiter: limiter(), now, remote, readLinkImpl }).lookup({}, { url: 'https://p.example/' });
  assert.equal(injected.citation.title, 'From JS');
  assert.equal(remoteCalls, 0);
  // Real network, Python unavailable: the JavaScript lookup answers with its own checks.
  await assert.rejects(createCite({ limiter: limiter(), now, remote }).lookup({}, { url: 'http://127.0.0.1/' }), { status: 422, code: 'source_unavailable' });
  assert.equal(remoteCalls, 1);
});

test('a failed Python citation does not send the message source back to Python', async (t) => {
  const calls = [];
  useRemoteReader({ readLink: async () => { calls.push('remote read'); return null; } });
  t.after(() => useRemoteReader(null));
  const remote = { lookup: async () => { calls.push('remote citation'); return null; } };
  await assert.rejects(createCite({ limiter: limiter(), remote }).lookup({}, { url: 'not a web address' }), {
    status: 422,
    code: 'source_unavailable'
  });
  assert.deepEqual(calls, ['remote citation']);
});

test('config: python cite is off by default and shares PY_AI_URL and PY_AI_SECRET', () => {
  const base = { NODE_ENV: 'test' };
  assert.equal(loadConfig(base).web.pythonCite, null);
  const on = { ...base, PY_CITE: 'true', PY_AI_URL: 'https://nasrinai.com/api/py/read_link', PY_AI_SECRET: 'a'.repeat(64) };
  assert.deepEqual(loadConfig(on).web.pythonCite, { url: 'https://nasrinai.com/api/py/cite', secret: 'a'.repeat(64) });
  assert.equal(loadConfig(on).web.python, null, 'the reader keeps its own flag');
  assert.equal(loadConfig({ ...on, PY_AI_SECRET: 'short' }).web.pythonCite, null);
  assert.equal(loadConfig({ ...on, PY_AI_URL: 'http://nasrinai.com/api/py/read_link' }).web.pythonCite, null);
  assert.equal(loadConfig({ ...on, PY_CITE: 'yes' }).web.pythonCite, null);
});
