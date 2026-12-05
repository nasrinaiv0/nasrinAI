import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSkillCommands } from '../scripts/build-skill-commands.js';
import { resolveSkillCommand, skillCommandPrompt, skillCatalog, skillCommandCount } from '../src/skill-commands.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { loadConfig } from '../src/config.js';
import { createPythonSkillPrompt } from '../src/web/py-ai.js';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from './helpers.js';

const CORE = ['clone', 'blur', 'remove-background', 'upscale', 'image', 'video', 'rewrite', 'translate', 'summarize', 'shorten', 'expand', 'proofread', 'explain', 'debug', 'review', 'research', 'compare', 'plan', 'brainstorm', 'email', 'code', 'analyze', 'automate', 'search', 'browse', 'remember', 'recall', 'library', 'file', 'document', 'connect'];
const parity = JSON.parse(readFileSync(new URL('./fixtures/skill-prompt-parity.json', import.meta.url), 'utf8'));

test('the skill command catalog is generated from the skills list and is up to date', () => {
  const fresh = buildSkillCommands(readFileSync(new URL('../docs/NASRINAI_SKILLS.md', import.meta.url), 'utf8'));
  assert.deepEqual(skillCatalog().commands, fresh, 'run: node scripts/build-skill-commands.js');
  assert.ok(skillCommandCount() >= 650, 'every skill and professional has a command');
});

test('every command is unique, well formed, and never shadows a core command', () => {
  const names = skillCatalog().commands.map((c) => c.command);
  assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.match(n, /^[a-z0-9][a-z0-9-]{0,47}$/);
  for (const core of CORE) assert.equal(names.includes(core), false, core);
});

test('commands resolve case-insensitively with their text; unknown commands do not', () => {
  const sql = resolveSkillCommand('/SQL-Query-Writing find duplicate emails');
  assert.equal(sql.title, 'SQL query writing');
  assert.equal(sql.rest, 'find duplicate emails');
  assert.equal(resolveSkillCommand('/as-ceo').kind, 'profession');
  assert.equal(resolveSkillCommand('/not-a-real-command hi'), null);
  assert.equal(resolveSkillCommand('please /sql-query-writing'), null, 'only a leading command counts');
  assert.match(skillCommandPrompt(sql), /\/sql-query-writing \(skill: SQL query writing; area: Database Engineering\)/);
  assert.match(skillCommandPrompt({ ...sql, rest: '' }), /say what this skill does/);
  assert.equal(skillCommandPrompt(resolveSkillCommand('/as-ceo')), '', 'professions use Professional AI, not a note');
});

test('chat applies a skill command as a system note and /as-<role> as the chosen professional', async () => {
  const seen = [];
  const provider = createFakeProvider({ models: ['gpt-6-luna'], reply: (req) => { seen.push(req.system); return 'OK'; } });
  const built = buildTestApp({ verifyUser: async (t) => (t === USER_TOKEN ? { id: 'user-1' } : null), provider });
  const srv = await serve(built.app);
  try {
    assert.equal((await postJson(srv.url + '/v1/chat', { message: '/sql-query-writing list customers who ordered twice' }, bearer(USER_TOKEN))).status, 200);
    assert.match(seen.at(-1), /slash command \/sql-query-writing \(skill: SQL query writing/);
    assert.doesNotMatch(seen.at(-1), /\bCEO\b/, 'no professional without /as-ceo');
    assert.equal((await postJson(srv.url + '/v1/chat', { message: '/as-ceo should we open a second branch?' }, bearer(USER_TOKEN))).status, 200);
    assert.match(seen.at(-1), /\bCEO\b/);
    const list = await (await fetch(srv.url + '/v1/commands')).json();
    assert.equal(list.commands.filter((c) => c.kind !== 'image-edit').length, skillCommandCount(), 'the catalog is public for the composer menu');
  } finally { await srv.close(); }
});

test('the composer menu script is CSP-safe and loaded by the app', () => {
  const js = readFileSync(new URL('../public/slash-menu.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function/);
  assert.match(html, /<script src="\/slash-menu\.js" defer><\/script>/);
  for (const core of CORE) assert.match(js, new RegExp("'?" + core + "'?: '"), core + ' has a menu label');
});

test('retrying a saved turn reuses its slash skill and professional selection', async () => {
  const provider = createFakeProvider();
  const srv = await serve(buildTestApp({ provider }).app);
  try {
    for (const [message, expected] of [
      ['/sql-query-writing list customers who ordered twice', /slash command \/sql-query-writing/],
      ['/as-ceo should we open a second branch?', /\bCEO\b/]
    ]) {
      const sent = await postJson(srv.url + '/v1/chat', { message }, bearer(USER_TOKEN));
      assert.equal(sent.status, 200);
      const { conversation_id } = await sent.json();
      const retry = await postJson(srv.url + '/v1/chat', { conversation_id, regenerate: true }, bearer(USER_TOKEN));
      assert.equal(retry.status, 200);
      assert.match(provider.calls.at(-1).system, expected);
    }
  } finally { await srv.close(); }
});

test('Python skill prompts are independently opt-in and match local prompts', () => {
  const env = { NODE_ENV: 'test', PY_AI_SECRET: 's'.repeat(40), PY_AI_URL: 'https://preview.example/api/py/read_link' };
  assert.equal(loadConfig(env).ai.pythonSkillPrompt, null);
  assert.deepEqual(loadConfig({ ...env, PY_SKILL_PROMPT: 'true' }).ai.pythonSkillPrompt, {
    url: 'https://preview.example/api/py/skill_prompt', secret: env.PY_AI_SECRET
  });
  for (const entry of parity) {
    assert.equal(skillCommandPrompt(resolveSkillCommand('/sql-query-writing' + (entry.request.has_arguments ? ' use my data' : ''))), entry.prompt);
  }
});

test('chat sends only catalog metadata to Python, and refuses a mismatched prompt', async () => {
  const provider = createFakeProvider();
  const metadata = [];
  const auth = [];
  const remoteSkillPrompt = createPythonSkillPrompt({ url: 'https://preview.example/api/py/skill_prompt', secret: 's'.repeat(40),
    fetchImpl: async (_url, request) => {
      metadata.push(JSON.parse(request.body));
      auth.push([request.headers.authorization, request.redirect]);
      return Response.json({ prompt: metadata.length === 1 ? parity[0].prompt : 'invalid skill instruction' });
    }
  });
  const srv = await serve(buildTestApp({ provider, chatOverrides: { remoteSkillPrompt } }).app);
  try {
    const response = await postJson(srv.url + '/v1/chat', { message: '/sql-query-writing private fixture text' }, bearer(USER_TOKEN));
    assert.equal(response.status, 200);
    assert.ok(provider.calls.at(-1).system.includes(parity[0].prompt));
    const { conversation_id } = await response.json();
    assert.equal((await postJson(srv.url + '/v1/chat', { conversation_id, regenerate: true }, bearer(USER_TOKEN))).status, 200);
    assert.ok(provider.calls.at(-1).system.includes(parity[0].prompt));
    assert.doesNotMatch(provider.calls.at(-1).system, /invalid skill instruction/);
    assert.equal((await postJson(srv.url + '/v1/chat', { message: '/as-ceo should we open a branch?' }, bearer(USER_TOKEN))).status, 200);
    assert.deepEqual(metadata, [parity[0].request, parity[0].request]);
    assert.deepEqual(auth, Array.from({ length: 2 }, () => ['Bearer ' + 's'.repeat(40), 'error']));
  } finally { await srv.close(); }
});
