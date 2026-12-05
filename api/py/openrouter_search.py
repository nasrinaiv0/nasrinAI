"""Private Vercel endpoint for non-streaming OpenRouter web search."""
import os
import sys
from http.server import BaseHTTPRequestHandler

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from nasrinai_ai.endpoint import gate, serve  # noqa: E402
from nasrinai_ai.web.openrouter_search import request_search  # noqa: E402

MAX_BODY = 64 * 1024


def handle(method, headers, body, env=os.environ, search_impl=request_search):
    refused, payload = gate(method, headers, body, env, max_body=MAX_BODY)
    if refused:
        return refused
    api_key = env.get('OPENROUTER_API_KEY', '').strip()
    if not api_key:
        return 503, {'error': 'provider_not_configured'}

    model, instructions = payload.get('model'), payload.get('instructions')
    messages, limit = payload.get('input'), payload.get('max_output_tokens')
    context, total = payload.get('context'), payload.get('max_results')
    if (not isinstance(model, str) or not model.strip() or len(model) > 200
            or not isinstance(instructions, str) or not isinstance(messages, list)
            or not all(isinstance(message, dict) and message.get('role') in ('user', 'assistant', 'system')
                       and isinstance(message.get('content'), str) for message in messages)
            or type(limit) is not int or limit < 1
            or context not in ('medium', 'high') or total not in (10, 20)):
        return 400, {'error': 'bad_request'}

    return 200, search_impl({
        'model': model,
        'instructions': instructions,
        'input': [{'role': message['role'], 'content': message['content']} for message in messages],
        'max_output_tokens': limit,
        'tools': [{'type': 'openrouter:web_search', 'parameters': {
            'engine': 'auto', 'max_results': 10, 'max_total_results': total, 'search_context_size': context,
        }}],
        'include': ['web_search_call.action.sources'],
    }, api_key)


class handler(BaseHTTPRequestHandler):  # noqa: N801
    def do_POST(self):  # noqa: N802
        serve(self, handle, max_body=MAX_BODY)

    do_GET = do_POST

    def log_message(self, *_args):
        pass
