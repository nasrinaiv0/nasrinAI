// Optional Google Programmable Search adapter. Uses the official Custom Search JSON API;
// never scrapes Google's HTML results page or bypasses access controls.
const ENDPOINT = 'https://customsearch.googleapis.com/customsearch/v1';
const clean = (value, max = 600) => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Apply the same URL parsing and canonicalization to both provider transports.
function resultsOf(items) {
  const results = [];
  const seen = new Set();
  for (const item of Array.isArray(items) ? items : []) {
    let parsed;
    try { parsed = new URL(item?.link || ''); } catch { continue; }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) continue;
    const url = parsed.href;
    if (seen.has(url)) continue;
    seen.add(url);
    results.push({
      url,
      title: clean(item?.title, 240),
      snippet: clean(item?.snippet, 600),
      displayLink: clean(item?.displayLink, 120)
    });
    if (results.length === 10) break;
  }
  return results;
}

export function createGoogleWebSearch({ apiKey = '', engineId = '', remote = null, fetchImpl = fetch, timeoutMs = 6500 } = {}) {
  const key = String(apiKey || '').trim();
  const cx = String(engineId || '').trim();
  return {
    available: Boolean(key && cx),
    async search(rawQuery) {
      if (!key || !cx) return [];
      const query = clean(rawQuery, 180).toWellFormed();
      if (query.length < 2) return [];
      const items = await remote?.search(query);
      // An empty provider result is authoritative and costs no second request.
      if (Array.isArray(items)) return resultsOf(items);
      const url = new URL(ENDPOINT);
      url.search = new URLSearchParams({ key, cx, q: query, num: '10', safe: 'active' }).toString();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetchImpl(url, { method: 'GET', signal: controller.signal, headers: { Accept: 'application/json' } });
        if (!response.ok) return [];
        const data = await response.json();
        return resultsOf(data?.items);
      } catch {
        return [];
      } finally {
        clearTimeout(timer);
      }
    }
  };
}
