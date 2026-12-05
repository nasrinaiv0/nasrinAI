import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createToolRegistry, ToolError } from '../src/tools/registry.js';

const caller = { tenantId: 'fixture', actor: { type: 'user', id: 'fixture-user' } };
const stopped = err => err instanceof ToolError && err.code === 'stopped';

function fixture(run) {
  return createToolRegistry({ tools: [{ name: 'fixture_read', description: 'Fixture', risk: 'read', who: ['user'], parameters: { type: 'object', properties: {} }, run }] });
}

test('an already cancelled tool request cannot start execution', async () => {
  let calls = 0;
  const reg = fixture(() => { calls++; return { ok: true }; });
  await assert.rejects(reg.run(caller, 'fixture_read', {}, { signal: AbortSignal.abort() }), stopped);
  assert.equal(calls, 0);
});

test('cancellation between validation and tool invocation prevents execution', async () => {
  let calls = 0;
  const controller = new AbortController();
  const reg = fixture(() => { calls++; return { ok: true }; });
  const pending = reg.run(caller, 'fixture_read', {}, { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, stopped);
  assert.equal(calls, 0);
});
