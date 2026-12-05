"""Transport for non-streaming OpenRouter web-search requests."""
import json
from http.client import HTTPException, HTTPSConnection
from typing import Callable

MAX_RESPONSE_BYTES = 256 * 1024


def request_search(
    payload: dict[str, object], api_key: str,
    connect: Callable[..., HTTPSConnection] = HTTPSConnection,
) -> dict[str, object]:
    connection = connect('openrouter.ai', timeout=10)
    try:
        # Match the Node adapter's fixed policy. Never accept a caller override.
        request = {**payload, 'provider': {'data_collection': 'deny'}}
        connection.request('POST', '/api/v1/responses', json.dumps(request, allow_nan=False), {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
        })
        response = connection.getresponse()
        request_id = response.getheader('x-request-id') or response.getheader('x-openrouter-request-id')
        result: dict[str, object] = {'status': response.status}
        if request_id and len(request_id) <= 200:
            result['request_id'] = request_id
        if 200 <= response.status < 300:
            body = response.read(MAX_RESPONSE_BYTES + 1)
            if len(body) > MAX_RESPONSE_BYTES:
                return {'error': 'provider_response_too_large'}
            result['body'] = body.decode('utf-8')
        return result
    except TimeoutError:
        return {'error': 'provider_timeout'}
    except (HTTPException, OSError, ValueError):
        return {'error': 'provider_unavailable'}
    finally:
        connection.close()
