"""Vercel Python function: citation details for one source (ADR-005 phase 2, docs/citations.md).

Internal only: the Node server calls it with `Authorization: Bearer <PY_AI_SECRET>` after its own rate limit.
Without that secret configured it refuses every request (fail closed).
POST {"url": "https://..."} or {"doi": "10.1234/abc"} -> {"citation": {...}} or {"error": "...", "detail"?: "..."}
"""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.endpoint import gate, serve  # noqa: E402
from nasrinai_ai.web.cite import lookup  # noqa: E402

MAX_FIELD = 2000


def handle(method, headers, body, env=os.environ, lookup_impl=lookup):
    """(status, payload) for one request; kept apart from the HTTP class so it can be tested."""
    refused, data = gate(method, headers, body, env)
    if refused:
        return refused
    url, doi = data.get('url'), data.get('doi')
    if any(v is not None and (not isinstance(v, str) or len(v) > MAX_FIELD) for v in (url, doi)):
        return 400, {'error': 'bad_request'}
    return 200, lookup_impl(url, doi)


class handler(BaseHTTPRequestHandler):  # noqa: N801  Vercel deploys only this exact top-level class
    def do_POST(self):  # noqa: N802
        serve(self, handle)

    do_GET = do_POST

    def log_message(self, *_args):  # no request URLs or bodies in logs
        pass
