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
try {
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  await ctx.route('**/*',r=>r.request().url().startsWith(server.url+'/')?r.continue():r.abort());
  const page=await ctx.newPage();
  await page.goto(server.url+'/video-studio.html',{waitUntil:'domcontentloaded'});
  await page.locator('body.editor-mode #editPanel').waitFor({state:'visible',timeout:8000});
  const m=await page.evaluate(()=>{const e=document.querySelector('#editPanel'),r=e.getBoundingClientRect();return {w:r.width,x:r.x,scroll:document.documentElement.scrollWidth,cols:getComputedStyle(e).gridTemplateColumns,preview:document.querySelector('#previewFrame').getBoundingClientRect().width,inspectorTop:document.querySelector('#editPanel .editor-inspector').getBoundingClientRect().top,previewBottom:document.querySelector('#previewFrame').getBoundingClientRect().bottom,controls:[...document.querySelectorAll('.editor-tool')].filter(b=>b.getBoundingClientRect().width>0).length}});
  rows.push({width,height,...m});
  if([390,768,1440].includes(width))await page.screenshot({path:output+'/studio-'+width+'.png',animations:'disabled'});
  await ctx.close();
 }
 console.log(JSON.stringify(rows));
 for(const r of rows){assert.equal(r.scroll,r.width);if(r.width>=721&&r.width<=1050){assert.equal(r.cols.split(' ').length,2,'tablet must use two tracks');assert.ok(r.preview>=r.width*.5,'tablet preview must use at least half of viewport');assert.ok(r.inspectorTop>=r.previewBottom-1,'inspector must be below preview');}}
}finally{await browser.close();await server.close();}
