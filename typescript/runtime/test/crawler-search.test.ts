import test from 'node:test';
import assert from 'node:assert/strict';
import { createWebCrawler } from '../src/web/crawler.js';

test('crawler search filters trusted hosts before result limiting and ranks term overlap', async () => {
  let queryPath = '';
  const crawler = createWebCrawler({
    store: {
      async request(_method, path) {
        queryPath = path;
        return [
          { url: 'https://attacker.example/a', title: 'TypeScript types', text_content: 'TypeScript types TypeScript types TypeScript types', fetched_at: '2026-10-29T03:00:00Z' },
          { url: 'https://www.typescriptlang.org/docs/', title: 'TypeScript handbook', text_content: 'TypeScript types are documented here with compiler examples.', fetched_at: '2026-10-28T03:00:00Z' },
          { url: 'http://www.typescriptlang.org/insecure', title: 'TypeScript', text_content: 'TypeScript types insecure result', fetched_at: '2026-10-29T04:00:00Z' }
        ];
      }
    }
  });
  const rows = await crawler.search('TypeScript types', { limit: 1, allowedHosts: ['www.typescriptlang.org'] });
  assert.match(queryPath, /limit=10$/);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, 'https://www.typescriptlang.org/docs/');
});

test('crawler search rejects empty queries and invalid host allowlists without querying storage', async () => {
  let calls = 0;
  const crawler = createWebCrawler({ store: { async request() { calls++; return []; } } });
  assert.deepEqual(await crawler.search('---'), []);
  assert.deepEqual(await crawler.search('TypeScript types', { allowedHosts: [] }), []);
  assert.equal(calls, 0);
});

test('recent unrelated hosts cannot crowd official sources out of the database batch', async () => {
  const official = { url: 'https://www.typescriptlang.org/docs/handbook/2/narrowing.html', title: 'TypeScript narrowing', text_content: 'TypeScript narrowing uses type guards to safely refine a value.' };
  const distractors = Array.from({ length: 12 }, (_, i) => ({
    url: 'https://discussion.example/thread/' + i, title: 'TypeScript forum', text_content: 'TypeScript narrowing discussion.'
  }));
  const crawler = createWebCrawler({ store: { async request(_method, path) {
    const params = new URL(path, 'https://data.example/').searchParams;
    const paths = [...distractors, official];
    // Model the store's filtering and limit in the same order as PostgREST.
    const filters = params.get('and') || '';
    const filtered = filters.includes('url.ilike.https://www.typescriptlang.org/*')
      ? paths.filter((row) => row.url.startsWith('https://www.typescriptlang.org/')) : paths;
    return filtered.slice(0, Number(params.get('limit')));
  } } });
  const hits = await crawler.search('TypeScript narrowing', { limit: 1, allowedHosts: ['www.typescriptlang.org'] });
  assert.deepEqual(hits.map((row) => row.url), [official.url]);
});

test('public technical retrieval skips private queries before contacting storage or the embedding provider', async (t) => {
  const old = process.env.SEMANTIC_KNOWLEDGE_ENABLED;
  process.env.SEMANTIC_KNOWLEDGE_ENABLED = 'true';
  t.after(() => {
    if (old === undefined) delete process.env.SEMANTIC_KNOWLEDGE_ENABLED;
    else process.env.SEMANTIC_KNOWLEDGE_ENABLED = old;
  });
  let storageCalls = 0, embeddingCalls = 0;
  const crawler = createWebCrawler({
    store: { async request() { storageCalls++; return []; } },
    embedder: { modelName: 'test', async embed() { embeddingCalls++; return [0]; } }
  });
  assert.deepEqual(await crawler.search('Debug Postgres. My password is an-example-only.', { allowedHosts: ['www.postgresql.org'] }), []);
  assert.equal(storageCalls, 0);
  assert.equal(embeddingCalls, 0);
});
