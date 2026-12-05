import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRoutes, isCronAuthorized } from '../src/routes.js';
import { testConfig } from './helpers.js';

const secret = 'test-cron-secret-that-is-not-empty';

test('internal cron authorization requires the exact bearer secret', () => {
  assert.equal(isCronAuthorized({ headers: { authorization: 'Bearer ' + secret } }, secret), true);
  assert.equal(isCronAuthorized({ headers: { authorization: 'bearer ' + secret } }, secret), false);
  assert.equal(isCronAuthorized({ headers: { authorization: secret } }, secret), false);
  assert.equal(isCronAuthorized({ headers: { authorization: 'Bearer wrong' } }, secret), false);
});

test('internal cron authorization fails closed for missing, empty, oversized, or query-only credentials', () => {
  assert.equal(isCronAuthorized({ headers: {} }, secret), false);
  assert.equal(isCronAuthorized({ headers: { authorization: 'Bearer ' + secret } }, ''), false);
  assert.equal(isCronAuthorized({ headers: { authorization: 'Bearer ' + 'x'.repeat(600) } }, secret), false);
  assert.equal(isCronAuthorized({ headers: {}, url: '/v1/internal/knowledge-learning?secret=' + secret }, secret), false);
  assert.equal(isCronAuthorized(null, secret), false);
});

test('partial knowledge learning runs record which stage failed', async () => {
  const cases = [
    { semantic: { enabled: true }, expected: 'semantic_no_index_activity' },
    { semantic: { enabled: false }, results: [{ status: 'retry' }], expected: 'crawl_retry' },
    { semantic: { enabled: false }, indexFailure: 1, expected: 'knowledge_index_failed' },
    { semantic: { enabled: true, embedding_failures: 1, error_code: 'embedding_quota_exhausted' }, expected: 'embedding_quota_exhausted' }
  ];
  for (const { semantic, results = [], indexFailure = 0, expected } of cases) {
    let saved;
    const routes = buildRoutes({
      config: testConfig({ CRON_SECRET: secret }),
      store: { async request(_method, path, { body }) { if (path === 'knowledge_learning_runs') saved = body; } },
      crawler: {
        async enqueue() { return 0; },
        async processBatch() { return { processed: results.length, results }; },
        async indexSemanticPages() { return semantic; }
      },
      crawlerKnowledgeIndexer: { async syncBatch() { return { failed: indexFailure }; } }
    });
    const route = routes.find(({ path }) => path === '/v1/internal/knowledge-learning');
    await route.handler({ req: { headers: { authorization: 'Bearer ' + secret } } });
    assert.equal(saved?.status, 'partial', expected);
    assert.equal(saved?.error_code, expected);
  }
});
