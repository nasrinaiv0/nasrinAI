"""Citation details for one source: a port of src/web/cite.js (docs/citations.md, ADR-005 phase 2).

Facts only, never written by an AI model:
1. A web address is opened with the SSRF-safe link reader and its own publication tags are read
   (Highwire/Google Scholar `citation_*`, Dublin Core, PRISM, Open Graph / article tags, JSON-LD).
2. When the page (or the person) gives a DOI, Crossref's public record for it is used instead.
3. Anything not found is left out, never guessed. `from` says where the details came from.

The JavaScript module stays the reference: `test/fixtures/cite-parity.json` is generated from it
(`node scripts/py-parity/cite.mjs`) and both test suites check it. The helpers below reproduce the
JavaScript string, truthiness and property rules the original relies on, so both give the same answer.
"""
from __future__ import annotations

import json
import math
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Callable

from nasrinai_ai.web.read_link import read_link

CROSSREF = 'https://api.crossref.org/works/'
CROSSREF_TIMEOUT_S = 8.0
CROSSREF_MAX_BYTES = 2_000_000  # the JavaScript version has no cap; a record is a few KB
CONTACT = 'https://nasrinai.com'

# JavaScript's \s (and String.prototype.trim) whitespace set; Python's differs at the edges.
_JS_WS = '\t\n\v\f\r    -     　﻿'
_WS_RUN = re.compile('[' + _JS_WS + ']+')
_TRIM = re.compile('^[' + _JS_WS + ']+|[' + _JS_WS + ']+$')
_TAGS = re.compile(r'<[^>]*>')
_DOI = re.compile(r'\b(10\.\d{4,9}/[^"<>' + _JS_WS + ']+)', re.I | re.A)
_DOI_TAIL = re.compile(r'[.,;)\]]+$')
_LONE_PERCENT = re.compile(r'%(?![0-9a-f]{2})', re.I)
_ISO_DAY = re.compile(r'^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2}))?)?', re.A)
_GROUP = re.compile(r'\b(university|institute|organization|organisation|association|council|department|ministry'
                    r'|team|staff|inc\.?|ltd\.?|corp\.?)\b', re.I | re.A)
_META = re.compile(r'<meta\b[^>]*>', re.I)
_META_KEY = re.compile(r'\b(?:name|property|itemprop)\s*=\s*["\']([^"\']+)["\']', re.I)
_META_DQ = re.compile(r'\bcontent\s*=\s*"([^"]*)"', re.I)
_META_SQ = re.compile(r"\bcontent\s*=\s*'([^']*)'", re.I)
_LD = re.compile(r'<script\b[^>]*type\s*=\s*["\']application/ld\+json["\'][^>]*>([\s\S]*?)</script>', re.I)
_LD_TYPES = re.compile(r'ScholarlyArticle|Article|Book|Report|Thesis|Chapter|NewsArticle|BlogPosting|WebPage', re.I)
_TITLE = re.compile(r'<title[^>]*>([\s\S]*?)</title>', re.I)
_HTTP = re.compile(r'^https?://')
_BOOK = re.compile(r'Book', re.I)
_HEX = re.compile(r'&#x([0-9a-f]+);', re.I)
_DEC = re.compile(r'&#(\d+);')
_APOS = re.compile(r'&#39;|&apos;')
_ENCODE_SAFE = "-_.!~*'()"  # what encodeURIComponent leaves alone

TYPES = {'journal-article': 'article-journal', 'proceedings-article': 'paper-conference', 'book-chapter': 'chapter',
         'book': 'book', 'monograph': 'book', 'edited-book': 'book', 'dissertation': 'thesis', 'report': 'report',
         'posted-content': 'article', 'dataset': 'dataset'}

# Date shapes the JavaScript Date parser accepts that do not start with a year (the ISO forms are handled first).
_DATE_FORMATS = ('%B %d, %Y', '%b %d, %Y', '%B %d %Y', '%b %d %Y', '%d %B %Y', '%d %b %Y', '%B %Y', '%b %Y', '%m/%d/%Y')


# ---------- JavaScript value rules ----------

def _js_number(value: float) -> str:
    if math.isnan(value):
        return 'NaN'
    if math.isinf(value):
        return 'Infinity' if value > 0 else '-Infinity'
    if value == int(value) and abs(value) < 1e21:
        return str(int(value))
    text = repr(value)
    if 'e' in text:  # 1e-07 -> 1e-7, 1e+21 stays
        mantissa, exponent = text.split('e')
        sign = '-' if exponent.startswith('-') else '+'
        text = f'{mantissa}e{sign}{exponent.lstrip("+-").lstrip("0") or "0"}'
    return text


def js_string(value: Any) -> str:
    """String(value) for JSON-shaped values."""
    if value is None:
        return 'null'
    if isinstance(value, bool):
        return 'true' if value else 'false'
    if isinstance(value, (int, float)):
        return _js_number(float(value)) if isinstance(value, float) else str(value)
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        return ','.join('' if item is None else js_string(item) for item in value)
    return '[object Object]'


def truthy(value: Any) -> bool:
    """JavaScript truthiness: empty lists and objects are true, 0 / '' / null / NaN are false."""
    if value is None or value is False:
        return False
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return value != 0 and not (isinstance(value, float) and math.isnan(value))
    if isinstance(value, str):
        return value != ''
    return True


def _or(*values: Any) -> Any:
    """a || b || c."""
    for value in values[:-1]:
        if truthy(value):
            return value
    return values[-1]


def prop(value: Any, key: str) -> Any:
    """value?.[key] for JSON-shaped values (missing -> None)."""
    if isinstance(value, dict):
        return value.get(key)
    if isinstance(value, (list, str)) and key.isdigit():
        index = int(key)
        return value[index] if index < len(value) else None
    if isinstance(value, (list, str)) and key == 'length':
        return len(value)
    return None


def concat(value: Any) -> list:
    """[].concat(value)."""
    return list(value) if isinstance(value, list) else [value]


def js_trim(text: str) -> str:
    return _TRIM.sub('', text)


def clean(value: Any, max_len: int = 300) -> str:
    text = '' if value is None else js_string(value)
    return js_trim(_WS_RUN.sub(' ', _TAGS.sub(' ', text)))[:max_len]


def _from_code_point(code: int) -> str:
    return chr(code % 0x110000)


def decode(value: Any) -> str:
    text = js_string(value)
    text = _HEX.sub(lambda m: _from_code_point(int(m.group(1), 16)), text)
    text = _DEC.sub(lambda m: _from_code_point(int(m.group(1))), text)
    return (_APOS.sub("'", text.replace('&quot;', '"')).replace('&lt;', '<').replace('&gt;', '>')
            .replace('&nbsp;', ' ').replace('&amp;', '&'))


def _decode_uri_component(text: str) -> str:
    """decodeURIComponent: %XX runs must be valid UTF-8, otherwise it fails (URIError in JavaScript)."""
    out, i = [], 0
    while i < len(text):
        if text[i] != '%':
            out.append(text[i])
            i += 1
            continue
        raw = bytearray()
        while i < len(text) and text[i] == '%':
            pair = text[i + 1:i + 3]
            if len(pair) < 2 or not all(c in '0123456789abcdefABCDEF' for c in pair):
                raise ValueError('malformed URI sequence')
            raw.append(int(pair, 16))
            i += 3
        out.append(raw.decode('utf-8'))  # strict: invalid UTF-8 raises like URIError
    return ''.join(out)


# ---------- parsing ----------

def doi_of(text: Any) -> str | None:
    source = js_string(text) if truthy(text) else ''
    m = _DOI.search(_decode_uri_component(_LONE_PERCENT.sub('%25', source)))
    return _DOI_TAIL.sub('', m.group(1)).lower() if m else None


def person_of(raw: Any) -> dict | None:
    """"Cruz, Ana" / "Ana Cruz" / "Ana B. Cruz" -> {given, family}; a group name stays whole."""
    s = clean(raw, 160)
    if not s:
        return None
    if ',' in s:
        family, given = (js_trim(part) for part in s.split(',')[:2])
        return {'given': given, 'family': family} if given else {'literal': family}
    parts = s.split(' ')
    if len(parts) == 1 or _GROUP.search(s):
        return {'literal': s}
    return {'given': ' '.join(parts[:-1]), 'family': parts[-1]}


def _loose_date(text: str) -> datetime | None:
    try:
        parsed = parsedate_to_datetime(text)
        return parsed.astimezone(timezone.utc) if parsed.tzinfo else parsed
    except (TypeError, ValueError, IndexError):
        pass
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    return None


def date_of(raw: Any) -> dict | None:
    text = clean(raw, 40)
    m = _ISO_DAY.match(text)
    if not m:
        parsed = _loose_date(text) if text else None
        return {'year': parsed.year, 'month': parsed.month, 'day': parsed.day} if parsed else None
    year = int(m.group(1))
    if year < 1400 or year > 2200:
        return None
    out = {'year': year}
    if m.group(2):
        out['month'] = int(m.group(2))
        if m.group(3):
            out['day'] = int(m.group(3))
    return out


def _types_text(value: Any) -> str:
    return ' '.join('' if item is None else js_string(item) for item in concat(value))


def _json_ld(head: str) -> dict | None:
    """The first scholarly or article-like JSON-LD item."""
    for m in _LD.finditer(head):
        try:
            data = json.loads(m.group(1), parse_constant=_reject_constant)
        except ValueError:
            continue
        if data is None:  # data['@graph'] throws in JavaScript
            continue
        items = []
        for item in concat(_or(prop(data, '@graph'), data)):
            items.extend(item if isinstance(item, list) else [item])
        found = next((x for x in items if truthy(x) and _LD_TYPES.search(_types_text(_or(prop(x, '@type'), '')))), None)
        if isinstance(found, dict):
            return found
    return None


def _reject_constant(name: str):
    raise ValueError(f'{name} is not JSON')


def _ld_name(x: Any) -> Any:
    if isinstance(x, str):
        return x
    if not truthy(x):
        return ''
    name = prop(x, 'name')
    if truthy(name):
        return name
    return ' '.join(js_string(v) for v in (prop(x, 'givenName'), prop(x, 'familyName')) if truthy(v))


def meta_from_html(html: Any, url: str) -> dict:
    """The page's own tags -> citation details."""
    head = (js_string(html) if truthy(html) else '')[:400_000]
    metas = []
    for m in _META.finditer(head):
        tag = m.group(0)
        key = _META_KEY.search(tag)
        value = _META_DQ.search(tag) or _META_SQ.search(tag)
        if key and value:
            metas.append((key.group(1).lower(), decode(value.group(1))))

    def all_of(*keys: str) -> list[str]:
        return [v for v in (clean(value) for k, value in metas if k in keys) if v]

    def one(*keys: str) -> str:
        for k in keys:
            values = all_of(k)
            if values:
                return values[0]
        return ''

    ld = _json_ld(head)
    ld_authors = [a for a in (clean(_ld_name(x), 160) for x in concat(_or(prop(ld, 'author'), []))) if a] if ld else []
    publisher_name = prop(prop(ld, 'publisher'), 'name')
    part_of = prop(ld, 'isPartOf')

    scholarly = len(all_of('citation_title')) > 0
    author_names = (all_of('citation_author') or all_of('dc.creator', 'dcterms.creator') or ld_authors
                    or [a for a in all_of('author', 'article:author') if not _HTTP.match(a)])
    title_tag = _TITLE.search(head)
    title = (one('citation_title', 'dc.title', 'dcterms.title', 'og:title')
             or clean(_or(prop(ld, 'headline'), prop(ld, 'name')))
             or clean(decode(title_tag.group(1) if title_tag else '')))
    container = (one('citation_journal_title', 'citation_conference_title', 'citation_book_title',
                     'prism.publicationname', 'dc.source')
                 or clean(_or(prop(part_of, 'name'), prop(prop(part_of, 'isPartOf'), 'name'))) or '')
    published = date_of(_or(one('citation_publication_date', 'citation_date', 'citation_online_date', 'dc.date',
                                'dcterms.issued', 'prism.publicationdate', 'article:published_time'),
                            prop(ld, 'datePublished'), ''))
    doi = doi_of(one('citation_doi', 'dc.identifier', 'prism.doi', 'bepress_citation_doi')) or doi_of(url)
    first_page = one('citation_firstpage', 'prism.startingpage')
    last_page = one('citation_lastpage', 'prism.endingpage')
    if scholarly or doi:
        kind = ('chapter' if one('citation_book_title') else 'paper-conference' if one('citation_conference_title')
                else 'thesis' if one('citation_dissertation_institution') else 'article-journal')
    else:
        kind = 'book' if ld and _BOOK.search(_types_text(prop(ld, '@type'))) else 'webpage'
    return {
        'type': kind,
        'title': title,
        'authors': [p for p in (person_of(a) for a in author_names[:50]) if p],
        'container': container or ('' if scholarly else one('og:site_name') or clean(publisher_name)),
        'publisher': one('citation_publisher', 'dc.publisher', 'dcterms.publisher') or clean(publisher_name) or '',
        'published': published,
        'volume': one('citation_volume', 'prism.volume') or clean(_or(prop(ld, 'volumeNumber'), prop(part_of, 'volumeNumber'))),
        'issue': one('citation_issue', 'prism.number') or clean(_or(prop(ld, 'issueNumber'), prop(part_of, 'issueNumber'))),
        'pages': ((first_page + '–' + last_page if last_page and last_page != first_page else first_page)
                  if first_page else clean(prop(ld, 'pagination'))),
        'issn': one('citation_issn', 'prism.issn'),
        'isbn': one('citation_isbn'),
        'doi': doi,
        'url': url,
    }


def _whole(value: Any) -> Any:
    """JSON 2020.0 is the number 2020 in JavaScript."""
    return int(value) if isinstance(value, float) and value.is_integer() else value


def meta_from_crossref(w: Any, doi: str) -> dict:
    """Crossref's record for one DOI -> citation details. Raises on a null author, as the JavaScript does."""
    issued = _or(prop(w, 'issued'), prop(w, 'published'), prop(w, 'published-print'), prop(w, 'published-online'), {})
    date = _or(prop(prop(issued, 'date-parts'), '0'), [])
    year, month, day = (prop(date, str(i)) for i in range(3))
    authors = []
    for a in concat(_or(prop(w, 'author'), []))[:50]:
        if a is None:
            raise TypeError('null author')
        if truthy(prop(a, 'family')):
            authors.append({'given': clean(prop(a, 'given'), 120), 'family': clean(prop(a, 'family'), 120)})
        elif truthy(prop(a, 'name')):
            authors.append({'literal': clean(prop(a, 'name'), 160)})
    published = None
    if truthy(year):
        published = {'year': _whole(year)}
        if truthy(month):
            published['month'] = _whole(month)
            if truthy(day):
                published['day'] = _whole(day)
    kind = prop(w, 'type')
    return {
        'type': TYPES.get(kind, 'article') if isinstance(kind, str) else 'article',
        'title': clean(_first(prop(w, 'title'))),
        'authors': authors,
        'container': clean(_first(prop(w, 'container-title'))),
        'publisher': clean(prop(w, 'publisher')),
        'published': published,
        'volume': clean(prop(w, 'volume'), 40),
        'issue': clean(prop(w, 'issue'), 40),
        'pages': clean(prop(w, 'page'), 40).replace('-', '–', 1),
        'issn': clean(_first(prop(w, 'ISSN')), 20),
        'isbn': clean(_first(prop(w, 'ISBN')), 20),
        'doi': doi,
        'url': 'https://doi.org/' + doi,
    }


def _first(value: Any) -> Any:
    """[].concat(value || [])[0]."""
    items = concat(_or(value, []))
    return items[0] if items else None


# ---------- network ----------

def crossref(doi: str, *, open_impl: Callable = urllib.request.urlopen, timeout: float = CROSSREF_TIMEOUT_S) -> dict | None:
    """Crossref's record for a DOI, or None (unavailable, not found, slow, malformed)."""
    request = urllib.request.Request(CROSSREF + urllib.parse.quote(doi, safe=_ENCODE_SAFE),
                                     headers={'User-Agent': f'NasrinAI/1.0 ({CONTACT})', 'Accept': 'application/json'})
    try:
        with open_impl(request, timeout=timeout) as res:
            if not 200 <= getattr(res, 'status', 200) < 300:
                return None
            raw = res.read(CROSSREF_MAX_BYTES + 1)
        if len(raw) > CROSSREF_MAX_BYTES:
            return None
        data = json.loads(raw, parse_constant=_reject_constant)
        message = prop(data, 'message')
        return meta_from_crossref(message, doi) if truthy(data) and truthy(message) else None
    except (urllib.error.URLError, OSError, ValueError, TypeError):
        return None


def lookup(url: Any = None, doi: Any = None, *, read_link_impl: Callable = read_link,
           crossref_impl: Callable = crossref) -> dict:
    """{citation} or {error, detail?}. The Node server applies the rate limit and adds `accessed`."""
    page_url = js_trim(url)[:2000] if isinstance(url, str) else ''
    try:
        asked = doi_of(doi) if isinstance(doi, str) else None
        found = asked or doi_of(page_url)
    except ValueError:
        return {'error': 'invalid_request'}
    if not page_url and not asked:
        return {'error': 'invalid_request'}
    from_page = None
    if page_url and not asked:
        page = read_link_impl(page_url, with_html=True, max_chars=2000)
        if page.get('error') and not found:
            return {'error': 'source_unavailable', 'detail': str(page['error'])[:200]}
        if not page.get('error'):
            from_page = (meta_from_html(page['html'], page['url']) if truthy(page.get('html')) else
                         {'type': 'webpage', 'title': clean(page.get('title')), 'authors': [], 'container': '',
                          'publisher': '', 'published': None, 'url': page['url']})
            found = from_page.get('doi') or found
    from_crossref = crossref_impl(found) if found else None
    if from_crossref:
        citation = {**from_crossref, **({'title': from_page['title']} if from_page and not from_crossref['title'] else {}),
                    'url': from_crossref['url'], 'from': 'crossref'}
    elif from_page:
        citation = {**from_page, 'from': 'page'}
    else:
        citation = None
    if not citation or not citation.get('title'):
        return {'error': 'no_citation'}
    return {'citation': citation}
