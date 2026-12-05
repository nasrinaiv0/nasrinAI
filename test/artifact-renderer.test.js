import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createArtifactRenderer } from '../src/artifact-renderer.js';
import { buildTestApp, serve, postJson, bearer, USER_TOKEN } from './helpers.js';
const caller={tenantId:'tenant',actor:{type:'user',id:'user-1'}};
const shot=Buffer.from([255,216,255,217]).toString('base64');
function fixture({allowed=true,fail=false,snapshotId='fixture-snapshot'}={}) {
  const events=[];
  const renderer=createArtifactRenderer({snapshotId,store:{rateHit:async(...args)=>{events.push(['limit',...args]);return {allowed};}},
    createBrowser:async opts=>{events.push(['create',opts]);return {runCommand:async(...args)=>{events.push(['read',...args]);return {exitCode:0,stdout:async()=>shot};},stop:async()=>events.push(['stop'])};},
    command:async(_,args)=>{events.push(['command',args]);if(fail)throw Error('untrusted input');}});
  return {renderer,events};
}
test('isolated renderer denies network, passes source as a single opaque data URL and returns only bounded raster',async()=>{
  const {renderer,events}=fixture();
  const source='<script>fetch("https://example.invalid")</script>';
  const r=await renderer.render(caller,{kind:'html',source});
  assert.deepEqual(r,{mime:'image/jpeg',data:shot,mode:'static',network:'deny-all'});
  assert.equal(events[0][1],'artifact_render:tenant:user-1');
  assert.deepEqual(events.find(e=>e[0]==='create')[1],{snapshotId:'fixture-snapshot',bootstrap:false,timeout:45000,createOptions:{persistent:false,networkPolicy:'deny-all'}});
  const open=events.find(e=>e[0]==='command'&&e[1][0]==='open')[1];
  assert.equal(Buffer.from(open[1].split(',')[1],'base64').toString(),source);
  assert.deepEqual(events.at(-1),['stop']);
});
test('renderer fails closed on missing snapshot, denied rate, invalid caller/source and browser failure',async()=>{
  for(const [options,user,body,status] of [
    [{snapshotId:null},caller,{kind:'html',source:'x'},503],
    [{allowed:false},caller,{kind:'html',source:'x'},429],
    [{}, {tenantId:'tenant',actor:{type:'guest',id:'g'}},{kind:'html',source:'x'},403],
    [{},caller,{kind:'unknown',source:'x'},400],
    [{},caller,{kind:'html',source:'é'.repeat(10001)},400],
    [{fail:true},caller,{kind:'html',source:'x'},503]
  ]){
    const {renderer,events}=fixture(options);
    await assert.rejects(renderer.render(user,body),e=>e.status===status);
    if(options.fail)assert.deepEqual(events.at(-1),['stop']);else assert.equal(events.some(e=>e[0]==='create'),false);
  }
});
test('HTTP render route requires signed-in owner and does not return live HTML',async()=>{
  const calls=[];
  const app=buildTestApp({artifactRenderer:{render:async(caller,body)=>{calls.push([caller.actor.id,body]);return {mime:'image/jpeg',data:shot,mode:'static',network:'deny-all'};}}});
  const srv=await serve(app.app);
  try{
    const guest=(await (await fetch(srv.url+'/v1/guest/sessions',{method:'POST'})).json()).token;
    assert.equal((await postJson(srv.url+'/v1/artifacts/render',{kind:'html',source:'x'},bearer(guest))).status,403);
    assert.equal(calls.length,0);
    const r=await postJson(srv.url+'/v1/artifacts/render',{kind:'html',source:'x'},bearer(USER_TOKEN));
    assert.equal(r.status,200);assert.equal((await r.json()).result.data,shot);
    assert.deepEqual(calls,[['user-1',{kind:'html',source:'x'}]]);
  }finally{await srv.close();}
});


test('remote interaction replay validates coordinates and sends only fixed mouse commands',async()=>{
  const {renderer,events}=fixture();
  const result=await renderer.render(caller,{kind:'html',source:'<button>Click</button>',actions:[{x:20,y:30}]});
  assert.equal(result.mode,'replay');
  assert.deepEqual(events.filter(e=>e[0]==='command'&&e[1][0]==='mouse').map(e=>e[1]),[['mouse','move','20','30'],['mouse','down','left'],['mouse','up','left']]);
  for(const actions of [[{x:960,y:0}],[{x:'1',y:2}],[{x:1,y:2,script:'x'}],Array(5).fill({x:1,y:1})])await assert.rejects(renderer.render(caller,{kind:'html',source:'x',actions}),e=>e.status===400);
});
