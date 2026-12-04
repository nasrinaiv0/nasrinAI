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
const built=buildTestApp({provider,extraTools:[tool],env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
const staticFiles=createStatic(resolve('public'));
const server=await serve(async (req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(req.method==='GET' && !pathname.startsWith('/v1/') && await staticFiles(req,res,pathname)) return;
 return built.app(req,res);
});
const browser=await chromium.launch({args:['--no-sandbox']});
try {
 const reply=await (await postJson(server.url+'/v1/chat',{message:'Save two fictional records in order.'},bearer(USER_TOKEN))).json();
 assert.equal(reply.pending_actions.length,2);
 assert.equal((await postJson(server.url+'/v1/actions/confirm',{token:reply.pending_actions[0].token},bearer(USER_TOKEN))).status,200);
 assert.deepEqual(effects,['first']);
 const rows=[];
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:'dark'});
  const email='workflow-fixture@example.test';
  await ctx.addInitScript(({email,id})=>{
    localStorage.setItem('nasrin.conversation:'+encodeURIComponent(email),JSON.stringify(id));
    localStorage.setItem('nasrin.account',JSON.stringify({email}));
  },{email,id:reply.conversation_id});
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
  page.on('response',r=>{const u=new URL(r.url());if(/\/v1\/(status|auth\/refresh|conversations|legal)/.test(u.pathname))console.error('boundary',u.pathname,r.status());});
  await page.goto(server.url);
  try { await page.locator('.workflow-progress').waitFor({state:'visible',timeout:10000}); }
  catch(e){console.error('diagnostic',await page.evaluate(()=>({account:localStorage.getItem('nasrin.account'),conversationKeys:Object.keys(localStorage).filter(k=>k.startsWith('nasrin.conversation')),title:document.title,text:document.body.innerText.slice(0,650)})));throw e;}
  const panel=page.locator('.workflow-progress').first();
  assert.match(await panel.innerText(),/1 of 2 verified/);
  const measure=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,w:r.width,right:r.right,scroll:document.documentElement.scrollWidth}});
  assert.equal(measure.scroll,width);
  assert.ok(measure.w>0&&measure.x>=0&&measure.right<=width+1);
  const detail=panel.locator('details').first();
  await detail.locator('summary').click();
  assert.equal(await detail.evaluate(e=>e.open),false);
  await detail.locator('summary').click();
  assert.equal(await detail.evaluate(e=>e.open),true);
  const refreshed=page.waitForResponse(r=>r.url().endsWith('/workflows')&&r.status()===200);
  await panel.getByRole('button',{name:'Refresh',exact:true}).click();
  await refreshed;
  await page.locator('.workflow-progress').filter({hasText:'1 of 2 verified'}).waitFor({state:'visible'});
  rows.push({width,height,...measure});
  if([390,768,1440].includes(width))await page.screenshot({path:output+'/workflow-'+width+'.png',animations:'disabled'});
  await ctx.close();
 }
 console.log(JSON.stringify(rows));
}finally{await browser.close();await server.close();}
