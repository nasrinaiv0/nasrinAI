const APP_PATH = /^\/(v1(\/[A-Za-z0-9_\-/]*)?|owner(\/[A-Za-z0-9_\-/]*)?|healthz)$/;

// Both Vercel entry points can receive the rewritten URL. Apply the marker
// only at its destination or when Vercel has already preserved the same path.
export function restorePath(url) {
  let parsed;
  try {
    parsed = new URL(url || '/', 'http://local');
  } catch {
    return url;
  }
  const [original, ...duplicates] = parsed.searchParams.getAll('__path');
  if (!original || duplicates.length || !APP_PATH.test(original)) return url;
  if (parsed.pathname !== '/api/index' && parsed.pathname !== original) return url;
  parsed.searchParams.delete('__path');
  const query = parsed.searchParams.toString();
  return query ? original + '?' + query : original;
}
