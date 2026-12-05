import { HttpError } from './http/errors.js';

const MAX_SOURCE_BYTES = 20_000;
const MAX_IMAGE_BYTES = 350_000;
const SHOT = '/tmp/nasrin-artifact.jpg';

export function createArtifactRenderer({ store, snapshotId, createBrowser = null, command = null, logger = null }) {
  return {
    async render(caller, input) {
      if (caller?.actor?.type !== 'user' || !caller.actor.id || !caller.tenantId) throw new HttpError(403, 'sign_in_required', 'Sign in to render artifacts.');
      const { kind, source } = input || {};
      if (!['html','svg'].includes(kind) || typeof source !== 'string' || !source.trim() || Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES) {
        throw new HttpError(400, 'invalid_artifact', 'Use HTML or SVG source of at most 20,000 UTF-8 bytes.');
      }
      if (!snapshotId || !store?.rateHit) throw new HttpError(503, 'artifact_renderer_unavailable', 'The isolated renderer is not configured. You can still edit and export source.');
      let allowed = false;
      try { allowed = (await store.rateHit('artifact_render:' + caller.tenantId + ':' + caller.actor.id, 3600, 12))?.allowed === true; } catch { /* fail closed */ }
      if (!allowed) throw new HttpError(429, 'artifact_render_limited', 'Artifact rendering is temporarily limited. Try again later.');
      let browser;
      try {
        const deps = createBrowser && command ? { createAgentBrowserSandbox: createBrowser, runAgentBrowserCommand: command } : await import('@agent-browser/sandbox/vercel');
        // Fresh disposable browser, no public port, no dependency installation,
        // no user/provider secrets or external network access.
        browser = await deps.createAgentBrowserSandbox({
          snapshotId, bootstrap: false, timeout: 45_000,
          createOptions: { persistent: false, networkPolicy: 'deny-all' }
        });
        const cmd = (args) => deps.runAgentBrowserCommand(browser, args, { json: false });
        const html = kind === 'svg' ? '<!doctype html><meta charset="utf-8"><style>body{margin:0;display:grid;place-items:center;min-height:100vh}svg{max-width:100%;height:auto}</style>' + source : source;
        const url = 'data:text/html;charset=utf-8;base64,' + Buffer.from(html, 'utf8').toString('base64');
        await cmd(['set', 'viewport', '960', '720']);
        await cmd(['open', url]);
        await cmd(['screenshot', SHOT, '--screenshot-format', 'jpeg', '--screenshot-quality', '75']);
        // Read bounded raster bytes only, never HTML, a live URL, or executable output.
        const out = await browser.runCommand('base64', ['-w','0',SHOT]);
        if (out.exitCode !== 0) throw Error('Screenshot read failed');
        const encoded = String(await out.stdout()).trim();
        if (encoded.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw Error('Invalid screenshot output');
        const bytes = Buffer.from(encoded,'base64');
        if (bytes.length < 4 || bytes.length > MAX_IMAGE_BYTES || bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217 || bytes.toString('base64') !== encoded) throw Error('Invalid screenshot bytes');
        return { mime:'image/jpeg', data:encoded, mode:'static', network:'deny-all' };
      } catch {
        // Do not log untrusted source, arguments, or browser errors that may contain them.
        logger?.warn('artifact renderer failed');
        throw new HttpError(503, 'artifact_render_failed', 'The isolated preview could not be rendered. No local script was executed.');
      } finally {
        if (browser) try { await browser.stop(); } catch { logger?.warn('artifact renderer cleanup failed'); }
      }
    }
  };
}
