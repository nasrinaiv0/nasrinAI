import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGoogleWebSearch } from '../src/web/google-search.js';
import { createPythonGoogleSearch } from '../src/web/py-ai.js';
import { createWebSearch } from '../src/web/search.js';
import { loadConfig } from '../src/config.js';

test('Google search sends only the normalized query to Python and validates returned links', async () => {
  const item = { link: 'https://EXAMPLE.com', title: 'Title', snippet: 'Snippet', displayLink: 'example.com' };
  const url = 'https://preview.example/api/py/google_search';
  const secret = 's'.repeat(40);
  let remoteCalls = 0;
  const remote = createPythonGoogleSearch({ url, secret, fetchImpl: async (target, req) => {
    remoteCalls++;
    assert.equal(target, url);
    assert.equal(req.headers.authorization, 'Bearer ' + secret);
    assert.equal(req.redirect, 'error');
    assert.deepEqual(JSON.parse(req.body), { query: 'latest videos' });
    return Response.json({ items: [
      item, { ...item, link: 'https://example.com/' }, { ...item, link: 'javascript:alert(1)' },
      { ...item, link: 'https://user:pass@example.net/private' }
    ] });
  } });
  const google = createGoogleWebSearch({ apiKey: 'key', engineId: 'cx', remote,
    fetchImpl: async () => assert.fail('Python already ran the search') });
  assert.deepEqual(await google.search('  latest\t videos \n'), [
    { url: 'https://example.com/', title: 'Title', snippet: 'Snippet', displayLink: 'example.com' }
  ]);
  assert.deepEqual(await google.search(' '), []);
  assert.deepEqual(await createGoogleWebSearch({ remote }).search('latest videos'), []);
  assert.equal(remoteCalls, 1);
});

test('Google search retries directly only when Python explicitly refused before dispatch', async () => {
  const replies = [
    Response.json({ error: 'search_not_configured' }, { status: 503 }),
    Response.json({ error: 'unauthorized' }, { status: 401 }),
    new Response('', { status: 503 }),
    Response.json({ error: 'provider_unavailable' }, { status: 502 }),
    new DOMException('Timed out', 'TimeoutError'),
    Response.json({ items: [{ title: 'missing URL' }] }),
    Response.json({ items: [] })
  ];
  let fallbackCalls = 0;
  const remote = createPythonGoogleSearch({ url: 'https://preview.example/api/py/google_search',
    secret: 's'.repeat(40), fetchImpl: async () => {
      const reply = replies.shift();
      if (reply instanceof Error) throw reply;
      return reply;
    } });
  const google = createGoogleWebSearch({ apiKey: 'key', engineId: 'cx', remote, fetchImpl: async () => {
    fallbackCalls++;
    return Response.json({ items: [{ link: 'https://fallback.example/', title: 'Fallback' }] });
  } });
  assert.equal((await google.search('find sources'))[0].title, 'Fallback');
  assert.equal((await google.search('find sources'))[0].title, 'Fallback');
  while (replies.length) assert.deepEqual(await google.search('find sources'), []);
  assert.equal(fallbackCalls, 2);
});

test('direct and Python Google results match the shared provider fixture', async () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/google-search-parity.json', import.meta.url), 'utf8'));
  const options = { apiKey: 'key', engineId: 'cx' };
  const direct = createGoogleWebSearch({ ...options, fetchImpl: async () => Response.json(fixture.provider) });
  const remote = createPythonGoogleSearch({ url: 'https://preview.example/api/py/google_search', secret: 's'.repeat(40),
    fetchImpl: async () => Response.json({ items: fixture.projected }) });
  const python = createGoogleWebSearch({ ...options, remote, fetchImpl: async () => assert.fail('unexpected retry') });
  assert.deepEqual(await direct.search(fixture.query), fixture.expected);
  assert.deepEqual(await python.search(fixture.query), fixture.expected);
});

test('Python Google search requires its own flag and uses the existing Python endpoint settings', () => {
  const env = { NODE_ENV: 'test', PY_AI_URL: 'https://preview.example/api/py/read_link', PY_AI_SECRET: 's'.repeat(40) };
  assert.equal(loadConfig(env).web.pythonGoogleSearch, null);
  const enabled = { ...env, PY_GOOGLE_SEARCH: 'true' };
  assert.deepEqual(loadConfig(enabled).web.pythonGoogleSearch,
    { url: 'https://preview.example/api/py/google_search', secret: env.PY_AI_SECRET });
  assert.equal(loadConfig(enabled).web.python, null);
  assert.equal(loadConfig({ ...enabled, PY_AI_SECRET: 'short' }).web.pythonGoogleSearch, null);
});

test('Google Custom Search returns normalized, deduplicated HTTPS source candidates', async () => {
  let requested;
  const google = createGoogleWebSearch({
    apiKey: 'test-key',
    engineId: 'test-cx',
    fetchImpl: async (url) => {
      requested = new URL(url);
      return Response.json({ items: [
        { link: 'https://example.com/article', title: 'Article', snippet: 'Useful excerpt', displayLink: 'example.com' },
        { link: 'https://example.com/article', title: 'Duplicate', snippet: 'Duplicate excerpt' },
        { link: 'javascript:alert(1)', title: 'Unsafe' },
        { link: 'https://example.org/video', title: 'Video', snippet: 'Video source' }
      ] });
    }
  });
  const results = await google.search('latest public video');
  assert.equal(requested.origin, 'https://customsearch.googleapis.com');
  assert.equal(requested.searchParams.get('cx'), 'test-cx');
  assert.equal(requested.searchParams.get('q'), 'latest public video');
  assert.deepEqual(results.map((item) => item.url), ['https://example.com/article', 'https://example.org/video']);
  assert.equal(results[0].snippet, 'Useful excerpt');
});

test('Google Custom Search is an optional, failure-tolerant adapter', async () => {
  assert.deepEqual(await createGoogleWebSearch().search('query'), []);
  const google = createGoogleWebSearch({ apiKey: 'key', engineId: 'cx', fetchImpl: async () => new Response('', { status: 503 }) });
  assert.deepEqual(await google.search('query'), []);
});

test('successful OpenRouter search stays primary and does not promote unused Google candidates to citations', async () => {
  let requestBody;
  let googleCalls = 0;
  const googleSearch = {
    available: true,
    async search() {
      googleCalls += 1;
      return [{ url: 'https://example.com/source', title: 'Google source', snippet: 'Google excerpt', displayLink: 'example.com' }];
    }
  };
  const search = createWebSearch({
    apiKey: 'test-key',
    model: 'test-model',
    googleSearch,
    fetchImpl: async (_url, options) => {
      requestBody = JSON.parse(options.body);
      return Response.json({
        output: [{ type: 'message', content: [{ type: 'output_text', text: 'Here is the answer.', annotations: [
          { type: 'url_citation', url: 'https://official.example/page', title: 'Official source' }
        ] }] }],
        usage: { input_tokens: 10, output_tokens: 5 }
      });
    }
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'latest public video' }] });
  assert.doesNotMatch(JSON.stringify(requestBody.input), /Google excerpt/);
  assert.equal(googleCalls, 0, 'fallback search should not add latency to a successful primary request');
  assert.ok(!result.citations.some((source) => source.url === 'https://example.com/source'), 'candidate results must not be mislabeled as cited evidence');
  assert.ok(result.citations.some((source) => source.url === 'https://official.example/page'));
});


test('OpenRouter web research uses the server web-search tool and validates citations', async () => {
  let requestUrl;
  let requestBody;
  const search = createWebSearch({
    apiKey: 'openrouter-test-key',
    model: 'openrouter/auto',
    baseUrl: 'https://openrouter.ai/api/v1',
    fetchImpl: async (url, options) => {
      requestUrl = String(url);
      requestBody = JSON.parse(options.body);
      return Response.json({
        output: [{ type: 'message', content: [{ type: 'output_text', text: 'Verified answer.', annotations: [
          { type: 'url_citation', url: 'https://example.com/source', title: 'Source' },
          { type: 'url_citation', url: 'javascript:alert(1)', title: 'Unsafe' }
        ] }] }],
        usage: { input_tokens: 20, output_tokens: 8 }
      });
    }
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'What is the latest update?' }] });
  assert.equal(requestUrl, 'https://openrouter.ai/api/v1/responses');
  assert.equal(requestBody.model, 'openrouter/auto');
  assert.equal(requestBody.tools[0].type, 'openrouter:web_search');
  assert.equal(requestBody.tools[0].parameters.engine, 'auto');
  assert.equal(requestBody.tools[0].parameters.max_results, 10);
  assert.equal(result.text, 'Verified answer.');
  assert.deepEqual(result.citations.map((source) => source.url), ['https://example.com/source']);
});


test('Google fallback returns real search results when OpenRouter web search fails', async () => {
  const googleSearch = {
    available: true,
    async search() {
      return [
        { url: 'https://example.com/real-result', title: 'Real result', snippet: 'Provider-returned snippet', displayLink: 'example.com' },
        { url: 'https://example.com/real-result', title: 'Duplicate result', snippet: 'Duplicate' },
        { url: 'javascript:alert(1)', title: 'Unsafe result', snippet: 'Unsafe' },
        { url: 'https://user:pass@example.net/private', title: 'Credential URL', snippet: 'Unsafe' }
      ];
    }
  };
  const search = createWebSearch({
    apiKey: 'openrouter-test-key',
    model: 'openrouter/auto',
    googleSearch,
    fetchImpl: async () => new Response('unavailable', { status: 503 })
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'latest public video' }] });
  assert.match(result.text, /Real result/);
  assert.match(result.text, /Provider-returned snippet/);
  assert.deepEqual(result.citations.map((source) => source.url), ['https://example.com/real-result']);
  assert.equal(result.provider, 'google-custom-search');
  assert.equal(result.model, 'google-custom-search-json');
  assert.match(result.text, /discovery hints, not independently verified article content/);
  assert.doesNotMatch(result.text, /javascript:|user:pass|Duplicate result/);
});

test('Google fallback works without an OpenRouter key and does not call OpenRouter', async () => {
  let called = false;
  const search = createWebSearch({
    apiKey: '',
    model: 'openrouter/auto',
    googleSearch: {
      available: true,
      async search() { return [{ url: 'https://example.org/result', title: 'Fallback result', snippet: 'Verified search provider result' }]; }
    },
    fetchImpl: async () => { called = true; throw new Error('must not call OpenRouter'); }
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'latest update' }] });
  assert.equal(called, false);
  assert.deepEqual(result.citations.map((source) => source.url), ['https://example.org/result']);
});

test('model-authored URLs are stripped unless cited by search or supplied by the user', async () => {
  const search = createWebSearch({
    apiKey: 'openrouter-test-key',
    model: 'openrouter/auto',
    fetchImpl: async () => Response.json({
      output: [{ type: 'message', content: [{ type: 'output_text',
        text: 'Read [the official page](https://official.example/page) or https://invented.example/fake',
        annotations: [{ type: 'url_citation', url: 'https://official.example/page', title: 'Official page' }]
      }] }],
      usage: { input_tokens: 8, output_tokens: 6 }
    })
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'What is the latest update?' }] });
  assert.ok(result.text.includes('[the official page](https://official.example/page)'));
  assert.equal(result.text.includes('invented.example'), false);
  assert.ok(result.text.includes('unverified link omitted'));
});

test('explicit user-supplied URLs remain available in the answer', async () => {
  const search = createWebSearch({
    apiKey: 'openrouter-test-key',
    model: 'openrouter/auto',
    fetchImpl: async () => Response.json({
      output: [{ type: 'message', content: [{ type: 'output_text',
        text: 'This is the link you gave me: https://example.com/your-link'
      }] }],
      usage: { input_tokens: 8, output_tokens: 6 }
    })
  });
  const result = await search.search({ messages: [{ role: 'user', content: 'Please check https://example.com/your-link' }] });
  assert.ok(result.text.includes('https://example.com/your-link'));
});
