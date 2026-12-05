import { HttpError } from './http/errors.js';

const MAX_SOURCE_BYTES = 20_000;
const MAX_IMAGE_BYTES = 350_000;
const SHOT = '/tmp/nasrin-artifact.jpg';
const RUNTIME = '/vercel/sandbox/artifact-runtime';

export function createArtifactRenderer({ store, snapshotId, createBrowser = null, command = null, logger = null }) {
  return {
    async render(caller, input) {
      if (caller?.actor?.type !== 'user' || !caller.actor.id || !caller.tenantId) throw new HttpError(403, 'sign_in_required', 'Sign in to render artifacts.');
      const { kind, source, actions = [] } = input || {};
      if (!['html','svg','jsx','tsx','mermaid'].includes(kind) || typeof source !== 'string' || !source.trim() || Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES) {
        throw new HttpError(400, 'invalid_artifact', 'Use supported visual source of at most 20,000 UTF-8 bytes.');
      }
      if (!Array.isArray(actions) || actions.length > 4 || actions.some(a => !a || Object.keys(a).sort().join(',') !== 'x,y' || !Number.isInteger(a.x) || !Number.isInteger(a.y) || a.x < 0 || a.x >= 960 || a.y < 0 || a.y >= 720)) throw new HttpError(400, 'invalid_artifact_actions', 'Use at most four viewport click coordinates.');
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
        let url;
        if (['jsx','tsx','mermaid'].includes(kind)) {
          const compile = await browser.runCommand('node', [RUNTIME + '/render.mjs', kind, Buffer.from(source,'utf8').toString('base64')]);
          if (compile.exitCode !== 0) throw Error('Offline renderer compilation failed');
          url = 'file://' + RUNTIME + '/preview.html';
        } else url = 'data:text/html;charset=utf-8;base64,' + Buffer.from(html, 'utf8').toString('base64');
        await cmd(['set', 'viewport', '960', '720']);
        await cmd(['open', url]);
        if (['jsx','tsx','mermaid'].includes(kind)) await cmd(['wait', '1000']);
        for (const {x,y} of actions) {
          await cmd(['mouse','move',String(x),String(y)]);
          await cmd(['mouse','down','left']);
          await cmd(['mouse','up','left']);
        }
        await cmd(['screenshot', SHOT, '--screenshot-format', 'jpeg', '--screenshot-quality', '75']);
        // Read bounded raster bytes only, never HTML, a live URL, or executable output.
        const out = await browser.runCommand('base64', ['-w','0',SHOT]);
        if (out.exitCode !== 0) throw Error('Screenshot read failed');
        const encoded = String(await out.stdout()).trim();
        if (encoded.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw Error('Invalid screenshot output');
        const bytes = Buffer.from(encoded,'base64');
        if (bytes.length < 4 || bytes.length > MAX_IMAGE_BYTES || bytes[0] !== 255 || bytes[1] !== 216 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217 || bytes.toString('base64') !== encoded) throw Error('Invalid screenshot bytes');
        return { mime:'image/jpeg', data:encoded, mode:actions.length?'replay':'static', network:'deny-all' };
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
