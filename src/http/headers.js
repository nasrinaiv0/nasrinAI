// Security headers. API responses can never be framed, sniffed or cached;
// pages get a strict CSP with no inline script (the lesson of audit finding M4).

export const PAGE_CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com https://maps.googleapis.com https://maps.gstatic.com",
  "style-src 'self'",
  "img-src 'self' data: blob: https://i.ytimg.com https://upload.wikimedia.org https://maps.gstatic.com https://*.googleapis.com",
  // api.openai.com + wss generativelanguage: the browser connects straight to the realtime voice provider with a short-lived token (docs/realtime*).
  // *.supabase.co: direct uploads to the project's private bucket (docs/uploads.md).
  "connect-src 'self' https://owner.nasrinai.com https://challenges.cloudflare.com https://*.supabase.co https://maps.googleapis.com https://maps.gstatic.com https://api.openai.com wss://generativelanguage.googleapis.com",
  // 'self': the sandboxed artifact frame (/artifact/frame.html, docs/artifacts.md).
  "frame-src 'self' https://challenges.cloudflare.com https://www.youtube-nocookie.com https://www.youtube.com https://www.tiktok.com https://www.facebook.com https://www.instagram.com https://player.vimeo.com https://www.dailymotion.com https://maps.google.com https://www.google.com",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'"
].join('; ');

export const API_CSP = "default-src 'none'; frame-ancestors 'none'";

// The artifact frame (/artifact/frame.html) runs code from a reply inside
// <iframe sandbox="allow-scripts">, an opaque origin. Its policy lets that code
// run (inline and eval, workers from blob:) but blocks every network request,
// form, nested frame and navigation target, and only NasrinAI may frame it.
export const ARTIFACT_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob:",
  "worker-src blob:",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "media-src data: blob:",
  "connect-src 'none'",
  "frame-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'self'"
].join('; ');

export function setBaseHeaders(res, { isProduction }) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Origin-Agent-Cluster', '?1');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  // Allow the first-party page to request location only after an explicit user action.
  // The browser still prompts for permission; this header does not grant it.
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(self), microphone=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

export function setApiHeaders(res) {
  res.setHeader('Content-Security-Policy', API_CSP);
  res.setHeader('Cache-Control', 'no-store');
}

export function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(text));
  res.end(text);
}
