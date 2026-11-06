import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeProvider } from '../src/ai/fake.js';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from './helpers.js';

const MESSAGE = 'Explain why ocean currents affect the weather.';
async function requestWith(overrides, message = MESSAGE) {
  const provider = createFakeProvider();
  const built = buildTestApp({ provider, env: { AI_PROVIDER: 'fake' }, chatOverrides: overrides });
  const srv = await serve(built.app);
  try {
    const response = await postJson(srv.url + '/v1/chat', { message }, bearer(USER_TOKEN));
    const data = await response.json();
    return { response, data, provider, logger: built.logger, store: built.store, conversations: built.conversations };
  } finally {
    await srv.close();
  }
}

test('optional memory and Library context failures do not prevent an otherwise valid model answer', async () => {
  const r = await requestWith({
    memory: { context: async () => { throw new Error('memory backend offline'); }, consolidate: async () => {} },
    library: { context: async () => { throw new Error('library backend offline'); } }
  });
  assert.equal(r.response.status, 200);
  assert.match(r.data.message.content, /ocean currents/i);
  assert.equal(r.provider.calls.length, 1);
  assert.ok(r.logger.lines.some((l) => l.msg === 'optional chat dependency unavailable'));
});

test('post-save memory and community learning failures never turn a saved answer into an error', async () => {
  const r = await requestWith({
    memory: { context: async () => null, consolidate: async () => { throw new Error('memory offline'); } },
    communityLearning: { context: async () => null, capture: async () => { throw new Error('capture offline'); } }
  });
  assert.equal(r.response.status, 200);
  assert.equal(r.data.message.role, 'assistant');
  assert.equal(r.provider.calls.length, 1);
  const log = r.logger.lines.filter((l) => l.msg === 'optional chat dependency unavailable');
  assert.ok(log.some((l) => l.task === 'memory_consolidation'));
  assert.ok(log.some((l) => l.task === 'community_learning'));
});

test('bad web source or archive cannot discard a finished assistant message', async () => {
  const url = 'https://example.com/ocean-currents';
  const r = await requestWith({
    readLinkImpl: async () => ({ url, title: 'Ocean article', text: 'Oceans move heat around the planet.' }),
    webAnswers: { save: async () => { throw new Error('archive offline'); } }
  }, 'Summarize this article: ' + url);
  assert.equal(r.response.status, 200);
  assert.ok(r.data.message.content.includes('Oceans') || r.data.message.content.includes('ocean'));
  assert.ok(r.logger.lines.some((l) => l.task === 'web_answer_archive'));
});

test('failed link fetch preserves normal chat and never fabricates fetched sources', async () => {
  const r = await requestWith({
    readLinkImpl: async () => { throw new Error('network unavailable'); }
  }, 'Summarize this article: https://example.com/failure');
  assert.equal(r.response.status, 200);
  assert.equal(r.provider.calls.length, 1);
  assert.ok(r.logger.lines.some((l) => l.task === 'linked_page_read'));
  assert.doesNotMatch(r.data.message.content, /\*\*Sources\*\*/);
});

test('retention cleanup failure does not prevent a user from sending a message', async () => {
  const r = await requestWith({
    storage: { sweep: async () => { throw new Error('cleanup service offline'); } }
  });
  assert.equal(r.response.status, 200);
  assert.equal(r.provider.calls.length, 1);
  assert.ok(r.logger.lines.some((l) => l.task === 'retention_sweep'));
});
