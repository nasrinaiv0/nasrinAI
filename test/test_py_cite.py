"""Python citation lookup: same answers as src/web/cite.js (shared fixture), lookup flow and the endpoint gate."""
import importlib.util
import io
import json
import os
import sys
import unittest
import urllib.error

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from nasrinai_ai.web import cite  # noqa: E402

with open(os.path.join(os.path.dirname(__file__), 'fixtures', 'cite-parity.json'), encoding='utf-8') as fh:
    PARITY = json.load(fh)


class Parity(unittest.TestCase):
    def test_dois_match_javascript(self):
        for text, expected in PARITY['dois']:
            with self.subTest(text=text):
                self.assertEqual(cite.doi_of(text), expected)

    def test_names_match_javascript(self):
        for raw, expected in PARITY['people']:
            with self.subTest(raw=raw):
                self.assertEqual(cite.person_of(raw), expected)

    def test_pages_match_javascript(self):
        for html, url, expected in PARITY['html']:
            with self.subTest(url=url):
                self.assertEqual(cite.meta_from_html(html, url), expected)

    def test_crossref_records_match_javascript(self):
        for record, doi, expected in PARITY['crossref']:
            with self.subTest(doi=doi):
                self.assertEqual(cite.meta_from_crossref(record, doi), expected)


class JavaScriptRules(unittest.TestCase):
    def test_values_convert_like_javascript(self):
        self.assertEqual(cite.js_string([1, None, 'a', [2.0, True]]), '1,,a,2,true')
        self.assertEqual(cite.js_string({'a': 1}), '[object Object]')
        self.assertEqual(cite.js_string(1e-7), '1e-7')
        self.assertEqual(cite.clean(' <b>a</b>  b﻿ ', 300), 'a b')
        self.assertTrue(cite.truthy([]) and cite.truthy({}))
        self.assertFalse(cite.truthy(0) or cite.truthy('') or cite.truthy(None) or cite.truthy(float('nan')))

    def test_malformed_percent_escapes_are_preserved(self):
        self.assertEqual(cite.doi_of('10.1234/%ff%fe'), '10.1234/%ff%fe')

    def test_an_empty_crossref_author_does_not_discard_the_remaining_names(self):
        source = cite.meta_from_crossref({'author': [None, {'family': 'Cruz', 'given': 'Ana'}, {'name': 'Research Team'}]}, '10.1234/study')
        self.assertEqual(source['authors'], [{'family': 'Cruz', 'given': 'Ana'}, {'literal': 'Research Team'}])


PAGE = ('<meta name="citation_title" content="Paper"><meta name="citation_doi" content="10.1234/p">'
        '<meta name="citation_author" content="Cruz, Ana">')


def reader(result):
    calls = []

    def read(url, **kwargs):
        calls.append((url, kwargs))
        return result
    read.calls = calls
    return read


class Lookup(unittest.TestCase):
    def test_needs_a_url_or_doi(self):
        self.assertEqual(cite.lookup(None, None), {'error': 'invalid_request'})
        self.assertEqual(cite.lookup('  ', 'no doi'), {'error': 'invalid_request'})

    def test_page_details_with_crossref_preferred(self):
        read = reader({'url': 'https://j.example/p', 'title': 'P', 'html': PAGE})
        seen = []
        out = cite.lookup(' https://j.example/p ', None, read_link_impl=read,
                          crossref_impl=lambda doi: seen.append(doi) or {**cite.meta_from_crossref({}, doi)})
        self.assertEqual(read.calls, [('https://j.example/p', {'with_html': True, 'max_chars': 2000})])
        self.assertEqual(seen, ['10.1234/p'])
        # Crossref had no title: the page's title is kept, the DOI address and source are Crossref's.
        self.assertEqual(out['citation']['title'], 'Paper')
        self.assertEqual(out['citation']['url'], 'https://doi.org/10.1234/p')
        self.assertEqual(out['citation']['from'], 'crossref')

    def test_page_only_when_crossref_is_unavailable(self):
        read = reader({'url': 'https://j.example/p', 'title': 'P', 'html': PAGE})
        out = cite.lookup('https://j.example/p', None, read_link_impl=read, crossref_impl=lambda _doi: None)
        self.assertEqual(out['citation']['from'], 'page')
        self.assertEqual(out['citation']['authors'], [{'given': 'Ana', 'family': 'Cruz'}])

    def test_a_doi_skips_the_page(self):
        read = reader({})
        out = cite.lookup('https://j.example/p', 'doi:10.5555/ABC', read_link_impl=read,
                          crossref_impl=lambda doi: cite.meta_from_crossref({'title': ['T']}, doi))
        self.assertEqual(read.calls, [])
        self.assertEqual(out['citation']['doi'], '10.5555/abc')

    def test_unreadable_pages_and_missing_titles(self):
        out = cite.lookup('http://127.0.0.1/', None, read_link_impl=reader({'url': 'x', 'error': 'not a public web address'}))
        self.assertEqual(out, {'error': 'source_unavailable', 'detail': 'not a public web address'})
        out = cite.lookup('https://e.example/', None, read_link_impl=reader({'url': 'https://e.example/', 'title': '', 'text': ''}),
                          crossref_impl=lambda _doi: None)
        self.assertEqual(out, {'error': 'no_citation'})

    def test_the_real_reader_refuses_private_addresses(self):
        self.assertEqual(cite.lookup('http://169.254.169.254/latest/meta-data', None)['error'], 'source_unavailable')


class Crossref(unittest.TestCase):
    class Res(io.BytesIO):
        status = 200

    def opener(self, body, status=200, error=None):
        seen = {}

        def open_impl(request, timeout):
            seen.update(url=request.full_url, ua=request.get_header('User-agent'), timeout=timeout)
            if error:
                raise error
            res = self.Res(body if isinstance(body, bytes) else json.dumps(body).encode())
            res.status = status
            return res
        open_impl.seen = seen
        return open_impl

    def test_reads_one_record(self):
        open_impl = self.opener({'message': {'title': ['T'], 'type': 'book'}})
        out = cite.crossref('10.1/a b', open_impl=open_impl)
        self.assertEqual(open_impl.seen['url'], 'https://api.crossref.org/works/10.1%2Fa%20b')
        self.assertIn('NasrinAI/1.0', open_impl.seen['ua'])
        self.assertEqual((out['title'], out['type']), ('T', 'book'))

    def test_failures_are_none(self):
        self.assertIsNone(cite.crossref('10.1/a', open_impl=self.opener({}, error=urllib.error.URLError('down'))))
        self.assertIsNone(cite.crossref('10.1/a', open_impl=self.opener(b'{nope')))
        self.assertIsNone(cite.crossref('10.1/a', open_impl=self.opener({'message': None})))
        self.assertIsNone(cite.crossref('10.1/a', open_impl=self.opener(b'x' * (cite.CROSSREF_MAX_BYTES + 1))))


class Endpoint(unittest.TestCase):
    SECRET = 's' * 40

    @classmethod
    def setUpClass(cls):
        path = os.path.join(os.path.dirname(__file__), '..', 'api', 'py', 'cite.py')
        spec = importlib.util.spec_from_file_location('py_cite_endpoint', path)
        cls.mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.mod)

    def call(self, body, auth=None, env=None, method='POST'):
        env = {'PY_AI_SECRET': self.SECRET} if env is None else env
        headers = {'authorization': auth if auth is not None else f'Bearer {self.SECRET}'}
        raw = body if isinstance(body, bytes) else json.dumps(body).encode()
        return self.mod.handle(method, headers, raw, env, lookup_impl=lambda url, doi: {'seen': [url, doi]})

    def test_fails_closed_and_needs_the_secret(self):
        self.assertEqual(self.call({'doi': '10.1/a'}, env={})[0], 503)
        self.assertEqual(self.call({'doi': '10.1/a'}, auth='Bearer nope')[0], 401)

    def test_validates_input(self):
        self.assertEqual(self.call({'doi': '10.1/a'}, method='GET')[0], 405)
        self.assertEqual(self.call(b'x' * 9000)[0], 413)
        self.assertEqual(self.call(b'[1]')[0], 400)
        self.assertEqual(self.call({'url': 5})[0], 400)
        self.assertEqual(self.call({'doi': 'x' * 2001})[0], 400)

    def test_passes_url_and_doi(self):
        self.assertEqual(self.call({'url': 'https://a.example/', 'doi': None}), (200, {'seen': ['https://a.example/', None]}))


class Handler(unittest.TestCase):
    def test_an_unexpected_error_is_a_plain_500_without_a_trace(self):
        import threading
        import urllib.request
        from http.server import HTTPServer
        from http.server import BaseHTTPRequestHandler
        from nasrinai_ai.endpoint import serve

        def boom(*_args):
            raise RuntimeError('secret detail')

        class Boom(BaseHTTPRequestHandler):
            def do_POST(self):  # noqa: N802
                serve(self, boom)

            def log_message(self, *_args):
                pass
        server = HTTPServer(('127.0.0.1', 0), Boom)
        threading.Thread(target=server.handle_request, daemon=True).start()
        request = urllib.request.Request(f'http://127.0.0.1:{server.server_port}/', data=b'{}', method='POST')
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with self.assertRaises(urllib.error.HTTPError) as caught:
            opener.open(request, timeout=5)
        server.server_close()
        self.assertEqual(caught.exception.code, 500)
        body = caught.exception.read().decode()
        self.assertEqual(json.loads(body), {'error': 'internal'})
        self.assertEqual(caught.exception.headers['Cache-Control'], 'no-store')


class VercelEntrypoint(unittest.TestCase):
    def test_every_function_defines_a_top_level_handler_class(self):
        # Vercel skips a Python file whose `handler` is not a literal top-level class (production 404, 2026-12-04).
        import ast
        folder = os.path.join(os.path.dirname(__file__), '..', 'api', 'py')
        files = sorted(f for f in os.listdir(folder) if f.endswith('.py'))
        self.assertIn('embeddings.py', files)
        self.assertTrue({'cite.py', 'read_link.py'}.issubset(files))
        for name in files:
            with self.subTest(file=name), open(os.path.join(folder, name), encoding='utf-8') as fh:
                tree = ast.parse(fh.read())
                classes = [n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == 'handler']
                self.assertEqual(len(classes), 1)
                self.assertEqual([ast.unparse(b) for b in classes[0].bases], ['BaseHTTPRequestHandler'])


if __name__ == '__main__':
    unittest.main()
