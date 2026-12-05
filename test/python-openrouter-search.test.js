import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadConfig } from '../src/config.js';
import { createPythonOpenRouterSearch } from '../src/web/py-ai.js';
import { createWebSearch } from '../src/web/search.js';

const url = 'https://preview.example/api/py/openrouter_search';
const secret = 's'.repeat(40);
const messages = [{ role: 'user', content: 'Research a source' }];
const parity = JSON.parse(readFileSync(new URL('./fixtures/openrouter-search-parity.json', import.meta.url), 'utf8'));
const providerBody = {
  output: [{ type: 'web_search_call' }, { type: 'message', content: [{
    type: 'output_text', text: 'Answer https://unverified.example/',
    annotations: [{ type: 'url_citation', url: 'https://official.example/', title: 'Official' }]
  }] }],
  usage: { input_tokens: 21, output_tokens: 15, input_tokens_details: { cached_tokens: 7 }, cost: 0.002 }
};

test('a pre-dispatch refusal cannot start a retry after the search deadline', async () => {
  let time = 0;
  let directCalls = 0;
  const search = createWebSearch({ apiKey: 'test-key', model: 'model', timeoutMs: 100, now: () => time,
    pythonSearch: async () => { time = 101; return null; },
    fetchImpl: async () => { directCalls++; return Response.json(providerBody); }
  });
  await assert.rejects(search.search({ messages }), { kind: 'timeout' });
  assert.equal(directCalls, 0);
});

test('invalid JSON success envelopes use the independent fallback and record a provider error', async () => {
  const telemetry = [];
  let googleCalls = 0;
  const search = createWebSearch({ apiKey: 'test-key', model: 'model',
    pythonSearch: createPythonOpenRouterSearch({ url, secret, fetchImpl: async () =>
      Response.json({ status: 200, request_id: 'invalid-provider-reply', body: '{"error":"unexpected"}' }) }),
    fetchImpl: () => assert.fail('no second OpenRouter request'), onTelemetry: (event) => telemetry.push(event),
    googleSearch: { available: true, async search() {
      googleCalls++;
      return [{ title: 'Fallback', url: 'https://fallback.example/' }];
    } }
  });
  const result = await search.search({ messages });
  assert.equal(googleCalls, 1);
  assert.equal(result.provider, 'google-custom-search');
  assert.deepEqual(telemetry.map((event) => event.status), ['error', 'fallback']);
  assert.equal(telemetry[0].providerRequestId, 'invalid-provider-reply');
  assert.equal(telemetry[0].errorCode, 'invalid_provider_response');
});

test('Python JSON search preserves model selection, citations, usage and telemetry', async () => {
  const telemetry = [];
  const remote = createPythonOpenRouterSearch({ url, secret, fetchImpl: async (target, request) => {
    assert.equal(target, url);
    assert.equal(request.headers.authorization, 'Bearer ' + secret);
    const payload = JSON.parse(request.body);
    assert.equal(payload.model, 'paid-model');
    assert.deepEqual(payload.input, messages);
    assert.equal(payload.context, 'high');
    assert.equal(payload.max_results, 20);
    assert.equal(payload.max_output_tokens, 500);
    assert.deepEqual(Object.keys(payload).sort(), ['context', 'input', 'instructions', 'max_output_tokens', 'max_results', 'model']);
    return Response.json({ status: 200, request_id: 'provider-req', body: JSON.stringify(providerBody) });
  } });
  const search = createWebSearch({ apiKey: 'test-key', model: 'default', pythonSearch: remote,
    fetchImpl: () => assert.fail('no second provider call'), onTelemetry: (event) => telemetry.push(event) });
  const result = await search.search({ messages, model: 'paid-model', maxTokens: 500 });
  assert.equal(result.text, 'Answer [unverified link omitted]');
  assert.deepEqual(result.citations, [{ url: 'https://official.example/', title: 'Official' }]);
  assert.equal(result.cachedTokens, 7);
  assert.equal(telemetry[0].providerRequestId, 'provider-req');
  assert.equal(telemetry[0].totalCostUsd, 0.002);
});

test('direct OpenRouter search matches the shared provider request fixture', async () => {
  let sent;
  const search = createWebSearch({ apiKey: 'test-key', model: parity.model,
    fetchImpl: async (_url, request) => { sent = JSON.parse(request.body); return Response.json(providerBody); }
  });
  await search.search({ system: 'Find a source', messages: parity.input, maxTokens: parity.max_output_tokens });
  const { instructions, ...request } = sent;
  assert.match(instructions, /^Find a source\n\nWeb research quality requirements:/);
  assert.deepEqual(request, parity);
});

test('Python search only permits a direct retry before dispatch and leaves streaming on Node', async () => {
  let direct = 0;
  let remote = 0;
  const search = createWebSearch({ apiKey: 'test-key', model: 'model',
    pythonSearch: createPythonOpenRouterSearch({ url, secret, fetchImpl: async () => {
      remote++;
      return Response.json({ error: 'provider_not_configured' }, { status: 503 });
    } }),
    fetchImpl: async () => { direct++; return Response.json(providerBody); }
  });
  await search.search({ messages });
  await search.search({ messages, onText: () => {} });
  await search.search({ messages: [{ role: 'user', content: 'x'.repeat(66_000) }] });
  assert.equal(remote, 1);
  assert.equal(direct, 3);
});

test('ambiguous transport failure and provider rate limits never replay an OpenRouter request', async () => {
  for (const [fetchImpl, expected] of [
    [async () => { throw new DOMException('timeout', 'TimeoutError'); }, 'timeout'],
    [async () => Response.json({ status: 429, request_id: 'limited' }), 'busy'],
    [async () => Response.json({ error: 'provider_timeout' }), 'timeout'],
    [async () => new Response('', { status: 502 }), 'unavailable']
  ]) {
    let direct = 0;
    const search = createWebSearch({ apiKey: 'test-key', model: 'model',
      pythonSearch: createPythonOpenRouterSearch({ url, secret, fetchImpl }),
      fetchImpl: async () => { direct++; return Response.json(providerBody); }
    });
    await assert.rejects(search.search({ messages }), { kind: expected });
    assert.equal(direct, 0);
  }
});

test('Python OpenRouter search is opt-in and reuses the Python service credentials', () => {
  const env = { NODE_ENV: 'test', PY_AI_URL: 'https://preview.example/api/py/read_link', PY_AI_SECRET: secret };
  assert.equal(loadConfig(env).web.pythonOpenRouterSearch, null);
  assert.deepEqual(loadConfig({ ...env, PY_OPENROUTER_SEARCH: 'true' }).web.pythonOpenRouterSearch, { url, secret });
});
