import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/ai/router.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { ProviderError } from '../src/ai/provider.js';
import { loadConfig } from '../src/config.js';

const config = loadConfig({ AI_PROVIDER: 'auto', OPENAI_API_KEY: 'sk-test-' + 'k'.repeat(30), LOCAL_AI_URL: 'http://127.0.0.1:11434/v1', LOCAL_AI_MODEL: 'llama3.1:8b' });
const logger = { info() {}, warn() {}, error() {} };
const request = (signal) => ({ system: 'S', messages: [{ role: 'user', content: 'fixture' }], route: config.ai.tiers.nasrinai, signal });
const stopped = (err) => err instanceof ProviderError && err.kind === 'stopped';

test('a cancelled request does not invoke or reserve a provider', async () => {
  const signal = AbortSignal.abort();
  const local = createFakeProvider();
  const openai = createFakeProvider();
  const router = createRouter({ providers: { local, openai }, config, logger });
  let reserves = 0;
  await assert.rejects(router.generate({ ...request(signal), spendHooks: {
    reserve: async () => { reserves++; return null; },
    settle: async () => ({})
  }}), stopped);
  assert.equal(reserves, 0);
  assert.equal(local.calls.length + openai.calls.length, 0);
});

test('cancellation racing with an upstream failure does not invoke fallback', async () => {
  const controller = new AbortController();
  const local = createFakeProvider({ failWith: () => {
    controller.abort();
    return new ProviderError('unavailable', 'fixture outage');
  }});
  const openai = createFakeProvider();
  const router = createRouter({ providers: { local, openai }, config, logger });
  await assert.rejects(router.generate(request(controller.signal)), stopped);
  assert.equal(local.calls.length, 1);
  assert.equal(openai.calls.length, 0);
});

test('cancellation during fallback health check retains accounting for the invoked provider', async () => {
  const controller = new AbortController();
  const local = createFakeProvider({ failWith: 'unavailable' });
  const openai = createFakeProvider();
  openai.id = 'health-check-fixture';
  openai.healthCheck = async () => { controller.abort(); return true; };
  const router = createRouter({ providers: { local, openai }, config, logger });
  await assert.rejects(router.generate(request(controller.signal)), err => {
    assert.equal(err.kind, 'stopped');
    assert.notEqual(err.providerNotCalled, true);
    assert.equal(err.attempts.length, 1);
    return true;
  });
  assert.equal(local.calls.length, 1);
  assert.equal(openai.calls.length, 0);
});
