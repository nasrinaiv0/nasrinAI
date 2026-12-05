// Offline public reference fixture. This does not generate an AI or provider score.
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import { PREVIEW_VIEWPORTS, readPreviewLayout } from '../../src/github/browser-runner.js';

const execute = promisify(execFile);
const fixture = await readFile(new URL('./fixtures/frontend-review.html', import.meta.url), 'utf8');
const broken = fixture.replace('</head>', `<style>
  main { min-width: 1100px; }
  summary:focus-visible { outline: none; }
  details[open] .review-notes { animation: reveal 420ms !important; }
</style></head>`);
const server = createServer((req, res) => {
  if (req.url !== '/' && req.url !== '/regressed') { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'" });
  res.end(req.url === '/regressed' ? broken : fixture);
});
await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
const origin = `http://127.0.0.1:${server.address().port}`;
const session = `frontier-ui-${randomUUID()}`;

async function cmd(args) {
  const { stdout } = await execute('agent-browser', ['--session', session, '--json', ...args], { timeout: 10_000 });
  const json = JSON.parse(stdout);
  if (!json.success) throw Error(`Browser command failed: ${args[0]}`);
  return { json };
}
const evaluate = async (code) => (await cmd(['eval', code])).json.data.result;

function luminance(rgb) {
  const channels = rgb.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map((value) => {
    const n = Number(value) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return channels ? channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 : NaN;
}

async function measure({ width, height, theme, reduced, path = '/' }) {
  await cmd(['set', 'viewport', String(width), String(height)]);
  await cmd(['set', 'media', theme, ...(reduced ? ['reduced-motion'] : [])]);
  await cmd(['open', origin + path]);
  const layout = await readPreviewLayout(cmd);
  if (!layout) throw Error('Browser layout measurement unavailable');
  await cmd(['press', 'Tab']);
  const state = await evaluate(`(() => {
    const summary = document.querySelector('#review summary');
    const summaryStyle = getComputedStyle(summary);
    const cardStyle = getComputedStyle(summary.closest('.card'));
    return {
      heading: document.querySelector('main h1')?.textContent?.trim(), empty: document.querySelectorAll('.state')[1]?.textContent?.trim(),
      active: document.activeElement === summary, focus: summaryStyle.outlineStyle !== 'none' && parseFloat(summaryStyle.outlineWidth) >= 2,
      touch: summary.getBoundingClientRect().height, foreground: summaryStyle.color, surface: cardStyle.backgroundColor,
      transition: parseFloat(summaryStyle.transitionDuration), transitionProperty: summaryStyle.transitionProperty
    };
  })()`);
  await cmd(['press', 'Enter']);
  const open = await evaluate(`(() => {
    const panel = document.querySelector('#review');
    const body = panel.querySelector('.review-notes');
    const style = getComputedStyle(body);
    return { open: panel.open && body.getBoundingClientRect().height > 0, animation: parseFloat(style.animationDuration) };
  })()`);
  await cmd(['press', 'Enter']);
  const closed = await evaluate("!document.querySelector('#review').open && document.activeElement.matches('#review summary')");
  const fg = luminance(state.foreground), bg = luminance(state.surface);
  return {
    viewport: layout.width === width && layout.height === height,
    responsive: layout.overflow_px === 0,
    theme: layout.dark_mode === (theme === 'dark'),
    hierarchy_and_empty_state: state.heading === 'Release review' && state.empty === 'No issues have been reported.',
    keyboard_and_focus: Boolean(state.active && state.focus && open.open && closed),
    touch_and_contrast: state.touch >= 44 && (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) >= 4.5,
    motion: layout.reduced_motion === reduced && (reduced ? state.transition === 0 && open.animation === 0
      : state.transition > 0 && state.transition <= 0.32 && state.transitionProperty !== 'all' && open.animation > 0 && open.animation <= 0.32)
  };
}

try {
  // Start the browser on the trusted, local fixture before setting emulation.
  await cmd(['open', origin]);
  const profiles = [];
  for (const dims of Object.values(PREVIEW_VIEWPORTS)) {
    const [width, height] = dims.map(Number);
    for (const theme of ['light', 'dark']) {
      // Check standard motion first. An explicit no-preference profile is reset by set media.
      for (const reduced of [false, true]) {
        const profile = { width, height, theme, reduced };
        profiles.push({ ...profile, checks: await measure(profile) });
      }
    }
  }
  const results = profiles.flatMap(({ checks }) => Object.values(checks));
  const regressed = await measure({ width: 390, height: 844, theme: 'dark', reduced: true, path: '/regressed' });
  const detected = ['responsive', 'keyboard_and_focus', 'motion'].every((check) => regressed[check] === false);
  const passed = results.filter(Boolean).length;
  console.log(JSON.stringify({ suite: 'frontier-ui-reference-v1', kind: 'public-fixture', passed, total: results.length,
    regression_controls_detected: detected, profiles, regressed }, null, 2));
  if (!detected || passed !== results.length) process.exitCode = 1;
} finally {
  try { await cmd(['close']); } finally { server.close(); }
}
