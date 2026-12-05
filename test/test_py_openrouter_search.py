"""OpenRouter transport checks with no paid provider calls."""
import json
import unittest
from unittest.mock import Mock

from api.py.openrouter_search import MAX_BODY, handle
from nasrinai_ai.web.openrouter_search import MAX_RESPONSE_BYTES, request_search

ENV = {'PY_AI_SECRET': 's' * 40, 'OPENROUTER_API_KEY': 'test-key'}
HEADERS = {'authorization': 'Bearer ' + ENV['PY_AI_SECRET']}
PAYLOAD = {'model': 'test-model', 'instructions': 'Find a source', 'input': [{'role': 'user', 'content': 'Latest news'}],
           'max_output_tokens': 500, 'context': 'high', 'max_results': 20}


class Endpoint(unittest.TestCase):
    def test_auth_config_size_and_validation_fail_before_dispatch(self):
        search = Mock()
        body = json.dumps(PAYLOAD).encode()
        self.assertEqual(handle('POST', {}, body, ENV, search)[0], 401)
        self.assertEqual(handle('POST', HEADERS, body, {'PY_AI_SECRET': ENV['PY_AI_SECRET']}, search)[0], 503)
        self.assertEqual(handle('POST', HEADERS, b'x' * (MAX_BODY + 1), ENV, search)[0], 413)
        self.assertEqual(handle('POST', HEADERS, b'{"model":"model"}', ENV, search)[0], 400)
        search.assert_not_called()

    def test_only_server_credentials_and_search_tool_are_forwarded(self):
        search = Mock(return_value={'status': 200, 'body': '{}'})
        self.assertEqual(handle('POST', HEADERS, json.dumps({
            **PAYLOAD, 'api_key': 'ignored', 'stream': True, 'tools': [{'type': 'other'}],
        }).encode(), ENV, search), (200, {'status': 200, 'body': '{}'}))
        args, _ = search.call_args
        self.assertEqual(args[1], 'test-key')
        self.assertEqual(args[0], {
            **{key: value for key, value in PAYLOAD.items() if key not in ('context', 'max_results')},
            'tools': [{'type': 'openrouter:web_search', 'parameters': {
                'engine': 'auto', 'max_results': 10, 'max_total_results': 20, 'search_context_size': 'high',
            }}],
            'include': ['web_search_call.action.sources'],
        })


class Provider(unittest.TestCase):
    def test_preserves_status_and_request_id_without_reading_error_body(self):
        connect = Mock()
        connection = connect.return_value
        response = connection.getresponse.return_value
        response.status = 429
        response.getheader.return_value = 'provider-id'
        result = request_search({'model': 'model'}, 'test-key', connect)
        connect.assert_called_once_with('openrouter.ai', timeout=10)
        connection.request.assert_called_once_with('POST', '/api/v1/responses', '{"model": "model"}',
                                                   {'Authorization': 'Bearer test-key', 'Content-Type': 'application/json'})
        self.assertEqual(result, {'status': 429, 'request_id': 'provider-id'})
        response.read.assert_not_called()
        connection.close.assert_called_once()

    def test_bounds_body_and_closes_connection_on_timeout(self):
        connect = Mock()
        connection = connect.return_value
        response = connection.getresponse.return_value
        response.status = 200
        response.getheader.return_value = None
        response.read.return_value = b'x' * (MAX_RESPONSE_BYTES + 1)
        self.assertEqual(request_search({}, 'test-key', connect), {'error': 'provider_response_too_large'})
        response.read.assert_called_once_with(MAX_RESPONSE_BYTES + 1)
        connection.request.side_effect = TimeoutError()
        self.assertEqual(request_search({}, 'test-key', connect), {'error': 'provider_timeout'})
        self.assertEqual(connection.close.call_count, 2)
