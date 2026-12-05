import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createConfirmations } from '../src/tools/confirm.js';
import { createToolRegistry } from '../src/tools/registry.js';
import { createMemoryStore } from '../src/store/memory-store.js';

test('confirmed action cannot replay across a fixed rate-limit window', async () => {
  let time = 659_000;
  const now = () => time;
  const store = createMemoryStore({ now });
  const caller = { tenantId: 'tenant-a', actor: { type: 'user', id: 'user-a' } };
  const conv = await store.createConversation({ tenantId: caller.tenantId, ownerType: caller.actor.type, ownerId: caller.actor.id });
  let executions = 0;
  const tools = createToolRegistry({ tools: [{ name: 'save_fixture', description: 'Save fixture', risk: 'write', who: ['user'], parameters: { properties: {} }, run: () => { executions++; return { ok: true }; } }] });
  const options = { secret: 'fixture', store, tools, now, conversations: { get: async () => conv, add: async (_, role, content) => ({ id: 'm', content }) }, logger: { info() {}, warn() {} } };
  const first = createConfirmations(options);
  const action = await first.create(caller, { name: 'save_fixture', args: {}, conversationId: conv.id });
  await first.confirm(caller, action.token);
  time += 2000;
  const second = createConfirmations(options);
  await assert.rejects(second.confirm(caller, action.token), { code: 'action_used' });
  assert.equal(executions, 1);
});

test('concurrent confirmation, cancellation and foreign owner cannot execute a second action', async () => {
  const now = () => 659_000;
  const store = createMemoryStore({ now });
  const caller = { tenantId: 'tenant-a', actor: { type: 'user', id: 'user-a' } };
  const conv = await store.createConversation({ tenantId: caller.tenantId, ownerType: caller.actor.type, ownerId: caller.actor.id });
  let executions = 0;
  const tools = createToolRegistry({ tools: [{ name: 'save_fixture', description: 'Save fixture', risk: 'write', who: ['user'], parameters: { properties: {} }, run: () => { executions++; return { ok: true }; } }] });
  const options = { secret: 'fixture', store, tools, now, conversations: { get: async () => conv, add: async (_, role, content) => ({ id: 'm', content }) }, logger: { info() {}, warn() {} } };
  const a = createConfirmations(options), b = createConfirmations(options);
  const action = await a.create(caller, { name: 'save_fixture', args: {}, conversationId: conv.id });
  await assert.rejects(b.confirm({ ...caller, tenantId: 'tenant-b' }, action.token), { code: 'not_found' });
  const results = await Promise.allSettled([a.confirm(caller, action.token), b.confirm(caller, action.token), b.cancel(caller, action.token)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(executions, results[0].status === 'fulfilled' || results[1].status === 'fulfilled' ? 1 : 0);
  assert.ok(results.filter(r => r.status === 'rejected').every(r => r.reason.code === 'action_used'));
});

test('ambiguous connector outcome is not claimed as success and cannot be replayed', async () => {
  const now = () => 659_000;
  const store = createMemoryStore({ now });
  const caller = { tenantId: 'tenant-a', actor: { type: 'user', id: 'user-a' } };
  const conv = await store.createConversation({ tenantId: caller.tenantId, ownerType: caller.actor.type, ownerId: caller.actor.id });
  let executions = 0;
  const tools = createToolRegistry({ tools: [{ name: 'save_fixture', description: 'Save fixture', risk: 'write', who: ['user'], parameters: { properties: {} }, run: () => { executions++; return {}; } }] });
  const options = { secret: 'fixture', store, tools, now, conversations: { get: async () => conv, add: async (_, role, content) => ({ id: 'm', content }) }, logger: { info() {}, warn() {} } };
  const a = createConfirmations(options);
  const action = await a.create(caller, { name: 'save_fixture', args: {}, conversationId: conv.id });
  const outcome = await a.confirm(caller, action.token);
  assert.equal(outcome.ok, false);
  assert.match(outcome.message.content, /could not verify/i);
  await assert.rejects(a.confirm(caller, action.token), { code: 'action_used' });
  assert.equal(executions, 1);
});

test('a failed checkpoint completion leaves the claim held and prevents re-execution', async () => {
  const now = () => 659_000;
  const store = createMemoryStore({ now });
  const caller = { tenantId: 'tenant-a', actor: { type: 'user', id: 'user-a' } };
  const conv = await store.createConversation({ tenantId: caller.tenantId, ownerType: caller.actor.type, ownerId: caller.actor.id });
  let executions = 0;
  const tools = createToolRegistry({ tools: [{ name: 'save_fixture', description: 'Save fixture', risk: 'write', who: ['user'], parameters: { properties: {} }, run: () => { executions++; return { ok: true }; } }] });
  const options = { secret: 'fixture', store, tools, now, conversations: { get: async () => conv, add: async (_, role, content) => ({ id: 'm', content }) }, logger: { info() {}, warn() {} } };
  const a = createConfirmations(options);
  const action = await a.create(caller, { name: 'save_fixture', args: {}, conversationId: conv.id });
  store.finishActionCheckpoint = async () => false;
  await assert.rejects(a.confirm(caller, action.token), { code: 'action_outcome_unknown' });
  await assert.rejects(a.confirm(caller, action.token), { code: 'action_used' });
  assert.equal(executions, 1);
});

test('checkpoint state is scoped to owner, expires, and cannot be recovered after erasure', async () => {
  let time = 659_000;
  const store = createMemoryStore({ now: () => time });
  const conv = await store.createConversation({ tenantId: 'tenant-a', ownerType: 'user', ownerId: 'user-a' });
  const scope = { id: 'action-a', conversationId: conv.id, tenantId: 'tenant-a', ownerType: 'user', ownerId: 'user-a', expiresAt: new Date(time + 600_000).toISOString(), cancel: false };
  assert.equal(await store.claimActionCheckpoint({ ...scope, ownerId: 'user-b' }), 'not_found');
  assert.equal(await store.claimActionCheckpoint(scope), 'claimed');
  assert.equal(await store.finishActionCheckpoint({ ...scope, tenantId: 'tenant-b', state: 'succeeded' }), false);
  assert.equal(await store.finishActionCheckpoint({ ...scope, state: 'succeeded' }), true);
  assert.equal(await store.finishActionCheckpoint({ ...scope, state: 'uncertain' }), false);
  assert.equal(await store.claimActionCheckpoint(scope), 'succeeded');
  await store.deleteUserData({ tenantId: 'tenant-a', userId: 'user-a' });
  assert.equal(await store.claimActionCheckpoint(scope), 'not_found');
  time += 600_001;
  assert.equal(await store.claimActionCheckpoint(scope), 'expired');
});
