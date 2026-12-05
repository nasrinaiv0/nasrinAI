// Run with PLAYWRIGHT_MODULE pointing to an isolated Playwright installation.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE || 'node_modules/playwright/index.mjs')).href);
import { buildTestApp, serve } from '../test/helpers.js';
import { createFakeProvider } from '../src/ai/fake.js';
import { createSupabaseAuth } from '../src/auth/supabase-auth.js';
import { createApp } from '../src/http/app.js';
import { createStatic } from '../src/http/static.js';
import { PUBLIC_DIR } from '../src/main.js';
import assert from 'node:assert/strict';
const url='https://fixture.supabase.co';
const env={SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',SUPABASE_SECRET_KEY:'sb_secret_fixture',CRON_SECRET:'cron-test-'+'x'.repeat(32)};
const auth=createSupabaseAuth({url,publishableKey:'fixture',fetchImpl:async()=>Response.json({})});
const {app,config,logger}=buildTestApp({env,auth,provider:createFakeProvider({models:['gpt-4o-mini','gpt-5-mini','gpt-5']})});
const staticApp=createApp({config,logger,gateway:{},serveStatic:createStatic(PUBLIC_DIR)});
const server=await serve((req,res)=>req.url.startsWith('/v1/')?app(req,res):staticApp(req,res));
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const output=resolve(process.env.QA_OUTPUT_DIR || '/tmp/nasrinai-responsive-qa');
await mkdir(output,{recursive:true});
const rows=[];
try{
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1024,768],[1440,900],[1280,640],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(server.url+'/')&&!r.request().url().endsWith('/app.js')?r.continue():r.abort());
  const page=await ctx.newPage(); await page.goto(server.url); await page.evaluate(()=>{document.querySelector('#headerSignIn').hidden=false;});
  for(const id of ['signin','settings','history','plans','codePicker','githubSheet','prSheet','termsSheet']){
   // Exercise the shipped DOM and CSS, with app.js blocked to isolate panel geometry from asynchronous application state. No user or provider calls.
   await page.evaluate(id=>{for(const s of document.querySelectorAll('.sheet'))s.hidden=s.id!==id; document.querySelector('#scrim').hidden=false;},id);
   await page.locator('#'+id).waitFor({state:'visible'});
   await page.locator('#'+id).evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{})));});
   const m=await page.locator('#'+id).evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {w:r.width,h:r.height,x:r.x,y:r.y,bottom:r.bottom,scroll:e.scrollWidth,client:e.clientWidth,pad:s.paddingInlineStart};});
   rows.push({width,height,id,...m});
   if(['signin','settings'].includes(id)&&[390,768,1440].includes(width))await page.screenshot({path:output+'/'+id+'-'+width+'.png',animations:'disabled'});
  }
  await ctx.close();
 }
 console.log(JSON.stringify(rows));
 {
  for(const r of rows){assert.ok(r.w>0&&r.h>0&&r.x>=-.5&&r.x+r.w<=r.width+.5&&r.y>=-.5&&r.bottom<=r.height+.5,JSON.stringify(r));}
  const at=(id,w)=>rows.find(r=>r.id===id&&r.width===w).w;
  for(const id of ['signin','settings','history','plans'])assert.ok(at(id,390)<at(id,768)&&at(id,768)<at(id,1440),id);
 }
}finally{await browser.close();await server.close();}
