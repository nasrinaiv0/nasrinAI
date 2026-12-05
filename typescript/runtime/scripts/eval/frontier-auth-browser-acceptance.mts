// Opt-in real local Auth/PostgREST acceptance. Never target hosted services.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHmac,generateKeyPairSync,randomBytes} from 'node:crypto';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createApp} from '../../src/http/app.js';
import {createStatic} from '../../src/http/static.js';
import {createOwnerConsole} from '../../src/owner-console.js';
import {createSupabaseStore} from '../../src/store/supabase-store.js';
import {createSupabaseUserVerifier} from '../../src/auth/supabase-user.js';
import {runHeldoutEvaluation} from '../../src/knowledge/heldout-evaluation.js';
import {sealOwnerEvidence} from '../../src/knowledge/frontier-owner-evidence.js';
import {answerWithLogic} from '../../src/ai/logic.js';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../../',import.meta.url));
const [configPath,manifestPath,outPath,playwrightPath,...rest]=process.argv.slice(2);
if(!configPath||!manifestPath||!outPath||!playwrightPath||rest.length)throw Error('usage: frontier-auth-browser-acceptance.mjs LOCAL_CONFIG PRIVATE_MANIFEST NEW_OUTPUT PLAYWRIGHT_MODULE');
const outside=p=>{const r=relative(root,resolve(p));return r==='..'||r.startsWith('../')||isAbsolute(r);};
if(![configPath,manifestPath,outPath,playwrightPath].every(outside))throw Error('acceptance inputs and output must be outside repo');
const cfg=JSON.parse(await readFile(configPath,'utf8'));
if(typeof cfg.jwt!=='string'||cfg.jwt.length<32)throw Error('local JWT secret required');
const AUTH='http://127.0.0.1:10011',REST='http://127.0.0.1:10012',BASE='http://127.0.0.1:10013';
const revision=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const jwt=role=>{
 const head=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
 const body=Buffer.from(JSON.stringify({role,aud:'authenticated',exp:Math.floor(Date.now()/1000)+600})).toString('base64url');
 const sig=createHmac('sha256',cfg.jwt).update(head+'.'+body).digest('base64url');
 return head+'.'+body+'.'+sig;
};
const serviceKey=jwt('service_role'),publishableKey=jwt('anon');
const transport=(url,opts={})=>{
 const u=new URL(url);
 if(u.origin!=='http://127.0.0.1:10010')throw Error('external transport denied');
 const match=u.pathname.match(/^\/(auth|rest)\/v1(\/.*)$/);
 if(!match)throw Error('invalid local service route');
 return fetch((match[1]==='auth'?AUTH:REST)+match[2]+u.search,{...opts,redirect:'error'});
};
async function signup(email){
 // Generate a fresh fictional credential; no password literal is committed.
 const credentials=Object.fromEntries([['email',email],['password',randomBytes(24).toString('hex')]]);
 const resp=await fetch(AUTH+'/signup',{method:'POST',headers:{'Content-Type':'application/json',apikey:publishableKey},body:JSON.stringify(credentials)});
 const x=await resp.json();
 assert.equal(resp.ok,true,'local Auth signup failed: '+resp.status);
 assert.ok(x.access_token&&x.user?.id);
 return x;
}
const email='owner-'+randomBytes(6).toString('hex')+'@example.test';
const owner=await signup(email), other=await signup('other-'+randomBytes(6).toString('hex')+'@example.test');
const verifyUser=createSupabaseUserVerifier({url:'http://127.0.0.1:10010',publishableKey,fetchImpl:transport,cacheMs:0});
assert.equal((await verifyUser(owner.access_token)).id,owner.user.id);
assert.equal((await verifyUser(other.access_token)).id,other.user.id);
const store=createSupabaseStore({url:'http://127.0.0.1:10010',serviceKey,fetchImpl:transport});
for(const token of [publishableKey,owner.access_token,other.access_token]){
 const headers={Authorization:'Bearer '+token,apikey:publishableKey};
 const result=await fetch(REST+'/owner_frontier_evidence?select=owner_id',{headers});
 assert.ok([401,403,404].includes(result.status),'direct browser read '+result.status);
 const claim=await fetch(REST+'/rpc/owner_frontier_claim_attested',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({p_owner:owner.user.id,p_id:'a'.repeat(32),p_tenant:'tenant',p_digest:'b'.repeat(64),p_expires:new Date(Date.now()+300000).toISOString()})});
 assert.ok([401,403,404].includes(claim.status),'direct browser claim '+claim.status);
}
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
const reports=[];
for(const suite of manifest.suites)reports.push(await runHeldoutEvaluation({suite,identity:{provider:'local',model:'deterministic-logic-tier',effort:null},tier:'local',paidQuick:false,profile:'local-logic-exact-v1',revision,kind:'local-deterministic',privateKey,runCandidate:async({prompt})=>answerWithLogic(prompt)?.text??null}));
const evidence=sealOwnerEvidence({owner:owner.user.id,id:randomBytes(16).toString('hex'),reports,privateKey});
const wrongOwner=sealOwnerEvidence({owner:other.user.id,id:randomBytes(16).toString('hex'),reports,privateKey});
const config={isProduction:false,maxBodyBytes:32768,ownerConsole:{enabled:true,emails:[email],ips:['127.0.0.1'],sessionSecret:randomBytes(32).toString('hex')}};
const logger={info(){},warn(){},error(){}};
const ownerConsole=createOwnerConsole({config,verifyUser,store,frontierPublicKey:publicKey,clientIp:()=> '127.0.0.1',logger,fetchImpl:async()=>{throw Error('external network blocked');}});
const app=createApp({config,logger,gateway:{resolve:async()=>{throw Error('unexpected gateway');}},ownerConsole,clientIp:()=> '127.0.0.1',serveStatic:createStatic(resolve(root,'public'))});
const server=createServer(app);
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(10013,'127.0.0.1',ok);});
const {chromium}=await import(pathToFileURL(resolve(playwrightPath)).href);
const browser=await chromium.launch({headless:true});
await mkdir(outPath,{mode:0o700});
const originHeaders={Origin:BASE,'Sec-Fetch-Site':'same-origin'};
const headers=token=>({...originHeaders,Authorization:'Bearer '+token});
try{
 const denied=await browser.newContext();
 assert.equal((await denied.request.post(BASE+'/v1/owner/session',{headers:headers(other.access_token)})).status(),404);
 assert.equal((await denied.request.get(BASE+'/owner/api/frontier-evidence')).status(),404);
 await denied.close();
 for(const [device,width,height] of [['mobile',390,844],['tablet',768,1024],['desktop',1440,900]]){
  for(const theme of ['light','dark']){
   const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce'});
   await ctx.route('**/*',r=>r.request().url().startsWith(BASE+'/')?r.continue():r.abort());
   assert.equal((await ctx.request.get(BASE+'/owner/api/frontier-evidence')).status(),404);
   assert.equal((await ctx.request.post(BASE+'/v1/owner/session',{headers:headers(owner.access_token)})).status(),204);
   const endpoint=BASE+'/owner/api/frontier-evidence';
   const submit=(e,h=originHeaders)=>ctx.request.post(endpoint,{headers:h,data:{confirm:'IMPORT',evidence:e}});
   assert.equal((await submit(wrongOwner)).status(),400);
   assert.equal((await submit(evidence,{...originHeaders,Origin:'https://other.example'})).status(),404);
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(t=>localStorage.setItem('nasrinai-owner-prefs',JSON.stringify({theme:t})),theme);
   await page.goto(BASE+'/owner#/ai-ops/benchmark-lab');
   const b=page.getByRole('button',{name:'Import evidence'});
   await b.waitFor();
   assert.equal(await b.isDisabled(),true);
   await page.locator('.frontier-file').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(evidence))});
   assert.equal(await b.isDisabled(),true);
   await page.locator('.frontier-confirm input').check();await b.click();
   await page.getByText(device==='mobile'&&theme==='light'?'Signed evidence saved.':'Evidence already recorded.').waitFor();
   await page.waitForFunction(()=>document.querySelector('.frontier-tools button').disabled);
   await page.locator('.frontier-card').first().waitFor();
   assert.deepEqual(await page.locator('.frontier-score').allTextContents(),reports.map(e=>e.report.passed+'/'+e.report.count));
   const detail=page.locator('.frontier-card summary').first();await detail.focus();await page.keyboard.press('Enter');
   assert.equal(await page.locator('.frontier-card details').first().getAttribute('open'),'');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
   assert.deepEqual(errors,[]);
   await page.screenshot({path:resolve(outPath,device+'-'+theme+'.png'),fullPage:true});
   console.log(device,theme,'PASS');await ctx.close();
  }
 }
 const persisted=await store.request('GET','owner_frontier_evidence?owner_id=eq.'+owner.user.id+'&select=bundle_id');
 assert.equal(persisted.length,1);
 console.log('real Auth + PostgREST: owner and non-owner checks, direct browser denial, persisted import and six responsive checks passed');
}finally{
 await browser.close();await new Promise(ok=>server.close(ok));
}
