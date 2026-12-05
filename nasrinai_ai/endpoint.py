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


def serve(request: BaseHTTPRequestHandler, handle: Callable, max_body: int = MAX_BODY) -> None:
    """Answer one request on a function's `handler` class with handle(method, headers, body).

    Vercel only deploys a Python function whose file defines `class handler(BaseHTTPRequestHandler)` at the
    top level (or `app`/`def handler`), so each api/py file keeps that class and delegates here.
    """
    length = bounded_int(request.headers.get('content-length'), 0, 0, max_body + 1)
    body = request.rfile.read(length) if length else b''
    try:
        status, payload = handle(request.command, {k.lower(): v for k, v in request.headers.items()}, body)
    except Exception:  # noqa: BLE001  never leak a trace; the Node caller falls back to JavaScript
        status, payload = 500, {'error': 'internal'}
    out = json.dumps(payload).encode()
    request.send_response(status)
    request.send_header('Content-Type', 'application/json; charset=utf-8')
    request.send_header('Cache-Control', 'no-store')
    request.send_header('X-Content-Type-Options', 'nosniff')
    request.send_header('Content-Length', str(len(out)))
    request.end_headers()
    request.wfile.write(out)
