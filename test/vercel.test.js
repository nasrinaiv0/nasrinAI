import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { PAGE_CSP } from '../src/http/headers.js';

// On Vercel, files in public/ are served by the CDN, not by our server, so
// their security headers come from vercel.json. These checks keep the two in
// step, and keep the page headers off the API (which sets its own).

const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const rule = config.headers[0];
const header = (name) => rule.headers.find((h) => h.key.toLowerCase() === name.toLowerCase())?.value;
const matches = (path) => new RegExp('^' + rule.source + '$').test(path);

test('uses the "Other" preset: public/ on the CDN and api/ functions, never server.js as the whole app', () => {
  // With the "Node" preset Vercel ran server.js for every request, so the /v1/* rewrites to
  // /api/index reached an app that does not know that path and the whole API answered 404
  // (production, 2026-12-04). null pins "Other" whatever the dashboard setting says.
  assert.ok(Object.hasOwn(config, 'framework'));
  assert.equal(config.framework, null);
  assert.ok(config.rewrites.some((r) => r.source === '/v1/:path*' && r.destination === '/api/index?__path=/v1/:path*'));
});

test('runs in Singapore', () => {
  assert.deepEqual(config.regions, ['sin1']);
});

test('retention, crawler, hourly knowledge-learning, render, owner-alert, and OpenRouter generation sync cron schedules are preserved', () => {
  assert.deepEqual(config.crons, [
    { path: '/v1/internal/retention', schedule: '0 * * * *' },
    { path: '/v1/internal/web-crawl', schedule: '*/5 * * * *' },
    { path: '/v1/internal/knowledge-learning', schedule: '0 * * * *' },
    { path: '/v1/internal/video-studio-render', schedule: '* * * * *' },
    { path: '/v1/internal/owner-alerts', schedule: '*/5 * * * *' },
    { path: '/v1/internal/openrouter-generation-sync', schedule: '*/15 * * * *' }
  ]);
});

test('the page CSP on Vercel is exactly the one the server sends', () => {
  assert.equal(header('Content-Security-Policy'), PAGE_CSP);
  assert.equal(header('X-Frame-Options'), 'DENY');
  assert.equal(header('X-Content-Type-Options'), 'nosniff');
  assert.equal(header('Referrer-Policy'), 'no-referrer');
  assert.match(header('Strict-Transport-Security'), /max-age=31536000/);
});

test('page headers apply to public files, not API, owner, or health routes', () => {
  for (const p of ['/', '/index.html', '/app.js', '/app.css', '/icon.svg', '/v1x', '/healthzz']) assert.ok(matches(p), p);
  for (const p of ['/v1', '/v1/', '/v1/chat', '/v1/conversations/abc/messages', '/healthz', '/owner', '/owner/', '/owner/api/overview']) assert.ok(!matches(p), p);
});

test('Studio root redirects only on the Studio hostname', () => {
  const studioRedirect = config.redirects.find((r) =>
    r.source === '/' &&
    r.destination === 'https://nasrinai.com/video-studio.html' &&
    r.has?.some((condition) => condition.type === 'host' && condition.value === 'studio.nasrinai.com')
  );
  assert.ok(studioRedirect, 'Studio host has an explicit root redirect');
  assert.equal(studioRedirect.permanent, false, 'use a temporary redirect while validating routing');
  assert.equal(config.redirects.some((r) => r.source === '/' && r.destination === 'https://nasrinai.com/video-studio.html' && !r.has), false,
    'do not redirect the main site root to Video Studio');
});

test('OpenRouter generation cron is rewritten to its protected server handler before the generic v1 rewrite', () => {
  const specific = config.rewrites.findIndex((item) => item.source === '/v1/internal/openrouter-generation-sync');
  const generic = config.rewrites.findIndex((item) => item.source === '/v1/:path*');
  assert.ok(specific >= 0 && specific < generic);
  assert.equal(config.rewrites[specific].destination, '/api/internal-openrouter-generation-sync');
  assert.equal(config.functions['api/internal-openrouter-generation-sync.js'].maxDuration, 120);
});

test('API and protected owner paths are sent to the function, with the original path passed along', () => {
  const dest = (p) => {
    for (const r of config.rewrites) {
      const re = new RegExp('^' + r.source.replace(':path*', '(.*)') + '$');
      const m = re.exec(p);
      if (m) return r.destination.replace(':path*', m[1] ?? '');
    }
    return null;
  };
  assert.equal(dest('/v1/chat'), '/api/index?__path=/v1/chat');
  assert.equal(dest('/v1'), '/api/index?__path=/v1');
  assert.equal(dest('/healthz'), '/api/index?__path=/healthz');
  assert.equal(dest('/owner'), '/api/index?__path=/owner');
  assert.equal(dest('/owner/'), '/api/index?__path=/owner/');
  assert.equal(dest('/owner/api/overview'), '/api/index?__path=/owner/api/overview');
  assert.equal(dest('/'), null, 'page root is handled by CDN/host redirects, not API rewrites');
  assert.equal(config.functions['api/index.js'].maxDuration, 120);
});

test('the function restores only API and protected owner paths', async () => {
  const { restorePath } = await import('../api/index.js');
  assert.equal(restorePath('/api/index?__path=/v1/chat'), '/v1/chat');
  assert.equal(restorePath('/v1/chat?__path=/v1/chat'), '/v1/chat');
  assert.equal(restorePath('/api/index?__path=/healthz'), '/healthz');
  assert.equal(restorePath('/api/index?__path=/owner'), '/owner');
  assert.equal(restorePath('/api/index?__path=/owner/'), '/owner/');
  assert.equal(restorePath('/api/index?__path=/owner/api/overview'), '/owner/api/overview');
  assert.equal(restorePath('/api/index?__path=/v1/conversations/abc/messages&x=1'), '/v1/conversations/abc/messages?x=1');
  for (const url of ['/index.html?__path=/healthz', '/v1/status?__path=/v1/models', '/api/index?__path=/v1/status&__path=/healthz']) {
    assert.equal(restorePath(url), url);
  }
  for (const bad of ['//evil.com', '/v1/../etc', '/admin', '/owner/../private', 'http://x/v1']) {
    assert.equal(restorePath('/api/index?__path=' + encodeURIComponent(bad)), '/api/index?__path=' + encodeURIComponent(bad));
  }
});

test('the Vercel Node entry point serves the rewritten sign-in status and health requests', { timeout: 15_000 }, async (t) => {
  const reservation = createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve) => reservation.close(resolve));

  const server = spawn(process.execPath, ['server.js'], {
    cwd: new URL('..', import.meta.url),
    env: { NODE_ENV: 'development', AI_PROVIDER: 'fake', PORT: String(port), VERCEL: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const exited = once(server, 'exit');
  t.after(async () => {
    server.kill();
    await exited;
  });
  const output = createInterface({ input: server.stdout });
  let startupErrors = '';
  server.stderr.on('data', (chunk) => { startupErrors += chunk; });
  await Promise.race([
    (async () => {
      for await (const line of output) {
        if (line.includes('NasrinAI listening')) return;
      }
      assert.fail('NasrinAI did not start: ' + startupErrors);
    })(),
    exited.then(([code]) => assert.fail('NasrinAI exited during startup: ' + code + ' ' + startupErrors))
  ]);

  const base = 'http://127.0.0.1:' + port;
  const signIn = await fetch(base + '/api/index?__path=/v1/status');
  assert.equal(signIn.status, 200);
  assert.deepEqual((await signIn.json()).sign_in, { email: false, google: false });
  const health = await fetch(base + '/api/index?__path=/healthz');
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'ok');
});

test('on Vercel the script, styles and manifest are revalidated on every load', () => {
  const fresh = config.headers.find((r) => r.headers.some((h) => h.key === 'Cache-Control' && h.value === 'no-cache'));
  assert.ok(fresh, 'a no-cache rule exists');
  const re = new RegExp('^' + fresh.source + '$');
  for (const p of ['/app.js', '/app.css', '/format.js', '/connect/smartchat.js', '/manifest.webmanifest']) assert.ok(re.test(p), p);
  for (const p of ['/icon.svg', '/v1/chat', '/']) assert.ok(!re.test(p), p);
});
