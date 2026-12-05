import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/http/app.js';
import { createOwnerConsole } from '../src/owner-console.js';

const SECRET = ['owner-console-http-', 'signing-material-', 'x'.repeat(32)].join('');
const TOKEN = ['valid-access-', 'token-1234567890'].join('');

async function start(t, { requestIp = '127.0.0.1', frontierPublicKey = null, frontierRequest = null } = {}) {
  const config = {
    // This HTTP integration suite runs on a local ephemeral host; production-host policy is covered by unit tests.
    isProduction: false,
    maxBodyBytes: 16384,
    ownerConsole: { enabled: true, emails: ['owner@example.com'], ips: ['127.0.0.1'], sessionSecret: SECRET }
  };
  const warnings = [];
  const logger = { info() {}, warn(message, details) { warnings.push({ message, details }); }, error() {} };
  let staticCalls = 0;
  const ownerConsole = createOwnerConsole({
    config, frontierPublicKey,
    verifyUser: async (token) => token === TOKEN ? { id: 'owner-id', email: 'owner@example.com' } : null,
    store: { kind: 'supabase', request: async (_method, path, options = {}) => {
      if (path.startsWith('owner_frontier_') && frontierRequest) return frontierRequest(_method,path,options);
      if (path === 'rpc/owner_console_record_audit') return null;
      if (path === 'rpc/owner_console_incidents_list') return { counts: { open: 0, acknowledged: 0, resolved: 0, critical_open: 0, high_open: 0 }, incidents: [] };
      if (path === 'rpc/owner_console_incident_create') return 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
      if (path === 'rpc/owner_console_incident_update') return { id: options.body.p_incident_id, status: options.body.p_action === 'resolve' ? 'resolved' : 'acknowledged' };
      return [];
    } },
    clientIp: () => requestIp, logger
  });
  const app = createApp({
    config, logger, gateway: { resolve: async () => { throw new Error('owner request reached gateway'); } },
    ownerConsole, clientIp: () => requestIp,
    serveStatic: async (_req, _res, pathname) => { staticCalls++; return false; }
  });
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { url: 'http://127.0.0.1:' + server.address().port, getStaticCalls: () => staticCalls, warnings };
}

test('unauthorized owner page is a genuine 404 and never falls through to static serving', async (t) => {
  const app = await start(t);
  const response = await fetch(app.url + '/owner', { headers: { Accept: 'text/html' } });
  assert.equal(response.status, 404);
  assert.equal(await response.text(), 'Page not found.');
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.equal(app.getStaticCalls(), 0);
});

test('authorized browser flow bootstraps a cookie before loading the protected page and API', async (t) => {
  const app = await start(t);
  const origin = app.url;
  const boot = await fetch(app.url + '/v1/owner/session', {
    method: 'POST',
    headers: { Origin: origin, 'Sec-Fetch-Site': 'same-origin', Authorization: 'Bearer ' + TOKEN }
  });
  assert.equal(boot.status, 204);
  const setCookie = boot.headers.get('set-cookie');
  assert.match(setCookie, /^nasrin_owner=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  const cookie = setCookie.split(';')[0];

  const page = await fetch(app.url + '/owner', { headers: { Cookie: cookie, Accept: 'text/html' } });
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(await page.text(), /Owner Command Center/);

  const metrics = await fetch(app.url + '/owner/api/overview', { headers: { Cookie: cookie, Accept: 'application/json' } });
  assert.equal(metrics.status, 200);
  const body = await metrics.json();
  assert.equal(body.mode, 'read_only');
  assert.equal(body.data_sources.ai_usage, 'unavailable');
  assert.equal(app.getStaticCalls(), 0);
});

test('unknown owner route variants are intercepted and do not fall through to public routing', async (t) => {
  const app = await start(t);
  for (const path of ['/owner/console', '/owner/api/unknown', '/v1/owner/unknown']) {
    const response = await fetch(app.url + path);
    assert.equal(response.status, 404, path);
    assert.equal(await response.text(), 'Page not found.', path);
  }
  assert.equal(app.getStaticCalls(), 0);
});


test('durable incident APIs require an owner session, same-origin confirmation, and audit-backed RPCs', async (t) => {
  const app = await start(t);
  const origin = app.url;
  const boot = await fetch(app.url + '/v1/owner/session', { method: 'POST', headers: { Origin: origin, 'Sec-Fetch-Site': 'same-origin', Authorization: 'Bearer ' + TOKEN } });
  assert.equal(boot.status, 204);
  const cookie = boot.headers.get('set-cookie').split(';')[0];
  const list = await fetch(app.url + '/owner/api/incidents', { headers: { Cookie: cookie, Accept: 'application/json' } });
  assert.equal(list.status, 200);
  assert.deepEqual((await list.json()).incidents, []);
  const payload = { confirm: 'CREATE INCIDENT', title: 'Provider timeout spike', description: 'Several requests timed out.', severity: 'high', source: 'ai_usage' };
  const denied = await fetch(app.url + '/owner/api/incidents', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(denied.status, 404, 'missing same-origin header fails closed');
  const created = await fetch(app.url + '/owner/api/incidents', { method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(created.status, 201);
  const incident = await created.json();
  assert.equal(incident.status, 'open');
  const ack = await fetch(app.url + '/owner/api/incidents/' + incident.id + '/acknowledge', { method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'ACKNOWLEDGE' }) });
  assert.equal(ack.status, 200);
  assert.equal((await ack.json()).status, 'acknowledged');
  const resolved = await fetch(app.url + '/owner/api/incidents/' + incident.id + '/resolve', { method: 'POST', headers: { Cookie: cookie, Origin: origin, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'RESOLVE', resolution_note: 'Verified and mitigated.' }) });
  assert.equal(resolved.status, 200);
  assert.equal((await resolved.json()).status, 'resolved');
});


test('owner bootstrap rejection logs a safe reason without exposing credentials or IPs', async (t) => {
  const app = await start(t, { requestIp: '192.0.2.77' });
  const response = await fetch(app.url + '/v1/owner/session', {
    method: 'POST',
    headers: { Origin: app.url, 'Sec-Fetch-Site': 'same-origin', Authorization: 'Bearer ' + TOKEN }
  });
  assert.equal(response.status, 404);
  const warning = app.warnings.find((entry) => entry.message === 'owner session bootstrap rejected');
  assert.ok(warning);
  assert.equal(warning.details.reason, 'allowlist_or_client_ip');
  assert.equal(JSON.stringify(warning).includes(TOKEN), false);
  assert.equal(JSON.stringify(warning).includes('192.0.2.77'), false);
  assert.equal(JSON.stringify(warning).includes('owner@example.com'), false);
});

test('Benchmark Lab requires owner session and explicit same-origin signed evidence import', async (t)=>{
 const {generateKeyPairSync}=await import('node:crypto');
 const {runHeldoutEvaluation}=await import('../src/knowledge/heldout-evaluation.js');
 const {sealOwnerEvidence}=await import('../src/knowledge/frontier-owner-evidence.js');
 const {answerWithLogic}=await import('../src/ai/logic.js');
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const measured=await runHeldoutEvaluation({suite:{version:'local-v1',task:'reasoning',split:'heldout',cases:[{id:'a',prompt:'Calculate 2 + 3',expected:'2 + 3 = 5'}]},
 identity:{provider:'local',model:'logic',effort:null},tier:'local',paidQuick:false,profile:'logic-v1',revision:'a'.repeat(40),kind:'local-deterministic',privateKey,runCandidate:async({prompt})=>answerWithLogic(prompt)?.text});
 const evidence=sealOwnerEvidence({owner:'owner-id',id:'a'.repeat(32),reports:[measured],privateKey});
 const rows=[];
 const app=await start(t,{frontierPublicKey:publicKey,frontierRequest:async(method,path,opts)=>{
  if(method==='GET'){assert.match(path,/owner_id=eq.owner-id/);return rows;}
  if(rows.length)return [];rows.push(opts.body);return [opts.body];
 }});
 const url=app.url+'/owner/api/frontier-evidence';
 assert.equal((await fetch(url)).status,404);
 const boot=await fetch(app.url+'/v1/owner/session',{method:'POST',headers:{Origin:app.url,'Sec-Fetch-Site':'same-origin',Authorization:'Bearer '+TOKEN}});
 const cookie=boot.headers.get('set-cookie').split(';')[0];
 const headers={Cookie:cookie,Origin:app.url,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json'};
 const submit=(body,extra=headers)=>fetch(url,{method:'POST',headers:extra,body:JSON.stringify(body)});
 assert.equal((await submit({confirm:'IMPORT',evidence},{...headers,Origin:'https://other.example'})).status,404);
 assert.equal((await submit({evidence})).status,400);
 assert.equal((await submit({confirm:'IMPORT',evidence:{...evidence,signature:'x'.repeat(88)}})).status,400);
 assert.equal((await submit({confirm:'IMPORT',evidence})).status,201);
 assert.equal((await submit({confirm:'IMPORT',evidence})).status,409);
 const data=await (await fetch(url,{headers:{Cookie:cookie}})).json();
 assert.equal(data.runs[0].score,1);assert.equal(data.runs[0].kind,'local-deterministic');
 assert.doesNotMatch(JSON.stringify(data),/Calculate 2|expected|signature":/);
});
