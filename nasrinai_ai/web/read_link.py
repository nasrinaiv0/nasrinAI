"""Reads a web page a person shared, for the model to use. Python port of src/web/read-link.js.

The server fetches it, so the rules matter (SSRF):
  - only http(s) on ports 80/443, no credentials in the URL
  - the address is checked at connect time: the name is resolved here, non-public
    answers are dropped, and the socket connects to that exact address, so a name
    cannot switch to a private address in between (DNS rebinding)
  - private, loopback, link-local, metadata and other internal ranges are refused
  - at most 3 redirects, each checked the same way
  - 8 seconds per network step (20 in total), 1.5 MB, text-like content only
Returns readable text, never the raw HTML (unless with_html is asked for).
Standard library only.
"""
from __future__ import annotations

import http.client
import ipaddress
import re
import socket
import ssl
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Callable
from urllib.parse import quote, urljoin, urlsplit, urlunsplit

MAX_BYTES = 1_500_000
TIMEOUT_S = 8.0
TOTAL_S = 20.0
USER_AGENT = 'NasrinAI-LinkReader/1.0 (+https://nasrinai.com)'
TYPES = re.compile(r'^(text/html|text/plain|application/xhtml\+xml|application/json|text/markdown)', re.I)
REDIRECTS = (301, 302, 303, 307, 308)

# JavaScript's \s and String.prototype.trim(), so text comes out the same as the JS reader.
_WS = '\t\n\v\f\r    -     　﻿'
_WS_RE = re.compile('[' + _WS + ']+')
_JS_HSPACE = re.compile(r'[ \t\r\f\v]+')


def _trim(value: str) -> str:
    return value.strip(' \t\n\v\f\r                 　﻿')


class Blocked(Exception):
    """The address is not a public internet address."""


# ---------- address checks ----------

def _is_ipv4(ip: str) -> bool:
    try:
        ipaddress.IPv4Address(ip)
        return True
    except ValueError:
        return False


def _public_ipv4(ip: str) -> bool:
    if not _is_ipv4(ip):
        return False
    a, b, c, _ = (int(x) for x in ip.split('.'))
    # Reject special-use, private, loopback, link-local, shared, documentation,
    # benchmarking, multicast, and reserved IPv4 ranges.
    if a in (0, 10, 127) or a >= 224:
        return False
    if a == 100 and 64 <= b <= 127:
        return False
    if a == 169 and b == 254:
        return False
    if a == 172 and 16 <= b <= 31:
        return False
    if a == 192 and b in (0, 168):
        return False
    if a == 192 and b == 88 and c == 99:  # deprecated 6to4 relay range
        return False
    if a == 192 and b == 31 and c == 196:  # AS112-v4
        return False
    if a == 192 and b == 52 and c == 193:  # AMT
        return False
    if a == 192 and b == 175 and c == 48:  # AS112-v4
        return False
    if a == 198 and b in (18, 19, 51):
        return False
    if a == 203 and b == 0 and c == 113:
        return False
    return True


def _ipv6_groups(ip: str):
    try:
        value = int(ipaddress.IPv6Address(str(ip).split('%')[0]))
    except ValueError:
        return None
    return [(value >> (16 * (7 - i))) & 0xFFFF for i in range(8)]


def _v4(hi: int, lo: int) -> str:
    return f'{hi >> 8}.{hi & 255}.{lo >> 8}.{lo & 255}'


def is_public_address(ip: str) -> bool:
    ip = str(ip)
    if _is_ipv4(ip):
        return _public_ipv4(ip)
    if ':' not in ip:
        return False
    g = _ipv6_groups(ip)
    if not g:
        return False

    def zeros(start, end):
        return all(n == 0 for n in g[start:end])

    if zeros(0, 7) and g[7] <= 1:  # unspecified and loopback
        return False
    if zeros(0, 5) and g[5] == 0xFFFF:  # IPv4-mapped
        return _public_ipv4(_v4(g[6], g[7]))
    if zeros(0, 6):  # IPv4-compatible
        return False
    if g[0] == 0x0064 and g[1] == 0xFF9B and zeros(2, 6):  # well-known NAT64
        return _public_ipv4(_v4(g[6], g[7]))
    if g[0] == 0x0064 and g[1] == 0xFF9B and g[2] == 1:  # local-use NAT64 (64:ff9b:1::/48)
        return False
    if g[0] == 0x2002:  # 6to4 embeds IPv4
        return _public_ipv4(_v4(g[1], g[2]))
    if g[0] == 0x2001 and g[1] <= 0x01FF:  # IETF special-purpose 2001::/23
        return False
    if g[0] == 0x2001 and g[1] == 0x0DB8:  # documentation range
        return False
    # Permit only global-unicast IPv6 (2000::/3), excluding special forms above.
    return (g[0] & 0xE000) == 0x2000


_LEGACY_V4 = re.compile(r'^(0x[0-9a-f]+|[0-9]+)(\.(0x[0-9a-f]+|[0-9]+)){0,3}$', re.I)


def _numeric_host(host: str):
    """The IPv4 address a numeric host spells in any legacy form (2130706433, 0x7f.1, 0177.0.0.1),
    as browsers and the system resolver read it; None if it is not numeric."""
    if not _LEGACY_V4.match(host):
        return None
    try:
        return socket.inet_ntoa(socket.inet_aton(host))
    except OSError:
        return None


def safe_lookup(hostname: str, port: int):
    """Public addresses for a name. Raises Blocked when it has none."""
    infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    ok = [info for info in infos if is_public_address(info[4][0])]
    if not ok:
        raise Blocked('blocked address')
    return ok


class URL:
    """The parts of a checked address that the reader uses (like WHATWG URL)."""

    def __init__(self, scheme: str, host: str, port: int | None, path: str, query: str, fragment: str = ''):
        # Like WHATWG URL: characters a request line cannot carry are percent-encoded.
        self.scheme, self.host, self.port, self.fragment = scheme, host, port, fragment
        self.path = quote(path or '/', safe="/%:@!$&'()*+,;=-._~")
        self.query = quote(query, safe="/%:@!$&'()*+,;=-._~?")

    @property
    def protocol(self):
        return self.scheme + ':'

    @property
    def hostname(self):
        return self.host

    @property
    def netloc(self):
        host = f'[{self.host}]' if ':' in self.host else self.host
        default = 443 if self.scheme == 'https' else 80
        return host if self.port in (None, default) else f'{host}:{self.port}'

    @property
    def origin(self):
        return f'{self.scheme}://{self.netloc}'

    @property
    def href(self):
        return urlunsplit((self.scheme, self.netloc, self.path, self.query, self.fragment))

    @property
    def request_target(self):
        return self.path + ('?' + self.query if self.query else '')

    def __repr__(self):
        return f'URL({self.href!r})'


_BAD_CHARS = re.compile(r'[\x00-\x20\x7f\\]')


def check_url(raw) -> URL | None:
    raw = str(raw if raw is not None else '')
    raw = _trim(raw)
    if not raw or _BAD_CHARS.search(raw):
        return None
    try:
        parts = urlsplit(raw)
        port = parts.port
    except ValueError:
        return None
    scheme = parts.scheme.lower()
    if scheme not in ('http', 'https'):
        return None
    if parts.username is not None or parts.password is not None or '@' in parts.netloc:
        return None
    if port is not None and port not in (80, 443):
        return None
    host = (parts.hostname or '').lower().rstrip('.')
    if not host:
        return None
    try:
        host = host.encode('idna').decode('ascii') if not host.isascii() else host
    except UnicodeError:
        return None
    numeric = _numeric_host(host)
    if numeric is not None:
        if not is_public_address(numeric):
            return None
        host = numeric
    elif ':' in host:
        if _ipv6_groups(host) is None or not is_public_address(host):
            return None
        host = str(ipaddress.IPv6Address(host.split('%')[0]))
    if re.match(r'^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$', host, re.I):
        return None
    default = 443 if scheme == 'https' else 80
    return URL(scheme, host, None if port in (None, default) else port, parts.path, parts.query)


def resolve(base: URL, location: str) -> URL | None:
    """A redirect target or link, resolved against a page and checked."""
    try:
        joined = urljoin(base.href, str(location))
    except ValueError:
        return None
    return check_url(joined.split('#', 1)[0])


# ---------- fetching ----------

class Response:
    def __init__(self, status: int, headers: dict, read: Callable[[int], bytes], close: Callable[[], None]):
        self.status_code, self.headers, self.read, self.close = status, headers, read, close


class _PinnedHTTP(http.client.HTTPConnection):
    def __init__(self, host, port, address, timeout):
        super().__init__(host, port, timeout=timeout)
        self._address = address

    def connect(self):
        self.sock = socket.create_connection(self._address[:2], self.timeout)


class _PinnedHTTPS(http.client.HTTPSConnection):
    def __init__(self, host, port, address, timeout):
        super().__init__(host, port, timeout=timeout, context=ssl.create_default_context())
        self._address = address

    def connect(self):
        sock = socket.create_connection(self._address[:2], self.timeout)
        self.sock = self._context.wrap_socket(sock, server_hostname=self.host)


def get(u: URL, accept: str = 'text/html,text/plain;q=0.9,*/*;q=0.1') -> Response:
    """One GET, connected to a checked public address of the host (no redirects followed)."""
    port = u.port or (443 if u.scheme == 'https' else 80)
    infos = safe_lookup(u.host, port)
    last = None
    for info in infos[:3]:
        cls = _PinnedHTTPS if u.scheme == 'https' else _PinnedHTTP
        conn = cls(u.host, port, info[4], TIMEOUT_S)
        try:
            conn.request('GET', u.request_target, headers={'User-Agent': USER_AGENT, 'Accept': accept, 'Accept-Encoding': 'identity'})
            res = conn.getresponse()
        except (OSError, http.client.HTTPException) as err:
            conn.close()
            last = err
            continue
        headers = {k.lower(): v for k, v in res.getheaders()}
        return Response(res.status, headers, res.read, conn.close)
    raise last or OSError('could not connect')


def _read_body(res: Response, limit: int, deadline: float):
    chunks, size = [], 0
    while True:
        if time.monotonic() > deadline:
            raise TimeoutError('timed out')
        chunk = res.read(65536)
        if not chunk:
            return b''.join(chunks), False
        size += len(chunk)
        if size > limit:
            return b'', True
        chunks.append(chunk)


# ---------- HTML to text ----------

def _from_code_point(code: int) -> str:
    return chr(code) if 0 <= code <= 0x10FFFF else ''


def _decode(value) -> str:
    s = str(value or '')
    s = re.sub(r'&nbsp;|&#160;', ' ', s, flags=re.I)
    s = re.sub(r'&amp;', '&', s, flags=re.I)
    s = re.sub(r'&lt;', '<', s, flags=re.I)
    s = re.sub(r'&gt;', '>', s, flags=re.I)
    s = re.sub(r'&quot;', '"', s, flags=re.I)
    s = re.sub(r"&#39;|&apos;", "'", s, flags=re.I)
    s = re.sub(r'&#x([0-9a-f]{1,6});', lambda m: _from_code_point(int(m.group(1), 16)), s, flags=re.I)
    s = re.sub(r'&#(\d{1,7});', lambda m: _from_code_point(int(m.group(1))), s)
    return s


def _attr(tag: str, name: str) -> str:
    quoted = re.search(r'(?:^|[' + _WS + r'])' + name + r'[' + _WS + r']*=[' + _WS + r"""]*(["'])([^"']*)\1""", tag, re.I)
    if quoted:
        return _trim(_decode(quoted.group(2)))
    bare = re.search(r'(?:^|[' + _WS + r'])' + name + r'[' + _WS + r']*=[' + _WS + r']*([^' + _WS + r'>]+)', tag, re.I)
    if not bare:
        return ''
    v = bare.group(1)
    return _trim(_decode(v[:-1] if v.endswith('/') else v))


def _squash(value: str) -> str:
    return _WS_RE.sub(' ', value)


def html_to_text(html: str) -> dict:
    """HTML to readable text: drops scripts, styles, navigation chrome and tags."""
    metas = re.findall(r'<meta\b[^>]*>', html, re.I)

    def meta(key: str) -> str:
        for tag in metas:
            label = (_attr(tag, 'name') or _attr(tag, 'property') or _attr(tag, 'itemprop')).lower()
            if label == key.lower():
                return _attr(tag, 'content')[:500]
        return ''

    def pick(*values) -> str:
        for v in values:
            v = _trim(str(v or ''))
            if v:
                return v
        return ''

    title_tag = re.search(r'<title\b[^>]*>([\s\S]*?)</title>', html, re.I)
    title = _trim(_squash(_decode(pick(meta('og:title'), meta('twitter:title'), title_tag.group(1) if title_tag else ''))))[:200]

    def canonical() -> str:
        for tag in re.findall(r'<link\b[^>]*>', html, re.I):
            if re.search(r"""rel\s*=\s*["'][^"']*\bcanonical\b[^"']*["']""", tag, re.I):
                href = _attr(tag, 'href')
                try:
                    parts = urlsplit(href)
                    if parts.scheme in ('http', 'https') and parts.hostname and parts.username is None and parts.password is None:
                        return urlunsplit((parts.scheme, parts.netloc, parts.path or '/', parts.query, parts.fragment))
                except ValueError:
                    pass
        return ''

    article = re.search(r'<article\b[^>]*>[\s\S]*?</article>', html, re.I)
    main = re.search(r'<main\b[^>]*>[\s\S]*?</main>', html, re.I)
    source = article.group(0) if article else main.group(0) if main else html
    body = re.sub(r'<(script|style|noscript|svg|nav|footer|header|form|iframe|template)[\s\S]*?</\1>', ' ', source, flags=re.I)
    body = re.sub(r'<!--[\s\S]*?-->', ' ', body)
    body = re.sub(r'<(aside|dialog|menu)[\s\S]*?</\1>', ' ', body, flags=re.I)
    body = re.sub(r'<(br|/p|/div|/h[1-6]|/tr|/section|/article|/main|/blockquote)\s*/?>', '\n', body, flags=re.I)
    body = re.sub(r'<li\b[^>]*>', '\n- ', body, flags=re.I)
    body = re.sub(r'<[^>]+>', ' ', body)
    text = _JS_HSPACE.sub(' ', _decode(body))
    text = re.sub(r' *\n *', '\n', text)
    text = _trim(re.sub(r'\n{3,}', '\n\n', text))
    return {
        'title': title, 'text': text,
        'description': _squash(pick(meta('description'), meta('og:description'), meta('twitter:description')))[:500],
        'siteName': _squash(pick(meta('og:site_name'), meta('application-name')))[:120],
        'author': _squash(pick(meta('author'), meta('article:author'), meta('parsely-author')))[:160],
        'publishedAt': _squash(pick(meta('article:published_time'), meta('datePublished'), meta('date'), meta('pubdate')))[:80],
        'canonical': canonical(),
    }


# ---------- public functions ----------

def _error(raw, message):
    return {'url': raw, 'error': message}


def read_link(raw, *, max_chars: int = 12_000, get_impl: Callable = get, with_html: bool = False, allowed_origin: str | None = None) -> dict:
    """{url, title, text, ...metadata} (plus html with with_html) or {url, error}."""
    u = check_url(raw)
    if not u:
        return _error(raw, 'not a public web address')
    deadline = time.monotonic() + TOTAL_S
    try:
        for _hop in range(4):
            res = get_impl(u)
            try:
                location = res.headers.get('location')
                if res.status_code in REDIRECTS and location:
                    nxt = resolve(u, location)
                    if not nxt:
                        return _error(raw, 'redirects to a blocked address')
                    if allowed_origin and nxt.origin != allowed_origin:
                        return _error(raw, 'redirects outside the allowed origin')
                    u = nxt
                    continue
                if res.status_code != 200:
                    return _error(raw, f'the site answered {res.status_code}')
                ctype = str(res.headers.get('content-type') or '')
                if not TYPES.match(ctype):
                    return _error(raw, 'not a text page')
                data, too_large = _read_body(res, MAX_BYTES, deadline)
            finally:
                res.close()
            if too_large:
                return _error(raw, 'the page is too large')
            body = data.decode('utf-8', errors='replace')
            is_html = bool(re.search('html', ctype, re.I))
            extracted = html_to_text(body) if is_html else {'title': '', 'text': body}
            text = extracted['text']
            if not _trim(text):
                return _error(raw, 'the page has no readable text')
            bounded = text[:max_chars] + '\n[… the page continues]' if len(text) > max_chars else text
            out = {'url': u.href, 'title': extracted['title'], 'text': bounded}
            if is_html:
                out.update({
                    'description': str(extracted.get('description') or '')[:500],
                    'siteName': str(extracted.get('siteName') or '')[:120],
                    'author': str(extracted.get('author') or '')[:160],
                    'publishedAt': str(extracted.get('publishedAt') or '')[:80],
                    'canonical': str(extracted.get('canonical') or '')[:1000],
                })
                if with_html:
                    out['html'] = body
            return out
        return _error(raw, 'too many redirects')
    except Blocked:
        return _error(raw, 'not a public web address')
    except (TimeoutError, socket.timeout):
        return _error(raw, 'the site did not answer in time')
    except Exception:  # noqa: BLE001  any network or parse failure becomes one plain message
        return _error(raw, 'the page could not be opened')


_SKIP_ASSET = re.compile(r'\.(?:avif|bmp|css|csv|docx?|gif|ico|jpe?g|js|jsonl?|mp[34]|pdf|png|pptx?|svg|webp|xlsx?|zip)(?:$|[?#])', re.I)


def crawl_site(raw, *, max_pages: int = 5, max_chars_per_page: int = 6_000, get_impl: Callable = get) -> list:
    """Bounded same-origin crawl (at most 5 pages). Every page passes read_link's checks."""
    try:
        limit = max(1, min(5, int(max_pages)))
    except (TypeError, ValueError):
        limit = 5
    root_result = read_link(raw, max_chars=max_chars_per_page, get_impl=get_impl, with_html=True)
    if root_result.get('error'):
        return [root_result]
    html = str(root_result.pop('html', '') or '')
    root = check_url(root_result['url'])
    if not html or limit == 1 or not root:
        return [root_result]
    seen, candidates = {root.href}, []
    for m in re.finditer(r"""<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", html, re.I):
        href = (m.group(1) if m.group(1) is not None else m.group(2) if m.group(2) is not None else m.group(3) or '')
        href = re.sub(r'&#38;', '&', re.sub(r'&amp;', '&', href, flags=re.I), flags=re.I).strip()
        if not href or href.startswith('#'):
            continue
        safe = resolve(root, href)
        if not safe or safe.origin != root.origin or _SKIP_ASSET.search(safe.path) or safe.href in seen:
            continue
        seen.add(safe.href)
        candidates.append(safe.href)
        if len(candidates) >= limit - 1:
            break
    if not candidates:
        return [root_result]
    with ThreadPoolExecutor(max_workers=len(candidates)) as pool:
        pages = list(pool.map(lambda url: read_link(url, max_chars=max_chars_per_page, get_impl=get_impl, allowed_origin=root.origin), candidates))
    return [root_result, *pages]


def links_in(text, max_links: int = 5) -> list:
    """The links in a message (at most max_links), in order, without duplicates."""
    found = re.findall(r"""https?://[^\s<>()"']+[^\s<>()"'.,;:!?]""", str(text or ''))
    return list(dict.fromkeys(found))[:max_links]
