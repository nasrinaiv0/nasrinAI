"""Python link reader: same answers as the JavaScript reader (shared fixture) and the SSRF rules."""
import json
import os
import socket
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from nasrinai_ai.web import read_link as rl  # noqa: E402
from nasrinai_ai.web.page_preview import preview_image_urls  # noqa: E402

FIXTURE = os.path.join(os.path.dirname(__file__), 'fixtures', 'read-link-parity.json')
with open(FIXTURE, encoding='utf-8') as fh:
    PARITY = json.load(fh)


def fake(responses):
    """A get_impl that serves (status, headers, body) per URL and records calls."""
    calls = []

    def get_impl(u, *_args):
        calls.append(u.href)
        status, headers, body = responses[u.href]
        data = [body.encode() if isinstance(body, str) else body]

        def read(n):
            return data.pop(0) if data else b''
        return rl.Response(status, {k.lower(): v for k, v in headers.items()}, read, lambda: None)
    get_impl.calls = calls
    return get_impl


HTML = {'content-type': 'text/html; charset=utf-8'}


class Parity(unittest.TestCase):
    def test_preview_images_match_javascript(self):
        path = os.path.join(os.path.dirname(FIXTURE), 'page-preview-parity.json')
        with open(path, encoding='utf-8') as fh:
            for case in json.load(fh):
                with self.subTest(page=case['pageUrl']):
                    self.assertEqual(preview_image_urls(case['html'], case['pageUrl']), case['imageUrls'])

    def test_addresses_match_javascript(self):
        for ip, expected in PARITY['addresses']:
            with self.subTest(ip=ip):
                self.assertIs(rl.is_public_address(ip), expected)

    def test_url_checks_match_javascript(self):
        for raw, expected in PARITY['urls']:
            with self.subTest(url=raw):
                got = rl.check_url(raw)
                self.assertEqual(got.href if got else None, expected)

    def test_html_to_text_matches_javascript(self):
        for html, expected in PARITY['html']:
            with self.subTest(html=html[:40]):
                self.assertEqual(rl.html_to_text(html), expected)

    def test_links_match_javascript(self):
        for text, expected in PARITY['links']:
            self.assertEqual(rl.links_in(text), expected)


class Safety(unittest.TestCase):
    def test_rejects_non_public_and_odd_urls(self):
        for raw in ['http://example.com\\@127.0.0.1/', 'http://exa mple.com/', 'http://0x7f000001/', 'http://[fe80::1%25eth0]/', 'http://[::ffff:10.0.0.1]/', 'gopher://example.com/']:
            with self.subTest(url=raw):
                self.assertIsNone(rl.check_url(raw))

    def test_dns_answers_are_filtered_at_connect_time(self):
        private = [(socket.AF_INET, socket.SOCK_STREAM, 6, '', ('10.0.0.5', 443))]
        mixed = private + [(socket.AF_INET, socket.SOCK_STREAM, 6, '', ('93.184.216.34', 443))]
        with mock.patch.object(rl.socket, 'getaddrinfo', return_value=private):
            with self.assertRaises(rl.Blocked):
                rl.safe_lookup('rebind.example', 443)
            self.assertEqual(rl.read_link('https://rebind.example/')['error'], 'not a public web address')
        with mock.patch.object(rl.socket, 'getaddrinfo', return_value=mixed):
            self.assertEqual([i[4][0] for i in rl.safe_lookup('mixed.example', 443)], ['93.184.216.34'])

    def test_connection_goes_to_the_checked_address_with_the_real_host_name(self):
        seen = {}

        class FakeSock:
            def close(self):
                pass

        def create_connection(addr, timeout):
            seen['addr'] = addr
            raise OSError('stop here')
        public = [(socket.AF_INET, socket.SOCK_STREAM, 6, '', ('93.184.216.34', 443))]
        with mock.patch.object(rl.socket, 'getaddrinfo', return_value=public), mock.patch.object(rl.socket, 'create_connection', create_connection):
            self.assertEqual(rl.read_link('https://example.com/')['error'], 'the page could not be opened')
        self.assertEqual(seen['addr'], ('93.184.216.34', 443))

    def test_redirects_are_checked_and_limited(self):
        get = fake({'https://a.example/': (302, {'Location': 'http://127.0.0.1/admin'}, '')})
        self.assertEqual(rl.read_link('https://a.example/', get_impl=get)['error'], 'redirects to a blocked address')
        loop = fake({f'https://a.example/{i}': (301, {'Location': f'/{i + 1}'}, '') for i in range(6)})
        self.assertEqual(rl.read_link('https://a.example/0', get_impl=loop)['error'], 'too many redirects')
        self.assertEqual(len(loop.calls), 4)
        off = fake({'https://a.example/x': (302, {'Location': 'https://b.example/'}, '')})
        self.assertEqual(rl.read_link('https://a.example/x', get_impl=off, allowed_origin='https://a.example')['error'], 'redirects outside the allowed origin')

    def test_status_type_size_and_empty_pages(self):
        self.assertEqual(rl.read_link('https://a.example/', get_impl=fake({'https://a.example/': (404, HTML, '')}))['error'], 'the site answered 404')
        self.assertEqual(rl.read_link('https://a.example/', get_impl=fake({'https://a.example/': (200, {'Content-Type': 'image/png'}, 'x')}))['error'], 'not a text page')
        big = fake({'https://a.example/': (200, HTML, b'a' * (rl.MAX_BYTES + 1))})
        self.assertEqual(rl.read_link('https://a.example/', get_impl=big)['error'], 'the page is too large')
        self.assertEqual(rl.read_link('https://a.example/', get_impl=fake({'https://a.example/': (200, HTML, '<script>x</script>')}))['error'], 'the page has no readable text')

    def test_reads_and_bounds_text(self):
        page = fake({'https://a.example/': (200, HTML, '<title>T</title><p>' + 'word ' * 50 + '</p>')})
        out = rl.read_link('https://a.example/', get_impl=page, max_chars=20)
        self.assertEqual(out['title'], 'T')
        self.assertTrue(out['text'].endswith('[… the page continues]'))
        self.assertNotIn('html', out)

    def test_timeouts_become_a_plain_message(self):
        def slow(u, *_):
            raise socket.timeout('timed out')
        self.assertEqual(rl.read_link('https://a.example/', get_impl=slow)['error'], 'the site did not answer in time')

    def test_crawl_stays_on_the_same_origin_and_skips_assets(self):
        root = '<a href="/a">a</a><a href="/a#x">dup</a><a href="https://other.example/">off</a><a href="/f.pdf">pdf</a><a href="/b?x=1&amp;y=2">b</a><a href="http://127.0.0.1/">bad</a><p>root</p>'
        get = fake({
            'https://a.example/': (200, HTML, root),
            'https://a.example/a': (200, HTML, '<p>A</p>'),
            'https://a.example/b?x=1&y=2': (200, HTML, '<p>B</p>'),
        })
        pages = rl.crawl_site('https://a.example/', get_impl=get, max_pages=5)
        self.assertEqual([p['url'] for p in pages], ['https://a.example/', 'https://a.example/a', 'https://a.example/b?x=1&y=2'])
        self.assertNotIn('html', pages[0])
        self.assertEqual(len(rl.crawl_site('https://a.example/', get_impl=get, max_pages=1)), 1)


if __name__ == '__main__':
    unittest.main()


class Endpoint(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import importlib.util
        path = os.path.join(os.path.dirname(__file__), '..', 'api', 'py', 'read_link.py')
        spec = importlib.util.spec_from_file_location('py_read_link_endpoint', path)
        cls.mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.mod)

    SECRET = 's' * 40

    def call(self, body, auth=None, env=None, method='POST'):
        env = {'PY_AI_SECRET': self.SECRET} if env is None else env
        headers = {'authorization': auth if auth is not None else f'Bearer {self.SECRET}'}
        return self.mod.handle(method, headers, json.dumps(body).encode() if not isinstance(body, bytes) else body, env)

    def test_fails_closed_without_a_strong_secret(self):
        self.assertEqual(self.call({'url': 'https://a.example/'}, env={})[0], 503)
        self.assertEqual(self.call({'url': 'https://a.example/'}, env={'PY_AI_SECRET': 'short'})[0], 503)

    def test_requires_the_secret(self):
        self.assertEqual(self.call({'url': 'https://a.example/'}, auth='Bearer wrong')[0], 401)
        self.assertEqual(self.call({'url': 'https://a.example/'}, auth='')[0], 401)

    def test_preview_returns_only_image_candidates_and_requires_authentication(self):
        url = 'https://a.example/source'
        preview = {'pageUrl': url, 'imageUrls': ['https://a.example/photo.png']}
        request = {'op': 'preview', 'url': url}
        reader = mock.Mock(return_value={'url': url, 'html': '<meta name="og:image" content="/photo.png">', 'text': 'Source page'})
        with mock.patch.object(self.mod, 'read_link', reader):
            self.assertEqual(self.call(request, auth='')[0], 401)
            reader.assert_not_called()
            self.assertEqual(self.call(request), (200, {'preview': preview}))
            reader.assert_called_once_with(url, with_html=True, max_chars=200)

    def test_validates_input(self):
        self.assertEqual(self.call({'url': 'https://a.example/'}, method='PUT')[0], 405)
        self.assertEqual(self.call(b'x' * 9000)[0], 413)
        self.assertEqual(self.call(b'{nope')[0], 400)
        self.assertEqual(self.call({'url': 5})[0], 400)

    def test_blocked_addresses_answer_with_an_error_not_a_fetch(self):
        status, payload = self.call({'url': 'http://169.254.169.254/latest/meta-data'})
        self.assertEqual(status, 200)
        self.assertEqual(payload['error'], 'not a public web address')
        status, payload = self.call({'op': 'crawl', 'url': 'http://localhost/'})
        self.assertEqual(payload['pages'][0]['error'], 'not a public web address')
