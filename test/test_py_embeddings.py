"""Exercise embedding parity, the provider contract, and the private handler."""
import json
import unittest
from unittest.mock import Mock

from api.py.embeddings import handle
from nasrinai_ai.embeddings import DIMENSIONS, request_embeddings, vectors_from

ENV = {'PY_AI_SECRET': 's' * 40, 'OPENAI_API_KEY': 'test-key'}
HEADERS = {'authorization': 'Bearer ' + ENV['PY_AI_SECRET']}


class Embeddings(unittest.TestCase):
    def test_orders_vectors_by_index_and_rejects_bad_values(self):
        first = [0.1] * DIMENSIONS
        second = [0.2] * DIMENSIONS
        self.assertEqual(vectors_from({'data': [
            {'index': 1, 'embedding': second}, {'index': 0, 'embedding': first},
        ]}, 2), [first, second])
        for vector in ([True] * DIMENSIONS, [float('nan')] * DIMENSIONS, [0.1]):
            with self.subTest(vector=vector[:1]), self.assertRaises(ValueError):
                vectors_from({'data': [{'embedding': vector}]}, 1)
        with self.assertRaises(ValueError):
            vectors_from({'data': [
                {'index': 0, 'embedding': first}, {'index': 0, 'embedding': second},
            ]}, 2)

    def test_fixed_provider_shape_and_quota_error_sanitization(self):
        connect = Mock()
        connection = connect.return_value
        response = connection.getresponse.return_value
        response.status = 429
        response.read.return_value = b'{"error":{"code":"insufficient_quota","message":"private detail"}}'
        self.assertEqual(request_embeddings(['query'], 'test-key', connect), {'status': 429, 'quota_exhausted': True})
        connect.assert_called_once_with('api.openai.com', timeout=3)
        method, path, raw, headers = connection.request.call_args.args
        self.assertEqual((method, path), ('POST', '/v1/embeddings'))
        self.assertEqual(json.loads(raw), {'model': 'text-embedding-3-small', 'input': 'query', 'dimensions': 384})
        self.assertEqual(headers['Authorization'], 'Bearer test-key')
        connection.close.assert_called_once()

    def test_endpoint_validates_before_using_server_key(self):
        embed = Mock(return_value={'status': 200, 'vectors': [[0.1] * DIMENSIONS]})
        body = b'{"texts":["query"],"api_key":"ignored"}'
        self.assertEqual(handle('POST', {}, body, ENV, embed)[0], 401)
        self.assertEqual(handle('POST', HEADERS, body, {'PY_AI_SECRET': ENV['PY_AI_SECRET']}, embed)[0], 503)
        self.assertEqual(handle('POST', HEADERS, b'{"texts":[42]}', ENV, embed)[0], 400)
        embed.assert_not_called()
        self.assertEqual(handle('POST', HEADERS, body, ENV, embed)[0], 200)
        embed.assert_called_once_with(['query'], 'test-key')
