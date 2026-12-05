// Regenerates test/fixtures/cite-parity.json from the JavaScript citation parser (src/web/cite.js).
// The Python port (nasrinai_ai/web/cite.py) must give the same answers: test/test_py_cite.py.
// Run: node scripts/py-parity/cite.mjs
import { writeFileSync } from 'node:fs';
import { doiOf, personOf, metaFromHtml, metaFromCrossref } from '../../src/web/cite.js';

const dois = [
  'https://doi.org/10.1038/nphys1170', 'doi:10.1000/XYZ123.', 'see (10.1234/abc.def), page 3', 'https://x.example/10.5555%2Fenc%20x',
  '10.1234/abc;', 'no doi here', '', null, '100% sure 10.1234/a%zz', '10.12/too-short', 'https://dx.doi.org/10.1145/3292500.3330701]',
  'https://example.org/archive/%FF', 'https://example.org/archive/%FF DOI:10.1038%2Farticle'
];
const people = ['Cruz, Ana', 'Ana Cruz', 'Ana B. Cruz', 'University of the Philippines', 'Madonna', '<b>Ana</b>  Cruz',
  ',x', 'a, b, c', '', null, 'World Health Organization', 'NASA Team', 'Juan dela Cruz Jr.', 'Acme Inc.'];

const meta = (attrs) => `<meta ${attrs}>`;
const page = (head, body = '') => `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
const ld = (obj) => `<script type="application/ld+json">${typeof obj === 'string' ? obj : JSON.stringify(obj)}</script>`;
const pages = [
  [page([
    meta('name="citation_title" content="Deep learning for &amp; with cats"'),
    meta('name="citation_author" content="Cruz, Ana"'), meta('name="citation_author" content="Ben Ramos"'),
    meta('name="citation_journal_title" content="Journal of Felines"'), meta('name="citation_publication_date" content="2021/03/04"'),
    meta('name="citation_volume" content="12"'), meta('name="citation_issue" content="3"'),
    meta('name="citation_firstpage" content="101"'), meta('name="citation_lastpage" content="120"'),
    meta('name="citation_doi" content="10.1234/Cats.2021"'), meta('name="citation_issn" content="1234-5678"'),
    meta('name="citation_publisher" content="Feline Press"')].join('')), 'https://journal.example/cats'],
  [page([meta('name="DC.title" content="Dublin Core report"'), meta('name="DC.creator" content="Ministry of Health"'),
    meta('name="DC.date" content="2019-11"'), meta('name="DC.publisher" content="Gov"')].join('')), 'https://gov.example/r'],
  [page([meta('property="og:title" content="An &#x27;OG&#39; story &#8212; part 1"'), meta('property="og:site_name" content="The Daily"'),
    meta('name="author" content="https://facebook.com/someone"'), meta('name="author" content="Lia Santos"'),
    meta('property="article:published_time" content="2024-02-29T10:00:00Z"')].join('')), 'https://news.example/a'],
  [page(ld({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebSite', name: 'Site' }, { '@type': ['NewsArticle'], headline: 'Graph headline', author: [{ '@type': 'Person', givenName: 'Mara', familyName: 'Lopez' }, 'Plain Name', { name: 'Org Team' }], datePublished: 'March 2024', publisher: { name: 'Graph Media' }, isPartOf: { name: 'Series A', volumeNumber: 5 } }] })), 'https://ld.example/x'],
  [page(ld({ '@type': 'Book', name: 'A Book', author: { name: 'Solo Writer' }, datePublished: '1999', publisher: { name: 'Pub House' }, pagination: '1-300' })), 'https://book.example/b'],
  [page('<title>  Only &lt;a&gt; title  </title>'), 'https://plain.example/'],
  [page([meta('name="citation_title" content="A paper"'), meta('name="citation_conference_title" content="Conf 2020"'), meta('name="citation_date" content="2020"'), meta('name="citation_firstpage" content="7"'), meta('name="citation_lastpage" content="7"')].join('')), 'https://conf.example/p'],
  [page([meta('name="citation_title" content="A thesis"'), meta('name="citation_dissertation_institution" content="UP"'), meta("name='citation_author' content='Reyes, Jo'")].join('')), 'https://repo.example/t'],
  [page([meta('name="citation_title" content="Chapter one"'), meta('name="citation_book_title" content="Big Book"'), meta('name="citation_isbn" content="978-0-00-000000-0"')].join('')), 'https://books.example/ch'],
  [page(ld('{not json') + ld('{"@type":"Article","headline":"Second block wins","datePublished":"Tue, 05 Mar 2024 10:00:00 GMT"}')), 'https://two.example/'],
  [page(ld('{"@type":"Article","headline":"bad","x":NaN}') + '<title>Fallback</title>'), 'https://nan.example/'],
  [page(ld({ '@type': 'ScholarlyArticle', name: 'Scholarly LD', isPartOf: 'just a string', datePublished: '2020-13-45', issueNumber: 2 })), 'https://doi.org/10.9999/ld.1'],
  [page(ld(null) + ld([{ '@type': 'Report', name: 'Array report', author: [] }])), 'https://arr.example/'],
  [page(meta('name="description" content="no title"')), 'https://none.example/'],
  [page([meta('name="citation_title" content="Dates"'), meta('name="citation_publication_date" content="1200-01-01"')].join('')), 'https://old.example/'],
  [page([meta('name="citation_title" content="Long  spaced title  "'), meta('name="citation_online_date" content="January 5, 2023"')].join('')), 'https://space.example/']
];
const crossref = [
  [{ type: 'journal-article', title: ['A Crossref title'], author: [{ given: 'Ana', family: 'Cruz' }, { name: 'The Consortium' }, { given: 'x' }], 'container-title': ['Nature'], publisher: 'Springer', issued: { 'date-parts': [[2020, 5, 17]] }, volume: '10', issue: '2', page: '100-110', ISSN: ['1111-2222', '3333-4444'] }, '10.1038/x'],
  [{ type: 'book', title: [], published: { 'date-parts': [[2018]] }, ISBN: '978-1', page: '1-2-3' }, '10.1000/book'],
  [{ type: 'unknown-type', 'published-online': { 'date-parts': [[2021, 0, 3]] }, volume: 7 }, '10.1000/u'],
  [{ issued: { 'date-parts': [[null]] }, title: 'Single string title', author: 'Someone' }, '10.1000/s'],
  [{}, '10.1000/empty']
];

const fixture = {
  note: 'Generated by scripts/py-parity/cite.mjs from src/web/cite.js. Do not edit by hand.',
  dois: dois.map((d) => [d, doiOf(d)]),
  people: people.map((p) => [p, personOf(p)]),
  html: pages.map(([html, url]) => [html, url, metaFromHtml(html, url)]),
  crossref: crossref.map(([w, doi]) => [w, doi, metaFromCrossref(w, doi)])
};
writeFileSync(new URL('../../test/fixtures/cite-parity.json', import.meta.url), JSON.stringify(fixture, null, 1) + '\n');
console.log(`cite parity fixture: ${fixture.dois.length} DOIs, ${fixture.people.length} names, ${fixture.html.length} pages, ${fixture.crossref.length} Crossref records`);
