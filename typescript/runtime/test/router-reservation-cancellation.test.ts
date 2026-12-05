import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/ai/router.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { loadConfig } from '../src/config.js';
import { createProviderSpendHooks } from '../src/ai/provider-billing.js';

const config = loadConfig({ AI_PROVIDER: 'auto', OPENAI_API_KEY: 'sk-test-' + 'k'.repeat(30), LOCAL_AI_URL: 'http://127.0.0.1:11434/v1', LOCAL_AI_MODEL: 'llama3.1:8b' });
const logger = { info() {}, warn() {}, error() {} };

test('stop during spend reservation releases the unused hold and never invokes a provider', async () => {
  const controller = new AbortController();
  const local = createFakeProvider();
  const openai = createFakeProvider();
  const router = createRouter({ providers: { local, openai }, config, logger });
  const hold = { id: 'fixture', reservedUsd: 1 };
  const events = [];
  const budget = {
    reserveSpend: async () => { controller.abort(); return hold; },
    releaseSpend: async (h) => { assert.equal(h, hold); events.push('released'); },
    settleSpend: async () => { events.push('settled'); }
  };
  const spendHooks = createProviderSpendHooks({ config: { ...config, ai: { ...config.ai, routing: { ...config.ai.routing, budget: { enforced: true, reserveUsd: 1 } } } }, budget, caller: { id: 'fixture' } });
  await assert.rejects(router.generate({ system: 'S', messages: [{ role: 'user', content: 'fixture' }], route: config.ai.tiers.nasrinai, signal: controller.signal, spendHooks }), err => {
    assert.equal(err.kind, 'stopped');
    assert.equal(err.providerNotCalled, true);
    assert.equal(err.attempts.length, 0);
    return true;
  });
  assert.equal(local.calls.length + openai.calls.length, 0);
  assert.deepEqual(events, ['released']);
});

test('stop during a fallback reservation releases only the unused hold and preserves prior attempts', async () => {
  const controller = new AbortController();
  const local = createFakeProvider({ failWith: 'unavailable' });
  const openai = createFakeProvider();
  const router = createRouter({ providers: { local, openai }, config, logger });
  const events = [];
  let n = 0;
  const spendHooks = {
    reserve: async () => { const id = ++n; if (id === 2) controller.abort(); return { id }; },
    settle: async (hold) => { events.push('settled:' + hold.id); return {}; },
    release: async (hold) => { events.push('released:' + hold.id); }
  };
  await assert.rejects(router.generate({ system: 'S', messages: [{ role: 'user', content: 'fixture' }], route: config.ai.tiers.nasrinai, signal: controller.signal, spendHooks }), err => {
    assert.equal(err.kind, 'stopped');
    assert.notEqual(err.providerNotCalled, true);
    assert.equal(err.attempts.length, 1);
    return true;
  });
  assert.equal(local.calls.length, 1);
  assert.equal(openai.calls.length, 0);
  assert.deepEqual(events, ['settled:1', 'released:2']);
});
