"""Internal Python endpoint for OpenAI embeddings used in retrieval."""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.embeddings import MAX_BATCH, request_embeddings  # noqa: E402
from nasrinai_ai.endpoint import gate, serve  # noqa: E402

MAX_BODY = 64 * 1024


def handle(method, headers, body, env=os.environ, embed_impl=request_embeddings):
    refused, payload = gate(method, headers, body, env, max_body=MAX_BODY)
    if refused:
        return refused

    texts = payload.get('texts')
    if (not isinstance(texts, list) or not 1 <= len(texts) <= MAX_BATCH
            or not all(isinstance(text, str) and len(text) <= 2000 for text in texts)):
        return 400, {'error': 'bad_request'}
    api_key = env.get('OPENAI_API_KEY', '').strip()
    if not api_key:
        return 503, {'error': 'provider_not_configured'}

    return 200, embed_impl(texts, api_key)


class handler(BaseHTTPRequestHandler):  # noqa: N801
    def do_POST(self):  # noqa: N802
        serve(self, handle, max_body=MAX_BODY)

    do_GET = do_POST

    def log_message(self, *_args):
        pass
