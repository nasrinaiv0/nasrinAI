"""Vercel Python function: the link reader and same-site crawl (ADR-005).

Internal only: the Node server calls it with `Authorization: Bearer <PY_AI_SECRET>`.
Without that secret configured it refuses every request (fail closed).
POST {"url": "...", "maxChars": 12000, "withHtml": false, "allowedOrigin": null}
POST {"op": "crawl", "url": "...", "maxPages": 5, "maxCharsPerPage": 6000}
"""
import hmac
import json
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.web.read_link import crawl_site, read_link  # noqa: E402

MAX_BODY = 8192


def _bounded_int(value, default, low, high):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, n))


def handle(method, headers, body, env=os.environ):
    """(status, payload) for one request; kept apart from the HTTP class so it can be tested."""
    secret = str(env.get('PY_AI_SECRET') or '')
    if len(secret) < 32:
        return 503, {'error': 'not_configured'}
    auth = str(headers.get('authorization') or '')
    if not hmac.compare_digest(auth.encode(), f'Bearer {secret}'.encode()):
        return 401, {'error': 'unauthorized'}
    if method != 'POST':
        return 405, {'error': 'method_not_allowed'}
    if len(body) > MAX_BODY:
        return 413, {'error': 'too_large'}
    try:
        data = json.loads(body or b'{}')
    except ValueError:
        return 400, {'error': 'bad_json'}
    if not isinstance(data, dict) or not isinstance(data.get('url'), str) or len(data['url']) > 2000:
        return 400, {'error': 'bad_request'}
    if data.get('op') == 'crawl':
        pages = crawl_site(data['url'], max_pages=_bounded_int(data.get('maxPages'), 5, 1, 5),
                           max_chars_per_page=_bounded_int(data.get('maxCharsPerPage'), 6000, 100, 60000))
        return 200, {'pages': pages}
    allowed = data.get('allowedOrigin')
    result = read_link(data['url'], max_chars=_bounded_int(data.get('maxChars'), 12000, 100, 120000),
                       with_html=data.get('withHtml') is True,
                       allowed_origin=allowed if isinstance(allowed, str) and allowed else None)
    return 200, result


class handler(BaseHTTPRequestHandler):  # noqa: N801  (the name Vercel looks for)
    def _run(self):
        length = _bounded_int(self.headers.get('content-length'), 0, 0, MAX_BODY + 1)
        body = self.rfile.read(length) if length else b''
        status, payload = handle(self.command, {k.lower(): v for k, v in self.headers.items()}, body)
        out = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Length', str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    do_POST = _run
    do_GET = _run

    def log_message(self, *_args):  # no request URLs or bodies in logs
        pass
