import { redactForProvider } from './redact.js';

// Embeddings use 384 dimensions so tenant and public technical retrieval can
// share the same configured model contract without mixing their data scopes.
export const EMBEDDING_DIMENSIONS = 384;
const DEFAULT_MODEL = 'text-embedding-3-small';

function providerError(status, quotaExhausted) {
  const error = new Error('embeddings answered ' + status);
  error.status = status;
  error.code = status === 401 || status === 403 ? 'embedding_auth_rejected'
    : status === 429 && quotaExhausted ? 'embedding_quota_exhausted'
    : status === 429 ? 'embedding_rate_limited'
    : status >= 500 ? 'embedding_provider_unavailable'
    : 'embedding_provider_rejected';
  return error;
}

export function createPythonEmbeddingClient({ url, secret, fetchImpl = fetch }) {
  return async (texts, timeoutMs) => {
    if (texts.length > 16) return null;
    const body = JSON.stringify({ texts });
    if (Buffer.byteLength(body) > 64 * 1024) return null;
    const response = await fetchImpl(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
      body, signal: AbortSignal.timeout(timeoutMs), redirect: 'error'
    });
    const result = await response.json();
    if ((response.status === 503 && ['not_configured', 'provider_not_configured'].includes(result?.error))
      || (response.status === 401 && result?.error === 'unauthorized')
      || (response.status === 413 && result?.error === 'too_large')) return null;
    if (!response.ok || !Number.isInteger(result?.status) || result.status < 200 || result.status > 599) {
      throw new Error('Python embeddings did not return a provider response');
    }
    if (result.status >= 300) throw providerError(result.status, result.quota_exhausted === true);
    return result;
  };
}

export function createOpenAIEmbedder({ apiKey, model = DEFAULT_MODEL, pythonEmbed = null, fetchImpl = fetch, timeoutMs = 4000, baseUrl = 'https://api.openai.com/v1' }) {
  return {
    modelName: `openai/${model}@${EMBEDDING_DIMENSIONS}`,
    async embedMany(texts) {
      if (!Array.isArray(texts) || texts.length > 1000) throw new Error('embeddings input count is outside the supported range');
      if (!texts.length) return [];
      const input = texts.map((text) => redactForProvider(String(text)).slice(0, 2000));
      const budget = input.length > 1 ? Math.max(timeoutMs, 15000) : timeoutMs;
      const deadline = performance.now() + budget;
      if (pythonEmbed && model === DEFAULT_MODEL) {
        const result = await pythonEmbed(input, budget);
        if (result !== null) {
          const vectors = result.vectors;
          if (!Array.isArray(vectors) || vectors.length !== input.length || !vectors.every(isVector)) {
            throw new Error('embeddings returned an unexpected shape');
          }
          return vectors;
        }
      }
      const resp = await fetchImpl(baseUrl + '/embeddings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({ model, input: input.length === 1 ? input[0] : input, dimensions: EMBEDDING_DIMENSIONS }),
        signal: AbortSignal.timeout(Math.max(0, Math.ceil(deadline - performance.now()))),
        redirect: 'error'
      });
      if (!resp.ok) {
        // Classify structured provider errors internally; never log or expose the body.
        let quotaExhausted = false;
        if (resp.status === 429) {
          try {
            const payload = await resp.clone().json();
            const providerError = payload?.error;
            const code = String(providerError?.code || '').toLowerCase();
            const type = String(providerError?.type || '').toLowerCase();
            const message = String(providerError?.message || '').toLowerCase();
            quotaExhausted = code === 'insufficient_quota' || type === 'insufficient_quota'
              || /\b(?:quota|billing|credit balance)\b/.test(message);
          } catch {}
        }
        throw providerError(resp.status, quotaExhausted);
      }
      const data = await resp.json();
      if (!Array.isArray(data?.data) || data.data.length !== input.length) throw new Error('embeddings returned an unexpected item count');
      const ordered = new Array(input.length);
      for (const [position, row] of data.data.entries()) {
        const index = Number.isInteger(row?.index) ? row.index : position;
        const vector = row?.embedding;
        if (index < 0 || index >= input.length || ordered[index] || !isVector(vector)) {
          throw new Error('embeddings returned an unexpected shape');
        }
        ordered[index] = vector;
      }
      if (ordered.some((vector) => !vector)) throw new Error('embeddings returned incomplete results');
      return ordered;
    },
    async embed(text) {
      return (await this.embedMany([text]))[0];
    }
  };
}

function isVector(vector) {
  return Array.isArray(vector) && vector.length === EMBEDDING_DIMENSIONS && vector.every(Number.isFinite);
}
