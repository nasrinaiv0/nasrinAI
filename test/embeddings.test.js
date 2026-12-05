import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOpenAIEmbedder, createPythonEmbeddingClient } from '../src/ai/embeddings.js';

test('embeddings: 384 numbers from OpenAI, contact details removed first', async () => {
  let sent;
  const fetchImpl = async (url, init) => {
    sent = { url, body: JSON.parse(init.body), auth: init.headers.Authorization };
    return Response.json({ data: [{ embedding: Array(384).fill(0.05) }] });
  };
  const e = createOpenAIEmbedder({ apiKey: 'sk-test', fetchImpl });
  assert.equal(e.modelName, 'openai/text-embedding-3-small@384');
  const v = await e.embed('Email me at a@b.com about tea');
  assert.equal(v.length, 384);
  assert.equal(sent.url, 'https://api.openai.com/v1/embeddings');
  assert.deepEqual({ model: sent.body.model, dimensions: sent.body.dimensions }, { model: 'text-embedding-3-small', dimensions: 384 });
  assert.equal(sent.body.input, 'Email me at [email] about tea');
  assert.equal(sent.auth, 'Bearer sk-test');
});

test('embeddings: errors and wrong sizes are refused', async () => {
  const bad = createOpenAIEmbedder({ apiKey: 'k', fetchImpl: async () => new Response('no', { status: 429 }) });
  await assert.rejects(bad.embed('x'), (err) => err.message.includes('429') && err.status === 429 && err.code === 'embedding_rate_limited');
  const quota = createOpenAIEmbedder({ apiKey: 'k', fetchImpl: async () => Response.json({
    error: { type: 'insufficient_quota', code: 'insufficient_quota', message: 'Quota/billing detail that must not be exposed.' }
  }, { status: 429 }) });
  await assert.rejects(quota.embed('x'), (err) => {
    assert.equal(err.message, 'embeddings answered 429');
    assert.equal(err.code, 'embedding_quota_exhausted');
    assert.equal(err.status, 429);
    return true;
  });
  const unauthorized = createOpenAIEmbedder({ apiKey: 'k', fetchImpl: async () => new Response('secret provider body must not be logged', { status: 401 }) });
  await assert.rejects(unauthorized.embed('x'), (err) => err.status === 401 && err.code === 'embedding_auth_rejected');
  const short = createOpenAIEmbedder({ apiKey: 'k', fetchImpl: async () => Response.json({ data: [{ embedding: [1, 2] }] }) });
  await assert.rejects(short.embed('x'), /unexpected shape/);
});

const PYTHON_URL = 'https://preview.example/api/py/embeddings';
const VECTOR = Array(384).fill(0.05);

test('Python embeddings get redacted input and keep the model and result ordering', async () => {
  const pythonEmbed = createPythonEmbeddingClient({
    url: PYTHON_URL, secret: 's'.repeat(40), fetchImpl: async (url, request) => {
      assert.equal(url, PYTHON_URL);
      assert.equal(request.headers.Authorization, 'Bearer ' + 's'.repeat(40));
      assert.deepEqual(JSON.parse(request.body), { texts: ['Email [email]', 'second'] });
      assert.equal(request.redirect, 'error');
      return Response.json({ status: 200, vectors: [VECTOR, Array(384).fill(0.15)] });
    }
  });
  const embedder = createOpenAIEmbedder({ apiKey: 'test-key', pythonEmbed, fetchImpl: () => assert.fail('duplicate call') });
  assert.equal(embedder.modelName, 'openai/text-embedding-3-small@384');
  const vectors = await embedder.embedMany(['Email a@b.com', 'second']);
  assert.deepEqual(vectors.map((vector) => vector[0]), [0.05, 0.15]);
});

test('embeddings use Node for explicit pre-dispatch failures, larger batches and custom models', async () => {
  let remote = 0;
  let direct = 0;
  const pythonEmbed = createPythonEmbeddingClient({
    url: PYTHON_URL, secret: 's'.repeat(40), fetchImpl: async () => {
      remote++;
      return Response.json({ error: 'provider_not_configured' }, { status: 503 });
    }
  });
  const fetchImpl = async (_url, request) => {
    direct++;
    const { input } = JSON.parse(request.body);
    return Response.json({ data: [].concat(input).map(() => ({ embedding: VECTOR })) });
  };
  const embedder = createOpenAIEmbedder({ apiKey: 'test-key', pythonEmbed, fetchImpl });
  await embedder.embed('query');
  await embedder.embedMany(Array(17).fill('query'));
  await createOpenAIEmbedder({ apiKey: 'test-key', model: 'custom', pythonEmbed, fetchImpl }).embed('query');
  assert.equal(remote, 1);
  assert.equal(direct, 3);
});

test('embeddings preserve quota errors and never replay a possibly billed request', async () => {
  for (const [response, expected] of [
    [{ status: 429, quota_exhausted: true }, { code: 'embedding_quota_exhausted' }],
    [{ error: 'provider_unavailable' }, /did not return a provider response/],
    [{ status: 200, vectors: [[1, 2]] }, /unexpected shape/]
  ]) {
    const pythonEmbed = createPythonEmbeddingClient({
      url: PYTHON_URL, secret: 's'.repeat(40), fetchImpl: async () => Response.json(response)
    });
    const embedder = createOpenAIEmbedder({ apiKey: 'test-key', pythonEmbed, fetchImpl: () => assert.fail('duplicate call') });
    await assert.rejects(embedder.embed('query'), expected);
  }
});
