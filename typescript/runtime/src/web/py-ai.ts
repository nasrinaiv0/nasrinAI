// Client for NasrinAI's Python AI functions (ADR-005, docs/python-ai.md).
// Opt-in (PY_LINK_READER=true with PY_AI_URL and PY_AI_SECRET). Any transport
// failure, timeout or unexpected answer returns null so the caller falls back to
// the JavaScript reader, which applies the same SSRF rules.

import { checkUrl } from './read-link.js';

const isResult = (v) => v && typeof v === 'object' && typeof v.url === 'string' && (typeof v.error === 'string' || typeof v.text === 'string');
const isPageUrl = (url) => typeof url === 'string' && url.length <= 4096 && Boolean(checkUrl(url));

// One authorised POST to a Python function; null on any failure (never throws, never logs bodies).
function pythonCaller({ url, secret, fetchImpl, timeoutMs, logger, name }) {
  return async (body) => {
    try {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (!res.ok) { logger?.warn(`python ${name} unavailable`, { status: res.status }); return null; }
      return await res.json();
    } catch (err) {
      logger?.warn(`python ${name} unavailable`, { error: String(err?.name || 'Error').slice(0, 60) });
      return null;
    }
  };
}

export function createPythonReader({ url, secret, fetchImpl = fetch, timeoutMs = 25_000, logger = null }) {
  const call = pythonCaller({ url, secret, fetchImpl, timeoutMs, logger, name: 'reader' });
  return {
    async readLink(raw, { maxChars, withHtml, allowedOrigin } = {}) {
      const out = await call({ url: String(raw ?? ''), maxChars, withHtml: withHtml === true, allowedOrigin: allowedOrigin || null });
      return isResult(out) ? out : null;
    },
    async crawlSite(raw, { maxPages, maxCharsPerPage } = {}) {
      const out = await call({ op: 'crawl', url: String(raw ?? ''), maxPages, maxCharsPerPage });
      return Array.isArray(out?.pages) && out.pages.length && out.pages.every(isResult) ? out.pages : null;
    },
    async pagePreview(url) {
      const preview = (await call({ op: 'preview', url }))?.preview;
      if (!isPageUrl(preview?.pageUrl) || !Array.isArray(preview.imageUrls)
          || preview.imageUrls.length > 3 || !preview.imageUrls.every(isPageUrl)) return null;
      return preview;
    }
  };
}

// A citation from Python is used only when it has the shape src/web/cite.js gives; anything else
// (Python's own "no citation" answers included) returns null and the JavaScript lookup runs.
const text = (v) => typeof v === 'string';
const isCitation = (c) => c && typeof c === 'object' && text(c.title) && c.title !== '' && text(c.url) && text(c.type)
  && (c.from === 'crossref' || c.from === 'page') && Array.isArray(c.authors) && (c.published === null || typeof c.published === 'object');

export function createPythonCite({ url, secret, fetchImpl = fetch, timeoutMs = 20_000, logger = null }) {
  const call = pythonCaller({ url, secret, fetchImpl, timeoutMs, logger, name: 'cite' });
  return {
    async lookup({ url: pageUrl = '', doi = null } = {}) {
      const out = await call({ url: pageUrl || null, doi: text(doi) ? doi.slice(0, 2000) : null });
      return isCitation(out?.citation) ? out.citation : null;
    }
  };
}

export function createPythonGoogleSearch({ url, secret, fetchImpl = fetch, logger = null }) {
  return {
    async search(query, timeoutMs) {
      try {
        const response = await fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` },
          body: JSON.stringify({ query }),
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs)
        });
        const result = await response.json();
        if ((response.status === 503 && ['not_configured', 'search_not_configured'].includes(result?.error))
          || (response.status === 401 && result?.error === 'unauthorized')) return null;
        if (response.ok && Array.isArray(result?.items) && result.items.every((item) => text(item?.link))) {
          return result.items;
        }
        logger?.warn('python Google search unavailable', { status: response.status });
      } catch (err) {
        logger?.warn('python Google search unavailable', { error: String(err?.name || 'Error').slice(0, 60) });
      }
      return [];
    }
  };
}
