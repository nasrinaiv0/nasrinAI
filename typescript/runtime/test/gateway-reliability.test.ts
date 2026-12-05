import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';
import { createPolicy } from '../src/ai/policy.js';
import { createRouter } from '../src/ai/router.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { ProviderError } from '../src/ai/provider.js';

const quiet = { info() {}, warn() {}, error() {} };
const OR_MODELS = [
  'nvidia/nemotron-3.5-lightning:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'google/gemma-4-31b-it:free'
];
function setup(openrouterFail, { independentFree = true } = {}) {
  const env = {
    AI_PROVIDER: 'openrouter',
    OPENROUTER_API_KEY: 'or-test-key',
    OPENAI_API_KEY: '',
    GEMINI_API_KEY: '',
    ROUTE_LEVEL_1: OR_MODELS.map((model) => 'openrouter:' + model).join(','),
    ...(independentFree ? {
      GROQ_API_KEY: 'test-groq-key', GROQ_MODEL: 'llama-3.3-70b-versatile',
      GROQ_FREE_MODELS: 'llama-3.3-70b-versatile'
    } : {})
  };
  const config = loadConfig(env);
  const openrouter = createFakeProvider({ models: OR_MODELS, failWith: openrouterFail });
  openrouter.listModelsForTask = async () => [];
  const groq = createFakeProvider({ models: ['llama-3.3-70b-versatile'], reply: () => 'Independent backup answered.' });
  const providers = independentFree ? { openrouter, groq } : { openrouter };
  const router = createRouter({ providers, config, logger: quiet });
  const policy = createPolicy({ provider: router, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  return { openrouter, groq, policy };
}
const request = { system: 'S', messages: [{ role: 'user', content: 'Explain the solar system briefly.' }], attachments: [] };

test('two different 503s on one OpenRouter gateway switch to an eligible independent free provider', async () => {
  const s = setup(() => new ProviderError('unavailable', 'gateway unavailable', 503));
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'groq');
  assert.equal(result.result.text, 'Independent backup answered.');
  assert.equal(s.openrouter.calls.length, 2, 'do not burn more requests on the same failed gateway');
  assert.equal(s.groq.calls.length, 1);
});

test('repeated HTTP 402 failures on distinct models skip remaining gateway routes', async () => {
  const s = setup(() => new ProviderError('busy', 'account payment required', 402));
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'groq');
  assert.equal(s.openrouter.calls.length, 2);
  assert.equal(s.groq.calls.length, 1);
});

test('model-specific 404 does not disable other models on the same gateway', async () => {
  const s = setup((r) => r.model === OR_MODELS[0] ? new ProviderError('unavailable', 'model not found', 404) : null);
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'openrouter');
  assert.equal(s.openrouter.calls.length, 2);
  assert.equal(s.groq.calls.length, 0);
});

test('no unauthorized paid or external route is invented when all allowed free routes fail', async () => {
  const s = setup(() => new ProviderError('unavailable', 'gateway unavailable', 503), { independentFree: false });
  await assert.rejects(s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request), (e) => e instanceof ProviderError);
  assert.equal(s.openrouter.calls.length, 2);
});

test('status-less provider errors remain model-specific so healthy same-gateway fallbacks still run', async () => {
  const s = setup((r) => r.model === OR_MODELS[2] ? null : new ProviderError('unavailable', 'model unavailable'));
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'openrouter');
  assert.equal(s.openrouter.calls.length, 3);
  assert.equal(s.groq.calls.length, 0);
});

test('different upstream failure classes remain model-specific until shared outage is established', async () => {
  const s = setup((r) => r.model === OR_MODELS[0] ? new ProviderError('unavailable', 'server error', 503)
    : r.model === OR_MODELS[1] ? new ProviderError('busy', 'model-specific credit failure', 402) : null);
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'openrouter');
  assert.equal(s.openrouter.calls.length, 3);
  assert.equal(s.groq.calls.length, 0);
});

test('Quick free reaches an independent provider after live-listed OpenRouter models exhaust the static retry cap', async () => {
  // In production, OpenRouter can return repeated 404/429 errors for a long
  // live-listed pool while the configured static ROUTE_LEVEL_1 is short.
  const freeModels = [
    'nvidia/nemotron-3.5-lightning:free',
    'nvidia/nemotron-3.5-super-vl:free',
    'nvidia/nemotron-3-super-120b-a12b:free',
    'nvidia/nemotron-3-ultra-550b-a55b:free',
    'google/gemma-4-26b-a4b-it:free',
    'google/gemma-4-31b-it:free'
  ];
  const config = loadConfig({
    AI_PROVIDER: 'openrouter',
    OPENROUTER_API_KEY: 'or-test-key',
    OPENAI_API_KEY: '',
    GEMINI_API_KEY: '',
    ROUTE_MAX_FAILOVERS: '3',
    ROUTE_LEVEL_1: 'openrouter:nvidia/nemotron-3.5-lightning:free',
    GROQ_API_KEY: 'test-groq-key',
    GROQ_MODEL: 'llama-3.3-70b-versatile',
    GROQ_FREE_MODELS: 'llama-3.3-70b-versatile'
  });
  const openrouter = createFakeProvider({
    models: freeModels,
    failWith: () => new ProviderError('unavailable', 'retired model', 404)
  });
  openrouter.listModelsForTask = async () => freeModels;
  const groq = createFakeProvider({
    models: ['llama-3.3-70b-versatile'],
    reply: () => 'Independent backup answered.'
  });
  const provider = createRouter({ providers: { openrouter, groq }, config, logger: quiet });
  const policy = createPolicy({ provider, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  const output = await policy.run(policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(output.spec.provider, 'groq', 'direct free provider is not starved by OpenRouter retry limits');
  assert.equal(output.result.text, 'Independent backup answered.');
  assert.equal(openrouter.calls.length, 2, 'use the independent provider before the old retry cap is exhausted');
  assert.equal(groq.calls.length, 1, 'the allowed backup was reached exactly once');
  assert.ok(openrouter.calls.length <= 24);
});

test('Quick Free switches to a healthy direct backup after two retired OpenRouter free models', async () => {
  const models = [
    'nvidia/nemotron-3.5-lightning:free',
    'nvidia/nemotron-3.5-super-vl:free',
    'nvidia/nemotron-3-super-120b-a12b:free',
    'nvidia/nemotron-3-ultra-550b-a55b:free',
    'google/gemma-4-26b-a4b-it:free',
    'google/gemma-4-31b-it:free'
  ];
  const config = loadConfig({
    AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'or-test-key',
    OPENAI_API_KEY: '', GEMINI_API_KEY: '',
    ROUTE_LEVEL_1: models.map(model => 'openrouter:' + model).join(','),
    GROQ_API_KEY: 'test-groq-key', GROQ_MODEL: 'llama-3.3-70b-versatile',
    GROQ_FREE_MODELS: 'llama-3.3-70b-versatile',
    ROUTE_MAX_FAILOVERS: '6'
  });
  const openrouter = createFakeProvider({
    models, failWith: () => new ProviderError('unavailable', 'retired model', 404)
  });
  openrouter.listModelsForTask = async () => models;
  const groq = createFakeProvider({ models: ['llama-3.3-70b-versatile'],
    reply: () => 'A healthy independent fallback answered.' });
  const router = createRouter({ providers: { openrouter, groq }, config, logger: quiet });
  const policy = createPolicy({ provider: router, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  const result = await policy.run(policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'groq');
  assert.equal(result.result.text, 'A healthy independent fallback answered.');
  assert.equal(openrouter.calls.length, 2, 'avoid exhausting the free retry pool on dead gateway models');
  assert.equal(groq.calls.length, 1);
});

test('one retired OpenRouter model does not preempt a healthy second OpenRouter model', async () => {
  const s = setup((req) => req.model === OR_MODELS[0] ? new ProviderError('unavailable', 'model not found', 404) : null);
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'openrouter');
  assert.equal(s.openrouter.calls.length, 2);
  assert.equal(s.groq.calls.length, 0);
});

test('three status-less free OpenRouter failures prefer a healthy independent provider before further model attempts', async () => {
  const models = [
    'nvidia/nemotron-3.5-lightning:free', 'nvidia/nemotron-3.5-super-vl:free',
    'nvidia/nemotron-3-super-120b-a12b:free', 'nvidia/nemotron-3-ultra-550b-a55b:free',
    'google/gemma-4-26b-a4b-it:free', 'google/gemma-4-31b-it:free'
  ];
  const config = loadConfig({
    AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'or-test-key',
    OPENAI_API_KEY: '', GEMINI_API_KEY: '',
    ROUTE_LEVEL_1: models.map(model => 'openrouter:' + model).join(','),
    GROQ_API_KEY: 'test-groq-key', GROQ_MODEL: 'llama-3.3-70b-versatile',
    GROQ_FREE_MODELS: 'llama-3.3-70b-versatile'
  });
  const openrouter = createFakeProvider({
    models, failWith: () => new ProviderError('unavailable', 'upstream connection failed')
  });
  openrouter.listModelsForTask = async () => models;
  const groq = createFakeProvider({ models: ['llama-3.3-70b-versatile'],
    reply: () => 'Independent provider is ready.' });
  const router = createRouter({ providers: { openrouter, groq }, config, logger: quiet });
  const policy = createPolicy({ provider: router, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  const answer = await policy.run(policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(answer.spec.provider, 'groq');
  assert.equal(answer.result.text, 'Independent provider is ready.');
  assert.equal(openrouter.calls.length, 3);
  assert.equal(groq.calls.length, 1);
});

test('two status-less failures still allow the third healthy OpenRouter model to answer', async () => {
  const s = setup((r) => r.model === OR_MODELS[2]
    ? null : new ProviderError('unavailable', 'upstream connection failed'));
  const result = await s.policy.run(s.policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.provider, 'openrouter');
  assert.equal(s.openrouter.calls.length, 3);
  assert.equal(s.groq.calls.length, 0);
});

test('free-model 429s do not block the GPT-6 Luna fallback (free-tier limits are not a gateway outage)', async () => {
  // Production 2026-12-04: two :free models answered 429, the gateway was marked unavailable,
  // and the designed Luna fallback for free Quick never ran ("NasrinAI cannot answer right now").
  const env = { AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'or-test-key', OPENAI_API_KEY: '', GEMINI_API_KEY: '',
    ROUTE_LEVEL_1: OR_MODELS.map((model) => 'openrouter:' + model).join(',') };
  const config = loadConfig(env);
  const openrouter = createFakeProvider({ models: [...OR_MODELS, 'openai/gpt-6-luna'],
    failWith: (r) => /:free$/.test(r.model) ? new ProviderError('busy', 'free model rate limited', 429) : null,
    reply: () => 'Luna answered.' });
  openrouter.listModelsForTask = async () => [];
  const router = createRouter({ providers: { openrouter }, config, logger: quiet });
  const policy = createPolicy({ provider: router, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  const result = await policy.run(policy.plan({ tier: 'nasrinai', message: 'Explain the solar system briefly.' }), request);
  assert.equal(result.spec.model, 'openai/gpt-6-luna');
  assert.equal(result.result.text, 'Luna answered.');
  assert.ok(openrouter.calls.some((c) => c.model === 'openai/gpt-6-luna'));
});

test('429s on paid OpenRouter models still mark the gateway unavailable for the turn', async () => {
  // OR_MODELS are :free, so use paid models to check that the shared-outage rule is kept.
  const env = { AI_PROVIDER: 'openrouter', OPENROUTER_API_KEY: 'or-test-key', OPENAI_API_KEY: '', GEMINI_API_KEY: '',
    ROUTE_LEVEL_1: 'openrouter:a/paid-one,openrouter:b/paid-two,openrouter:c/paid-three' };
  const config = loadConfig(env);
  const openrouter = createFakeProvider({ models: ['a/paid-one', 'b/paid-two', 'c/paid-three'], failWith: () => new ProviderError('busy', 'account rate limited', 429) });
  openrouter.listModelsForTask = async () => [];
  const router = createRouter({ providers: { openrouter }, config, logger: quiet });
  const policy = createPolicy({ provider: router, config, logger: quiet, retryWaitMs: 0, sleep: async () => {} });
  await assert.rejects(policy.run(policy.plan({ tier: 'pro', message: 'Explain the solar system briefly.' }), request));
  assert.ok(openrouter.calls.length <= 2, 'a shared paid 429 stops after two distinct models');
});
