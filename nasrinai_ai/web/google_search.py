"""Google Programmable Search via the official JSON API."""
import json
from http.client import HTTPException
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

ENDPOINT = 'https://customsearch.googleapis.com/customsearch/v1'
MAX_RESPONSE_BYTES = 256 * 1024
MAX_RESULTS = 10
RESULT_FIELDS = ('link', 'title', 'snippet', 'displayLink')


class _NoRedirect(HTTPRedirectHandler):
    # The Google API key stays on the fixed Google endpoint.
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def search(query, *, api_key, engine_id, open_impl=None, timeout=6):
    try:
        params = urlencode({'key': api_key, 'cx': engine_id, 'q': query, 'num': MAX_RESULTS, 'safe': 'active'})
        request = Request(f'{ENDPOINT}?{params}', headers={'Accept': 'application/json'})
        open_request = open_impl or build_opener(_NoRedirect()).open
        with open_request(request, timeout=timeout) as response:
            if response.status != 200:
                return None
            body = response.read(MAX_RESPONSE_BYTES + 1)
        if len(body) > MAX_RESPONSE_BYTES:
            return None
        data = json.loads(body)
    except (OSError, HTTPException, ValueError, RecursionError):
        return None

    if not isinstance(data, dict):
        return None
    items = data.get('items', [])
    if not isinstance(items, list):
        return None
    # Node applies URL filtering, normalization, and the final result limit in both paths.
    return [
        {field: item[field] for field in RESULT_FIELDS if isinstance(item.get(field), str)}
        for item in items
        if isinstance(item, dict) and isinstance(item.get('link'), str)
    ]
