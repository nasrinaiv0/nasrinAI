import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = (f) => readFile(new URL('../public/' + f, import.meta.url), 'utf8');

// Owner (2026-10-12): a top bar with a menu button on phones and tablets that
// opens the content (Library, Projects, chats, New chat, Settings); the
// bottom tab bar becomes an option.
test('menu button opens a drawer with the space, recent chats, New chat and Settings', async () => {
  const html = await read('index.html');
  assert.match(html, /<header class="bar">\s*<button type="button" class="icon-btn menu-btn" id="menuBtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="drawer"/);
  const d = /<aside class="drawer" id="drawer"[^>]*>([\s\S]*?)<\/aside>/.exec(html)[1];
  for (const id of ['drawerSearch', 'drawerLibrary', 'drawerProjects', 'drawerChats', 'drawerSeeAll', 'drawerNewChat', 'drawerSettings']) assert.match(d, new RegExp('id="' + id + '"'));
  assert.doesNotMatch(d, /<button[^>]*(?:id="drawerResearch"|data-open="chats")/);
  assert.doesNotMatch(d, /<span>Your chats<\/span>|<span>Research<\/span>/);
  assert.match(d, /id="drawerSearch"/, 'chat search remains available');
  assert.match(d, /id="drawerSeeAll"/, 'recent chats remain accessible');
  const js = await read('app.js');
  assert.match(js, /openHistory\(b\.dataset\.open\)/, 'drawer links reuse the existing screens');
  assert.match(js, /\.slice\(0, 8\)/, 'up to 8 recent chats');
  const css = await read('app.css');
  const phone = /\.menu-btn \{ display: none; \}\n\.drawer, \.drawer-scrim \{ display: none; \}\n@media \(max-width: 69\.99rem\) \{([\s\S]*?)\n\}/.exec(css);
  assert.ok(phone, 'phones and tablets only');
  // Owner: the header shows only the menu and New chat (icon only) there.
  assert.match(phone[1], /#historyBtn, #settingsBtn \{ display: none; \}/);
  assert.match(phone[1], /#newChat \.new-chat-label \{ display: none; \}/);
  assert.match(phone[1], /\.menu-btn \{ display: inline-flex;/);
});

test('the bottom tab bar is an option, off by default', async () => {
  const html = await read('index.html');
  assert.match(html, /<nav class="tabbar" id="tabbar" aria-label="Main">/);
  assert.match(html, /<input type="checkbox" role="switch" class="switch" id="tabbarOn">/);
  const css = await read('app.css');
  const block = css.slice(css.indexOf('/* Optional bottom tab bar'), css.indexOf('/* Menu button and drawer'));
  // Every rule that shows the bar or moves the page needs the opt-in.
  for (const line of block.split('\n').filter((l) => /^\s{2}\S.*\{/.test(l))) assert.match(line, /:root\[data-tabbar="on"\]/, line.trim());
  const early = await read('theme.js');
  for (const [raw, expected] of [
    [null, {}],
    ['false', {}],
    ['"true"', {}],
    ['true', { 'data-tabbar': 'on' }],
  ]) {
    const attributes = {};
    runInNewContext(early, {
      localStorage: { getItem(key) { return key === 'nasrin.tabbar' ? raw : null; } },
      document: { documentElement: { setAttribute(name, value) { attributes[name] = value; } } },
    });
    assert.deepEqual(attributes, expected, 'stored tab-bar value: ' + raw);
  }
  const js = await read('app.js');
  assert.match(js, /tabbarBox\.checked = saved\.get\(KEYS\.tabbar\) === true;/);
});
