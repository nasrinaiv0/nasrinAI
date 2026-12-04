// Client for NasrinAI's Python AI functions (ADR-005, docs/python-ai.md).
// Opt-in (PY_LINK_READER=true with PY_AI_URL and PY_AI_SECRET). Any transport
// failure, timeout or unexpected answer returns null so the caller falls back to
// the JavaScript reader, which applies the same SSRF rules.

const isResult = (v) => v && typeof v === 'object' && typeof v.url === 'string' && (typeof v.error === 'string' || typeof v.text === 'string');

export function createPythonReader({ url, secret, fetchImpl = fetch, timeoutMs = 25_000, logger = null }) {
  const call = async (body) => {
    try {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!res.ok) { logger?.warn('python reader unavailable', { status: res.status }); return null; }
      return await res.json();
    } catch (err) {
      logger?.warn('python reader unavailable', { error: String(err?.name || 'Error').slice(0, 60) });
      return null;
    }
  };
  return {
    async readLink(raw, { maxChars, withHtml, allowedOrigin } = {}) {
      const out = await call({ url: String(raw ?? ''), maxChars, withHtml: withHtml === true, allowedOrigin: allowedOrigin || null });
      return isResult(out) ? out : null;
    },
    async crawlSite(raw, { maxPages, maxCharsPerPage } = {}) {
      const out = await call({ op: 'crawl', url: String(raw ?? ''), maxPages, maxCharsPerPage });
      return Array.isArray(out?.pages) && out.pages.length && out.pages.every(isResult) ? out.pages : null;
    }
  };
}
