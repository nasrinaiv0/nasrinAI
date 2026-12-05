"""Bounded OpenAI embedding transport for the shared retrieval adapter."""
import json
import math
import re
from http.client import HTTPException, HTTPSConnection
from typing import Callable

MODEL = 'text-embedding-3-small'
DIMENSIONS = 384
MAX_BATCH = 16
MAX_RESPONSE_BYTES = 256 * 1024
QUOTA = re.compile(r'\b(?:quota|billing|credit balance)\b', re.IGNORECASE)


def vectors_from(payload: object, count: int) -> list[list[float]]:
    rows = payload.get('data') if isinstance(payload, dict) else None
    if not isinstance(rows, list) or len(rows) != count:
        raise ValueError('invalid embedding count')
    vectors: dict[int, list[float]] = {}
    for position, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError('invalid embedding row')
        index = row.get('index')
        if type(index) is not int:
            index = position
        vector = row.get('embedding')
        if (not 0 <= index < count or index in vectors
                or not isinstance(vector, list) or len(vector) != DIMENSIONS
                or not all(type(value) in (int, float) and math.isfinite(value) for value in vector)):
            raise ValueError('invalid embedding shape')
        vectors[index] = vector
    return [vectors[index] for index in range(count)]


def quota_exhausted(raw: bytes) -> bool:
    try:
        data = json.loads(raw)
    except (ValueError, RecursionError):
        return False
    error = data.get('error') if isinstance(data, dict) else None
    return isinstance(error, dict) and (
        any(str(error.get(field, '')).lower() == 'insufficient_quota' for field in ('type', 'code'))
        or bool(QUOTA.search(str(error.get('message', ''))))
    )


def request_embeddings(
    texts: list[str], api_key: str,
    connect: Callable[..., HTTPSConnection] = HTTPSConnection,
) -> dict[str, object]:
    connection = connect('api.openai.com', timeout=3 if len(texts) == 1 else 12)
    try:
        payload = {'model': MODEL, 'dimensions': DIMENSIONS, 'input': texts[0] if len(texts) == 1 else texts}
        connection.request('POST', '/v1/embeddings', json.dumps(payload), {
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
        })
        response = connection.getresponse()
        if response.status == 429:
            return {'status': 429, 'quota_exhausted': quota_exhausted(response.read(8192))}
        if not 200 <= response.status < 300:
            return {'status': response.status}
        body = response.read(MAX_RESPONSE_BYTES + 1)
        if len(body) > MAX_RESPONSE_BYTES:
            return {'error': 'provider_response_too_large'}
        return {'status': response.status, 'vectors': vectors_from(json.loads(body), len(texts))}
    except (HTTPException, OSError, ValueError, RecursionError, OverflowError):
        return {'error': 'provider_unavailable'}
    finally:
        connection.close()
