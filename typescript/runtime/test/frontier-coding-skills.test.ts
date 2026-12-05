import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { codingSkillFor } from '../src/ai/coding-skills.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { createPolicy } from '../src/ai/policy.js';
import { loadConfig } from '../src/config.js';
import { runHeldoutEvaluation } from '../src/knowledge/quality-benchmark.js';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from './helpers.js';

test('Code selects a full-stack workflow and carries it through repeated continuations', () => {
  const first = { role: 'user', content: 'Build a website with a backend for bookings' };
  const next = { role: 'user', content: 'Continue' };
  for (const history of [[first], [first, next], [first, next, next]]) {
    assert.equal(codingSkillFor({ message: history.at(-1).content, history, auto: true }).id, 'frontier-website');
  }
  assert.equal(codingSkillFor({ message: first.content, auto: false }), null);
  assert.equal(codingSkillFor({ message: 'Review this patch before merge', auto: true }).id, 'frontier-review');
  assert.equal(codingSkillFor({ message: 'Hello', auto: true }), null);
});

test('website skill keeps a model working when it stops after editing without a check', async () => {
  const executed = [];
  const makeTool = (name, run, properties = {}) => ({
    name, run, description: name, risk: 'read', who: ['user'], parameters: { properties, required: Object.keys(properties) }
  });
  const edit = makeTool('code_write', async () => {
    executed.push('edit');
    return { path: 'app/page.tsx', created: true };
  });
  const check = makeTool('github_run_command', async ({ command }) => {
    executed.push(command);
    return { ok: true, workspace_files: 1, exit_code: 0, command };
  }, { command: { type: 'string' } });
  const call = (name, id, args = {}) => ({ toolCalls: [{ id, name, arguments: JSON.stringify(args) }] });
  const provider = createFakeProvider({ reply: (req) => {
    const last = req.messages.at(-1);
    if (last.role === 'user' && /no passing verification yet/.test(last.content)) return call('github_run_command', 'test', { command: 'npm test' });
    if (last.role === 'user') return call('code_write', 'edit');
    if (last.toolCallId === 'edit') return call('github_run_command', 'read', { command: 'cat src/test.js' });
    if (last.toolCallId === 'test') return 'The workspace edit passed npm test.';
    return 'Finished.';
  } });
  const built = buildTestApp({ provider, env: { ROUTING: 'smart', OPENAI_API_KEY: 'test' }, extraTools: [edit, check] });
  const srv = await serve(built.app);
  try {
    const response = await postJson(srv.url + '/v1/chat', { message: '/frontier-website build a booking app' }, bearer(USER_TOKEN));
    const body = await response.json();
    assert.equal(response.status, 200, JSON.stringify(body));
    assert.match(body.message.content, /passed npm test/);
    assert.deepEqual(executed, ['edit', 'cat src/test.js', 'npm test']);
    assert.match(provider.calls[0].system, /Build a full-stack website/);
    assert.match(provider.calls[0].system, /save-and-reload/);
  } finally { await srv.close(); }
});

test('signed, comparable website evidence promotes only an eligible model', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const now = Date.now();
  const profile = 'frontier-website-text-v1';
  const revision = 'a'.repeat(40);
  const config = loadConfig({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test',
    ROUTE_LEVEL_4: 'openai:baseline,openai:preferred' });
  const suite = { version: 'website-v1', task: 'coding', split: 'heldout',
    cases: Array.from({ length: 30 }, (_, i) => ({ id: 'case-' + i, prompt: 'Case ' + i, expected: 'correct' })) };
  async function measure(model, answer) {
    const identity = { provider: 'openai', model, effort: null };
    return runHeldoutEvaluation({ suite, identity, tier: 'ultra', paidQuick: false, profile, revision,
      kind: 'provider', now, privateKey, runCandidate: async () => ({ answer, identity }) });
  }
  const baseline = await measure('baseline', 'wrong');
  const preferred = await measure('preferred', 'correct');
  const unavailable = await measure('unavailable', 'correct');
  const provider = createFakeProvider();
  const logger = { info() {}, warn() {} };
  const request = { system: 'S', messages: [{ role: 'user', content: 'Build website' }], attachments: [] };
  const codingSkill = codingSkillFor({ command: { command: 'frontier-website', rest: 'Build website' }, message: 'Build website' });
  for (const [reports, expected] of [
    [[baseline, preferred], 'preferred'],
    [[baseline, unavailable], 'baseline'],
    [[baseline, { ...preferred, signature: baseline.signature }], 'baseline']
  ]) {
    const policy = createPolicy({ config, provider, logger, now: () => now, codingEvidence: { publicKey, revision, reports } });
    const plan = policy.plan({ tier: 'ultra', message: 'Build website', codingSkill });
    assert.equal((await policy.run(plan, request)).spec.model, expected);
  }
});
