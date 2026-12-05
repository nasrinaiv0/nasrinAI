"""Vercel Python function: the link reader and same-site crawl (ADR-005).

Internal only: the Node server calls it with `Authorization: Bearer <PY_AI_SECRET>`.
Without that secret configured it refuses every request (fail closed).
POST {"url": "...", "maxChars": 12000, "withHtml": false, "allowedOrigin": null}
POST {"op": "crawl", "url": "...", "maxPages": 5, "maxCharsPerPage": 6000}
POST {"op": "preview", "url": "..."}
"""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.endpoint import bounded_int, gate, serve  # noqa: E402
from nasrinai_ai.web.page_preview import preview_image_urls  # noqa: E402
from nasrinai_ai.web.read_link import crawl_site, read_link  # noqa: E402


def handle(method, headers, body, env=os.environ):
    """(status, payload) for one request; kept apart from the HTTP class so it can be tested."""
    refused, data = gate(method, headers, body, env)
    if refused:
        return refused
    if not isinstance(data.get('url'), str) or len(data['url']) > 2000:
        return 400, {'error': 'bad_request'}
    if data.get('op') == 'preview':
        page = read_link(data['url'], with_html=True, max_chars=200)
        preview = None
        if page.get('html'):
            preview = {'pageUrl': page['url'], 'imageUrls': preview_image_urls(page['html'], page['url'])}
        return 200, {'preview': preview}
    if data.get('op') == 'crawl':
        pages = crawl_site(data['url'], max_pages=bounded_int(data.get('maxPages'), 5, 1, 5),
                           max_chars_per_page=bounded_int(data.get('maxCharsPerPage'), 6000, 100, 60000))
        return 200, {'pages': pages}
    allowed = data.get('allowedOrigin')
    result = read_link(data['url'], max_chars=bounded_int(data.get('maxChars'), 12000, 100, 120000),
                       with_html=data.get('withHtml') is True,
                       allowed_origin=allowed if isinstance(allowed, str) and allowed else None)
    return 200, result


class handler(BaseHTTPRequestHandler):  # noqa: N801  Vercel deploys only this exact top-level class
    def do_POST(self):  # noqa: N802
        serve(self, handle)

    do_GET = do_POST

    def log_message(self, *_args):  # no request URLs or bodies in logs
        pass
