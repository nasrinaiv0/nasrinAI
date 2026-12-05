"""Verify provider requests and the private Python search endpoint without network access."""
import io
import json
import unittest
from urllib.parse import parse_qs, urlsplit

from api.py.google_search import handle
from nasrinai_ai.web.google_search import MAX_RESPONSE_BYTES, search

ENV = {'PY_AI_SECRET': 's' * 40, 'WEB_GOOGLE_API_KEY': 'test-key', 'WEB_GOOGLE_CX': 'test-cx'}
HEADERS = {'authorization': 'Bearer ' + ENV['PY_AI_SECRET']}


class Response(io.BytesIO):
    status = 200


class GoogleSearch(unittest.TestCase):
    def test_uses_official_api_and_projects_only_result_fields(self):
        def open_search(request, *, timeout):
            url = urlsplit(request.full_url)
            self.assertEqual((url.scheme, url.netloc, url.path),
                             ('https', 'customsearch.googleapis.com', '/customsearch/v1'))
            self.assertEqual(parse_qs(url.query), {
                'key': ['test-key'], 'cx': ['test-cx'], 'q': ['weather & news'], 'num': ['10'], 'safe': ['active']
            })
            self.assertEqual(request.get_header('Accept'), 'application/json')
            self.assertEqual(timeout, 6)
            return Response(json.dumps({'items': [
                {'link': 'https://example.com/', 'title': '  News\t today ', 'snippet': 'x' * 700,
                 'displayLink': 'example.com', 'unused': 'discarded'},
                {'title': 'no link'}, None
            ]}).encode())

        results = search('weather & news', api_key='test-key', engine_id='test-cx', open_impl=open_search)
        self.assertEqual(results, [
            {'link': 'https://example.com/', 'title': 'News today', 'snippet': 'x' * 600, 'displayLink': 'example.com'}
        ])

    def test_bounds_provider_response_and_handles_invalid_data_or_timeout(self):
        def timeout(*_args, **_kwargs):
            raise TimeoutError()

        for open_impl in (timeout, lambda *_a, **_kw: Response(b'x' * (MAX_RESPONSE_BYTES + 1)),
                          lambda *_a, **_kw: Response(b'not json')):
            with self.subTest(open_impl=open_impl):
                self.assertEqual(search('find sources', api_key='test-key', engine_id='test-cx',
                                        open_impl=open_impl), [])

    def test_limits_provider_results(self):
        data = json.dumps({'items': [{'link': f'https://example.com/{i}'} for i in range(20)]})
        result = search('find sources', api_key='test-key', engine_id='test-cx',
                        open_impl=lambda *_a, **_kw: Response(data.encode()))
        self.assertEqual(len(result), 10)


class Endpoint(unittest.TestCase):
    def test_auth_config_and_input_fail_before_provider_access(self):
        def no_search(*_args, **_kwargs):
            self.fail('provider was called')

        body = b'{"query":"find sources"}'
        self.assertEqual(handle('POST', {}, body, ENV, no_search)[0], 401)
        self.assertEqual(handle('POST', HEADERS, body, {}, no_search)[0], 503)
        self.assertEqual(handle('GET', HEADERS, body, ENV, no_search)[0], 405)
        self.assertEqual(handle('POST', HEADERS, body, {'PY_AI_SECRET': ENV['PY_AI_SECRET']}, no_search)[0], 503)
        for bad_body in (b'{"query":33}', b'{"query":" "}', json.dumps({'query': 'x' * 181}).encode()):
            self.assertEqual(handle('POST', HEADERS, bad_body, ENV, no_search)[0], 400)
        self.assertEqual(handle('POST', HEADERS, b'x' * 8193, ENV, no_search)[0], 413)

    def test_passes_only_server_config_to_the_adapter(self):
        def fake_search(query, *, api_key, engine_id):
            self.assertEqual((query, api_key, engine_id), ('find sources', 'test-key', 'test-cx'))
            return []

        body = b'{"query":"find sources","api_key":"ignored","engine_id":"ignored"}'
        self.assertEqual(handle('POST', HEADERS, body, ENV, fake_search), (200, {'items': []}))
