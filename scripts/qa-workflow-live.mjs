import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from '../test/helpers.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { createStatic } from '../src/http/static.js';
const { chromium }=await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE || 'node_modules/playwright/index.mjs')).href);
const output=resolve(process.env.QA_OUTPUT_DIR || '/tmp/nasrinai-workflow-qa');
await mkdir(output,{recursive:true});
const effects=[];
const tool={name:'save_fixture',description:'Save fictional record',risk:'write',who:['user'],
 parameters:{properties:{text:{type:'string'}},required:['text']},run:({text})=>{effects.push(text);return {ok:true};}};
const provider=createFakeProvider({models:['gpt-6-luna'],reply:req=>req.messages.at(-1).role==='tool'?'Your two fictional records are ready for individual approval.':{text:'',toolCalls:[
 {id:'a',name:'save_fixture',arguments:'{"text":"first"}'},{id:'b',name:'save_fixture',arguments:'{"text":"second"}'}]}});
const otherToken='other.user.token';
const built=buildTestApp({provider,extraTools:[tool],verifyUser:async t=>t===USER_TOKEN?{id:'user-1'}:t===otherToken?{id:'user-2'}:null,env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
// Optional interruption fixture: retain the actual action checkpoint but fail
// its immediate workflow observation once per successful external action.
let interruptedObservations=0, failObservation=false;
if(process.env.QA_INTERRUPT_OBSERVATION==='1'){
 const finish=built.store.finishActionCheckpoint.bind(built.store);
 const step=built.store.workflowStep.bind(built.store);
 built.store.finishActionCheckpoint=async args=>{
  const ok=await finish(args);
  if(ok&&args.state==='succeeded')failObservation=true;
  return ok;
 };
 built.store.workflowStep=async args=>{
  if(failObservation&&args.op==='observe'){
   failObservation=false;interruptedObservations++;
   throw Error('fictional observation interruption');
  }
  return step(args);
 };
}
const staticFiles=createStatic(resolve('public'));
const server=await serve(async (req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(req.method==='GET' && !pathname.startsWith('/v1/') && await staticFiles(req,res,pathname)) return;
 return built.app(req,res);
});
const browser=await chromium.launch({args:['--no-sandbox']});

try {
 const rows=[];
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:'dark'});
  const email='workflow-fixture@example.test';
  await ctx.addInitScript(email=>localStorage.setItem('nasrin.account',JSON.stringify({email})),email);
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin!==server.url)return r.abort();
   if(u.pathname==='/v1/auth/refresh')return r.fulfill({json:{access_token:USER_TOKEN,expires_in:3600,user:{email}}});
   if(u.pathname==='/v1/status'){
    const response=await r.fetch(), data=await response.json();
    return r.fulfill({response,json:{...data,sign_in:{email:true,google:false}}});
   }
   return r.continue();
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.error('pageerror:',e.message));
  page.on('response',r=>{if(/\/v1\/(chat|actions|legal|auth\/refresh|conversations)/.test(new URL(r.url()).pathname))console.error('boundary',new URL(r.url()).pathname,r.status());});
  const ready=page.waitForResponse(r=>r.url().endsWith('/v1/auth/refresh')&&r.status()===200);
  await page.goto(server.url); await ready;
  await page.locator('html:not(.composer-controls-loading)').waitFor({timeout:15000});
  if(await page.locator('#termsSheet').isVisible()){await page.locator('#termsCheck').check();await page.locator('#termsAccept').click();await page.locator('#termsSheet').waitFor({state:'hidden'});}
  const before=effects.length;
  await page.locator('#input').fill('Save two fictional records in order.');
  const streamed=page.waitForResponse(r=>r.url().endsWith('/v1/chat')&&r.request().method()==='POST');
  await page.locator('#send').click();
  const reply=await streamed;
  assert.equal(reply.status(),200);assert.match(reply.headers()['content-type'],/ndjson/);
  assert.equal(reply.request().postDataJSON().stream,true);
  const cards=page.locator('.action-card');
  await cards.nth(1).waitFor({state:'visible',timeout:15000});
  assert.equal(await cards.count(),2);assert.equal(effects.length,before);
  const first=cards.nth(0),second=cards.nth(1);
  const blocked=page.waitForResponse(r=>r.url().endsWith('/v1/actions/confirm'));
  await second.getByRole('button',{name:'Confirm',exact:true}).focus();
  await page.keyboard.press('Enter');
  assert.equal((await blocked).status(),409);
  await second.getByRole('button',{name:'Confirm',exact:true}).waitFor();
  assert.equal(effects.length,before);
  const confirmed=page.waitForResponse(r=>r.url().endsWith('/v1/actions/confirm'));
  await first.getByRole('button',{name:'Confirm',exact:true}).focus();
  await page.keyboard.press('Enter');assert.equal((await confirmed).status(),200);
  await page.locator('.workflow-progress').filter({hasText:'1 of 2 verified'}).waitFor({timeout:10000});
  assert.deepEqual(effects.slice(before),['first']);
  assert.match(await second.locator('.card-lede').innerText(), /Step 2 of 2 — Confirm this action\?/);
  const panel=page.locator('.workflow-progress');
  await panel.scrollIntoViewIfNeeded();
  const m=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,w:r.width,right:r.right,scroll:document.documentElement.scrollWidth}});
  assert.equal(m.scroll,width);assert.ok(m.x>=0&&m.right<=width+1);
  if([390,768,1440].includes(width))await page.screenshot({path:output+'/live-'+width+'.png',animations:'disabled'});
  const cancel=width===390||width===844;
  const ended=page.waitForResponse(r=>r.url().endsWith('/v1/actions/'+(cancel?'cancel':'confirm')));
  await second.getByRole('button',{name:cancel?'Cancel':'Confirm',exact:true}).focus();
  await page.keyboard.press('Enter');assert.equal((await ended).status(),200);
  await panel.filter({hasText:cancel?'Blocked':'2 of 2 verified'}).waitFor({timeout:10000});
  assert.deepEqual(effects.slice(before),cancel?['first']:['first','second']);
  rows.push({width,height,...m,stream:true,blocked:true,keyboard:true,terminal:cancel?'cancelled':'succeeded'});
  await ctx.close();
 }

 // Delayed real progress response: switching chats must not repaint old data.
 const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 let identity={email:'workflow-fixture@example.test',token:USER_TOKEN};
 let hold=null;
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin!==server.url)return r.abort();
  if(u.pathname==='/v1/auth/refresh')return r.fulfill({json:{access_token:identity.token,expires_in:3600,user:{email:identity.email}}});
  if(u.pathname==='/v1/status'){
   const response=await r.fetch(),data=await response.json();
   return r.fulfill({response,json:{...data,sign_in:{email:true,google:false}}});
  }
  if(hold&&u.pathname.endsWith('/workflows')){
   const gate=hold;hold=null;const response=await r.fetch();gate.arrived();await gate.release;
   try {await r.fulfill({response});}catch{/* navigation may cancel the old request */}
   gate.finished();return;
  }
  return r.continue();
 });
 const page=await ctx.newPage();
 const ready=async()=>{await page.locator('html:not(.composer-controls-loading)').waitFor({timeout:15000});};
 await page.goto(server.url);await ready();
 if(await page.locator('#termsSheet').isVisible()){await page.locator('#termsCheck').check();await page.locator('#termsAccept').click();await page.locator('#termsSheet').waitFor({state:'hidden'});}
 const send=async()=>{await page.locator('#input').fill('Save two fictional records in order.');await page.locator('#send').click();await page.locator('.action-card').nth(1).waitFor({timeout:15000});await page.locator('.workflow-progress').waitFor({timeout:10000});};
 const defer=()=>{let arrived,release,finished;const a=new Promise(r=>arrived=r),b=new Promise(r=>release=r),c=new Promise(r=>finished=r);hold={arrived,release:b,finished};return {a,release,c};};
 await send();
 let gate=defer();
 await page.locator('.workflow-progress').getByRole('button',{name:'Refresh',exact:true}).click();
 await gate.a;
 await page.locator('#newChat').click();
 await page.locator('.workflow-progress').waitFor({state:'detached'});
 gate.release();await gate.c;
 await page.waitForFunction(()=>!document.querySelector('.workflow-progress'));
 assert.equal(await page.locator('.action-card').count(),0);
 console.log('delayed progress after new chat: no stale render');
 await send();
 const oldId=await page.evaluate(()=>JSON.parse(localStorage.getItem('nasrin.conversation:'+encodeURIComponent('workflow-fixture@example.test'))));
 gate=defer();
 await page.locator('.workflow-progress').getByRole('button',{name:'Refresh',exact:true}).click();
 await gate.a;
 const peer=await ctx.newPage();
 // A same-origin static document lets the browser emit a real cross-tab storage event.
 await peer.goto(server.url+'/legal.html');
 identity={email:'other-fixture@example.test',token:otherToken};
 const reloaded=page.waitForEvent('framenavigated',f=>f===page.mainFrame());
 await peer.evaluate(email=>localStorage.setItem('nasrin.account',JSON.stringify({email})),identity.email);
 await reloaded;gate.release();await gate.c;await ready();
 assert.equal(await page.locator('.workflow-progress').count(),0);
 assert.equal(await page.locator('.action-card').count(),0);
 assert.equal((await fetch(server.url+'/v1/conversations/'+oldId+'/workflows',{headers:bearer(otherToken)})).status,404);
 console.log('cross-tab account switch: old cards/progress absent, foreign API 404');
 await ctx.close();
 if(process.env.QA_INTERRUPT_OBSERVATION==='1')assert.ok(interruptedObservations>=5);
 console.log('interrupted observations:',interruptedObservations);
 console.log(JSON.stringify(rows));
}finally{await browser.close();await server.close();}
