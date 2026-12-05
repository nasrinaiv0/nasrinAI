import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('the welcome greets warmly by the local time of day, with no personal data', async () => {
  const [html, js] = await Promise.all([read('../public/index.html'), read('../public/app.js')]);
  assert.match(html, /<h1 class="greeting" id="greeting">Hello there\.<\/h1>/);
  assert.match(html, /<p class="lede" id="greetingLede">How can I help today\?<\/p>/);
  assert.doesNotMatch(html.slice(html.indexOf('id="welcome"'), html.indexOf('</section>', html.indexOf('id="welcome"'))), /Hi, I’m Nasrin/);
  const source = js.slice(js.indexOf('function greetingFor('), js.indexOf('function renderGreeting('));
  assert.doesNotMatch(source, /account|email|name|location|fetch|api\(/, 'the greeting reads only the hour');
  const greetingFor = new Function(`${source}; return greetingFor;`)();
  const titles = Array.from({ length: 24 }, (_, hour) => greetingFor(hour)[0]);
  assert.deepEqual([titles[4], titles[5], titles[11], titles[12], titles[17], titles[18], titles[21], titles[22], titles[0]],
    ['Hello, night owl.', 'Good morning.', 'Good morning.', 'Good afternoon.', 'Good afternoon.', 'Good evening.', 'Good evening.', 'Hello, night owl.', 'Hello, night owl.']);
  for (let hour = 0; hour < 24; hour += 1) {
    const [title, line] = greetingFor(hour);
    assert.ok(title.length <= 20 && line.length <= 26, 'short greeting');
  }
  // Refreshed on a new chat and when the tab comes back, so it never says "morning" at night.
  assert.match(js, /renderGreeting\(\);\n    welcome\.hidden = false;/);
  assert.match(js, /visibilitychange', \(\) => \{ if \(!document\.hidden && !welcome\.hidden\) renderGreeting\(\); \}/);
});

test('Retry is sized to its label and reply actions get 40px targets on touch screens', async () => {
  const css = await read('../public/app.css');
  assert.match(css, /\.msg\.problem > \.retry, \.msg\.problem \.retry \{ display: flex; flex-basis: auto; width: fit-content; \}/);
  const touch = css.slice(css.lastIndexOf('@media (pointer: coarse) {'));
  assert.match(touch, /\.reply-actions > \.act,\n  \.reply-actions > \.act\.reply-details-toggle \{\n    flex-basis: 2\.5rem !important;/);
  assert.match(touch, /height: 2\.5rem !important; min-height: 2\.5rem !important;/);
});
