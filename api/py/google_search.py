"""Internal Vercel function for the Google Custom Search adapter."""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.endpoint import gate, serve  # noqa: E402
from nasrinai_ai.web.google_search import search  # noqa: E402


def handle(method, headers, body, env=os.environ, search_impl=search):
    refused, data = gate(method, headers, body, env)
    if refused:
        return refused
    query = data.get('query')
    if not isinstance(query, str) or not query.strip() or len(query) > 180:
        return 400, {'error': 'bad_request'}

    api_key = env.get('WEB_GOOGLE_API_KEY', '').strip()
    engine_id = env.get('WEB_GOOGLE_CX', '').strip()
    if not api_key or not engine_id:
        return 503, {'error': 'search_not_configured'}

    items = search_impl(query, api_key=api_key, engine_id=engine_id)
    if items is None:
        return 502, {'error': 'provider_unavailable'}
    return 200, {'items': items}


class handler(BaseHTTPRequestHandler):  # noqa: N801  Vercel requires a top-level handler
    def do_POST(self):  # noqa: N802
        serve(self, handle)

    do_GET = do_POST

    def log_message(self, *_args):
        pass
