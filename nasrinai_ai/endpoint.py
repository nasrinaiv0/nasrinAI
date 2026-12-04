"""Shared gate for NasrinAI's internal Python functions (ADR-005).

Every function under api/py/ is called only by the Node server with `Authorization: Bearer <PY_AI_SECRET>`.
Without a 32+ character secret configured it refuses every request (fail closed). Request URLs and bodies
are never logged.
"""
import hmac
import json
import os
from http.server import BaseHTTPRequestHandler
from typing import Callable, Mapping

MAX_BODY = 8192


def bounded_int(value, default, low, high):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return default
    return max(low, min(high, n))


def gate(method: str, headers: Mapping, body: bytes, env: Mapping = os.environ, max_body: int = MAX_BODY):
    """(None, data) for an authorised POST with a JSON object body, otherwise ((status, payload), None)."""
    secret = str(env.get('PY_AI_SECRET') or '')
    if len(secret) < 32:
        return (503, {'error': 'not_configured'}), None
    auth = str(headers.get('authorization') or '')
    if not hmac.compare_digest(auth.encode(), f'Bearer {secret}'.encode()):
        return (401, {'error': 'unauthorized'}), None
    if method != 'POST':
        return (405, {'error': 'method_not_allowed'}), None
    if len(body) > max_body:
        return (413, {'error': 'too_large'}), None
    try:
        data = json.loads(body or b'{}')
    except ValueError:
        return (400, {'error': 'bad_json'}), None
    if not isinstance(data, dict):
        return (400, {'error': 'bad_request'}), None
    return None, data


def make_handler(handle: Callable, max_body: int = MAX_BODY):
    """The BaseHTTPRequestHandler class Vercel runs, around a testable handle(method, headers, body)."""

    class Handler(BaseHTTPRequestHandler):
        def _run(self):
            length = bounded_int(self.headers.get('content-length'), 0, 0, max_body + 1)
            body = self.rfile.read(length) if length else b''
            try:
                status, payload = handle(self.command, {k.lower(): v for k, v in self.headers.items()}, body)
            except Exception:  # noqa: BLE001  never leak a trace; the Node caller falls back to JavaScript
                status, payload = 500, {'error': 'internal'}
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

    return Handler
