import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeProvider } from '../src/ai/fake.js';
import { buildTestApp, serve, bearer, postJson, USER_TOKEN } from './helpers.js';

test('chat proposals become ordered durable workflow steps; each requires its own approval',async()=>{
 const effects=[];
 const tool={name:'save_fixture',description:'Save fixture',risk:'write',who:['user'],
  parameters:{properties:{text:{type:'string'}},required:['text']},
  run:({text})=>{effects.push(text);return {ok:true};}};
 const provider=createFakeProvider({models:['gpt-6-luna'],reply:req=>req.messages.at(-1).role==='tool'?'Please confirm the actions.':{text:'',toolCalls:[
  {id:'a',name:'save_fixture',arguments:'{"text":"first"}'},
  {id:'b',name:'save_fixture',arguments:'{"text":"second"}'}]}});
 const built=buildTestApp({provider,extraTools:[tool],env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
 const server=await serve(built.app);
 const act=(path,token)=>postJson(server.url+'/v1/actions/'+path,{token},bearer(USER_TOKEN));
 try {
  const reply=await (await postJson(server.url+'/v1/chat',{message:'Save two fictional records in order.'},bearer(USER_TOKEN))).json();
  assert.equal(reply.pending_actions?.length,2);
  assert.equal(effects.length,0);
  const [first,second]=reply.pending_actions;
  const progress=async()=> (await (await fetch(server.url+'/v1/conversations/'+reply.conversation_id+'/workflows',{headers:bearer(USER_TOKEN)})).json()).workflows[0];
  assert.equal((await progress()).status,'pending');
  assert.equal((await act('confirm',second.token)).status,409);
  const race=await Promise.all([act('confirm',first.token),act('confirm',first.token)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  assert.deepEqual(effects,['first']);
  assert.equal((await progress()).steps[0].state,'succeeded');
  assert.equal((await act('confirm',second.token)).status,200);
  assert.deepEqual(effects,['first','second']);
  assert.equal((await progress()).status,'succeeded');
 }finally{await server.close();}
});

test('cancelled workflow stays blocked and foreign users cannot approve its steps',async()=>{
 const effects=[];
 const tool={name:'save_fixture',description:'Save fixture',risk:'write',who:['user'],
  parameters:{properties:{text:{type:'string'}},required:['text']},
  run:({text})=>{effects.push(text);return {ok:true};}};
 const provider=createFakeProvider({models:['gpt-6-luna'],reply:req=>req.messages.at(-1).role==='tool'?'Please confirm.':{text:'',toolCalls:[
  {id:'a',name:'save_fixture',arguments:'{"text":"first"}'},
  {id:'b',name:'save_fixture',arguments:'{"text":"second"}'}]}});
 const other='other.user.token';
 const built=buildTestApp({provider,extraTools:[tool],verifyUser:async t=>t===USER_TOKEN?{id:'user-1'}:t===other?{id:'user-2'}:null,
  env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
 const server=await serve(built.app);
 const act=(path,token,auth=USER_TOKEN)=>postJson(server.url+'/v1/actions/'+path,{token},bearer(auth));
 try {
  const reply=await (await postJson(server.url+'/v1/chat',{message:'Save two fictional records in order.'},bearer(USER_TOKEN))).json();
  const [first,second]=reply.pending_actions;
  assert.equal((await act('confirm',first.token,other)).status,404);
  assert.equal((await act('cancel',first.token)).status,200);
  assert.equal((await act('confirm',first.token)).status,409);
  assert.equal((await act('confirm',second.token)).status,409);
  assert.equal(effects.length,0);
  const progress=await (await fetch(server.url+'/v1/conversations/'+reply.conversation_id+'/workflows',{headers:bearer(USER_TOKEN)})).json();
  assert.equal(progress.workflows[0].status,'blocked');
 }finally{await server.close();}
});

test('next approval reconciles durable predecessor evidence after interrupted observation',async()=>{
 const effects=[];
 const tool={name:'save_fixture',description:'Save fixture',risk:'write',who:['user'],
  parameters:{properties:{text:{type:'string'}},required:['text']},
  run:({text})=>{effects.push(text);return {ok:true};}};
 const provider=createFakeProvider({models:['gpt-6-luna'],reply:req=>req.messages.at(-1).role==='tool'?'Please confirm.':{text:'',toolCalls:[
  {id:'a',name:'save_fixture',arguments:'{"text":"first"}'},
  {id:'b',name:'save_fixture',arguments:'{"text":"second"}'}]}});
 const built=buildTestApp({provider,extraTools:[tool],env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
 const server=await serve(built.app);
 const act=(path,token)=>postJson(server.url+'/v1/actions/'+path,{token},bearer(USER_TOKEN));
 try {
  const reply=await (await postJson(server.url+'/v1/chat',{message:'Save two fictional records in order.'},bearer(USER_TOKEN))).json();
  const [first,second]=reply.pending_actions;
  const step=built.store.workflowStep.bind(built.store);
  built.store.workflowStep=async args=>{if(args.op==='observe')throw Error('fixture interruption');return step(args);};
  assert.equal((await act('confirm',first.token)).status,200);
  assert.deepEqual(effects,['first']);
  built.store.workflowStep=step;
  const snapshot=await (await fetch(server.url+'/v1/conversations/'+reply.conversation_id+'/workflows',{headers:bearer(USER_TOKEN)})).json();
  assert.deepEqual(snapshot.workflows[0].steps.map(s=>s.state),['succeeded','pending']);
  assert.deepEqual(effects,['first']);
  // Interrupt observation of the last step too. A read must show completion
  // without another approval or tool execution.
  built.store.workflowStep=async args=>{if(args.op==='observe' && args.ordinal===2)throw Error('fixture interruption');return step(args);};
  assert.equal((await act('confirm',second.token)).status,200);
  built.store.workflowStep=step;
  assert.deepEqual(effects,['first','second']);
  const progress=await (await fetch(server.url+'/v1/conversations/'+reply.conversation_id+'/workflows',{headers:bearer(USER_TOKEN)})).json();
  assert.equal(progress.workflows[0].status,'succeeded');
 }finally{await server.close();}
});

test('workflow persistence failure emits no executable card',async()=>{
 let effects=0;
 const tool={name:'save_fixture',description:'Save fixture',risk:'write',who:['user'],
  parameters:{properties:{text:{type:'string'}},required:['text']},run:()=>{effects++;return {ok:true};}};
 const provider=createFakeProvider({models:['gpt-6-luna'],reply:req=>req.messages.at(-1).role==='tool'?'No action was run.':{text:'',toolCalls:[
  {id:'a',name:'save_fixture',arguments:'{"text":"first"}'}]}});
 const built=buildTestApp({provider,extraTools:[tool],env:{ROUTING:'smart',OPENAI_API_KEY:'sk-test-'+'k'.repeat(30)}});
 built.store.createWorkflowPlan=async()=>{throw Error('fixture storage unavailable');};
 const server=await serve(built.app);
 try {
  const reply=await (await postJson(server.url+'/v1/chat',{message:'Save a fictional record.'},bearer(USER_TOKEN))).json();
  assert.equal(reply.pending_action,undefined);
  assert.equal(reply.pending_actions,undefined);
  assert.equal(effects,0);
 }finally{await server.close();}
});
