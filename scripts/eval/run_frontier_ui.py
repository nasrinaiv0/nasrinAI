"""Measure a public frontend reference fixture with local Chromium only."""
import json
import re
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from uuid import uuid4

SUITE = 'frontier-ui-reference-v1'
VIEWPORTS = ((1280, 800), (768, 1024), (390, 844))
BROKEN_STYLE = '''<style>
  main { min-width: 1100px; }
  summary:focus-visible { outline: none; }
  details[open] .review-notes { animation: reveal 420ms !important; }
</style>'''
PAGE_STATE = '''(() => {
  const root = document.documentElement;
  const summary = document.querySelector('#review summary');
  const summaryStyle = getComputedStyle(summary);
  const cardStyle = getComputedStyle(summary.closest('.card'));
  return {
    width: innerWidth, height: innerHeight, overflow: root.scrollWidth - root.clientWidth,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
    heading: document.querySelector('main h1')?.textContent?.trim(),
    empty: document.querySelectorAll('.state')[1]?.textContent?.trim(),
    active: document.activeElement === summary,
    focus: summaryStyle.outlineStyle !== 'none' && parseFloat(summaryStyle.outlineWidth) >= 2,
    touch: summary.getBoundingClientRect().height, foreground: summaryStyle.color, surface: cardStyle.backgroundColor,
    transition: parseFloat(summaryStyle.transitionDuration), transitionProperty: summaryStyle.transitionProperty
  };
})()'''
DISCLOSURE_STATE = '''(() => {
  const panel = document.querySelector('#review');
  const body = panel.querySelector('.review-notes');
  return { open: panel.open && body.getBoundingClientRect().height > 0,
    animation: parseFloat(getComputedStyle(body).animationDuration) };
})()'''


class Browser:
    def __init__(self):
        self.session = f'frontier-ui-{uuid4()}'

    def command(self, *args):
        run = subprocess.run(['agent-browser', '--session', self.session, '--json', *args],
                             capture_output=True, text=True, timeout=10, check=True)
        response = json.loads(run.stdout)
        if not response['success']:
            raise RuntimeError(f'Browser command failed: {args[0]}')
        return response['data']

    def evaluate(self, script):
        return self.command('eval', script)['result']


def luminance(color):
    rgb = re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)', color)
    if rgb is None:
        return float('nan')
    channels = [int(component) / 255 for component in rgb.groups()]
    rgb_linear = [n / 12.92 if n <= 0.04045 else ((n + 0.055) / 1.055) ** 2.4 for n in channels]
    return sum(value * weight for value, weight in zip(rgb_linear, (0.2126, 0.7152, 0.0722), strict=True))


def measure(browser, url, width, height, theme, reduced):
    browser.command('set', 'viewport', str(width), str(height))
    browser.command('set', 'media', theme, *(['reduced-motion'] if reduced else []))
    browser.command('open', url)
    browser.command('press', 'Tab')
    page = browser.evaluate(PAGE_STATE)
    browser.command('press', 'Enter')
    disclosure = browser.evaluate(DISCLOSURE_STATE)
    browser.command('press', 'Enter')
    closed = browser.evaluate("!document.querySelector('#review').open && document.activeElement.matches('#review summary')")
    foreground, background = luminance(page['foreground']), luminance(page['surface'])
    contrast = (max(foreground, background) + 0.05) / (min(foreground, background) + 0.05)
    duration, animation = page['transition'], disclosure['animation']
    motion = (duration == animation == 0 if reduced
              else 0 < duration <= 0.32 and 0 < animation <= 0.32 and page['transitionProperty'] != 'all')
    return {
        'viewport': (page['width'], page['height']) == (width, height),
        'responsive': page['overflow'] == 0,
        'theme': page['dark'] == (theme == 'dark'),
        'hierarchy_and_empty_state': (page['heading'], page['empty']) == ('Release review', 'No issues have been reported.'),
        'keyboard_and_focus': bool(page['active'] and page['focus'] and disclosure['open'] and closed),
        'touch_and_contrast': page['touch'] >= 44 and contrast >= 4.5,
        'motion': page['reduced'] == reduced and motion,
    }


def serve_fixture():
    fixture = (Path(__file__).parent / 'fixtures' / 'frontend-review.html').read_text(encoding='utf-8')
    pages = {'/': fixture, '/regressed': fixture.replace('</head>', BROKEN_STYLE + '</head>')}

    class FixtureHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path not in pages:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'")
            self.end_headers()
            self.wfile.write(pages[self.path].encode('utf-8'))

        def log_message(self, *_args):
            pass

    return ThreadingHTTPServer(('127.0.0.1', 0), FixtureHandler)


def main():
    browser = Browser()
    with serve_fixture() as server:
        thread = Thread(target=server.serve_forever)
        thread.start()
        origin = f'http://127.0.0.1:{server.server_port}'
        try:
            browser.command('open', origin)
            profiles = [dict(width=width, height=height, theme=theme, reduced=reduced,
                             checks=measure(browser, origin, width, height, theme, reduced))
                        for width, height in VIEWPORTS for theme in ('light', 'dark') for reduced in (False, True)]
            regressed = measure(browser, origin + '/regressed', 390, 844, 'dark', True)
        finally:
            try:
                browser.command('close')
            finally:
                server.shutdown()
                thread.join()
    results = [passed for profile in profiles for passed in profile['checks'].values()]
    detected = all(not regressed[key] for key in ('responsive', 'keyboard_and_focus', 'motion'))
    print(json.dumps(dict(suite=SUITE, kind='public-fixture', passed=sum(results), total=len(results),
                          regression_controls_detected=detected, profiles=profiles, regressed=regressed), indent=2))
    return 0 if detected and all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
