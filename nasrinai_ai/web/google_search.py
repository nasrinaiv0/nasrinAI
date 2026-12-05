"""Google Programmable Search via the official JSON API."""
import json
import re
from http.client import HTTPException
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

ENDPOINT = 'https://customsearch.googleapis.com/customsearch/v1'
MAX_RESPONSE_BYTES = 256 * 1024
MAX_RESULTS = 10


class _NoRedirect(HTTPRedirectHandler):
    # The Google API key stays on the fixed Google endpoint.
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _clean(value, limit):
    if not isinstance(value, str):
        return ''
    return re.sub(r'\s+', ' ', re.sub(r'[\x00-\x1f\x7f\ufeff]', ' ', value)).strip()[:limit]


def search(query, *, api_key, engine_id, open_impl=None, timeout=6):
    try:
        params = urlencode({'key': api_key, 'cx': engine_id, 'q': query, 'num': MAX_RESULTS, 'safe': 'active'})
        request = Request(f'{ENDPOINT}?{params}', headers={'Accept': 'application/json'})
        open_request = open_impl or build_opener(_NoRedirect()).open
        with open_request(request, timeout=timeout) as response:
            if response.status != 200:
                return []
            body = response.read(MAX_RESPONSE_BYTES + 1)
        if len(body) > MAX_RESPONSE_BYTES:
            return []
        data = json.loads(body)
    except (OSError, HTTPException, ValueError, RecursionError):
        return []

    items = data.get('items') if isinstance(data, dict) else None
    if not isinstance(items, list):
        return []
    return [
        {
            'link': item['link'],
            'title': _clean(item.get('title'), 240),
            'snippet': _clean(item.get('snippet'), 600),
            'displayLink': _clean(item.get('displayLink'), 120),
        }
        for item in items[:MAX_RESULTS]
        if isinstance(item, dict) and isinstance(item.get('link'), str)
    ]
