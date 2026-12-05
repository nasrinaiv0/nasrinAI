import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import * as controlled from '../src/ai/frontier-controlled.js';
const keys=generateKeyPairSync('ed25519');
const route={provider:'anthropic',model:'claude-test-pinned',effort:'none'};
const suite={version:'private-v1',task:'reasoning',split:'heldout',cases:[{id:'one',prompt:'Compute 3+4',expected:'7'}]};
const now=Date.parse('2026-12-05T00:00:00Z');
const owner='owner-a', revision='a'.repeat(40);
const make=()=>({version:'frontier-approval-v1',id:'a'.repeat(32),owner,tenantId:'tenant',revision,expires:now+60000,suiteDigest:controlled.digestSuite(suite),tier:'max',level:3,routes:[route],maxTokens:128,maxCalls:2,maxUsdMicros:10000,perCallUsdMicros:5000});
const envelope=a=>({approval:a,signature:sign(null,Buffer.from(JSON.stringify(a)),keys.privateKey).toString('base64')});
test('approval is bound to owner, suite, revision, exact routes and budget',()=>{
 const approval=make(), input={envelope:envelope(approval),publicKey:keys.publicKey,owner,tenantId:'tenant',suite,revision,now};
 assert.ok(controlled.verifyEvaluationApproval(input));
 for(const patch of [{owner:'other'},{tenantId:'other'},{now:now+60001},{revision:'b'.repeat(40)},{suite:{...suite,cases:[{...suite.cases[0],expected:'8'}]}},{envelope:{...input.envelope,approval:{...approval,maxUsdMicros:99999}}}])
  assert.equal(controlled.verifyEvaluationApproval({...input,...patch}),null);
 assert.equal(controlled.verifyEvaluationApproval({...input,envelope:envelope({...approval,maxUsdMicros:4999})}),null);
});
test('no calls without authorization, replay claim or approved eligibility',async()=>{
 let calls=0;
 const base={envelope:envelope(make()),publicKey:keys.publicKey,owner,suite,revision,now,
  mode:"fixture",isolated:true,allowProviderCalls:true,clock:()=>now,quote:async()=>5000,claim:async()=>true,policy:{evaluationSpec:async()=>route},budget:{reserveSpend:async()=>({id:'hold',reservedUsd:.005}),settleSpend:async()=>{}},caller:{tenantId:'tenant',actor:{type:'user',id:owner}},provider:{generate:async()=>{calls++;return {text:'7',reportedModel:route.model,provider:'anthropic',model:route.model,fallback:false,outputTokens:1,reportedUsage:{inputTokens:10,outputTokens:1}};}},privateKey:keys.privateKey};
 for(const patch of [{mode:'provider'},{mode:undefined},{owner:'other'},{allowProviderCalls:false},{isolated:false},{claim:async()=>false},{quote:async()=>null},{policy:{evaluationSpec:async()=>null}}])
  await assert.rejects(controlled.runControlledEvaluation({...base,...patch}));
 assert.equal(calls,0);
 const result=await controlled.runControlledEvaluation(base);
 assert.equal(result.complete,true); assert.equal(result.reports[0].report.kind,"fixture"); assert.equal(result.reports[0].report.passed,1);
 assert.equal(result.reservedMicros,5000);assert.equal(calls,1);
 const denied=await controlled.runControlledEvaluation({...base,budget:{...base.budget,reserveSpend:async()=>{throw Error('limit');}}});
 assert.equal(denied.complete,false); assert.equal(calls,1);
 const wrong=await controlled.runControlledEvaluation({...base,provider:{generate:async()=>({text:'7',reportedModel:'wrong',provider:'anthropic',model:route.model,fallback:false,outputTokens:1,reportedUsage:{inputTokens:10,outputTokens:1}})}});
 assert.equal(wrong.complete,false); assert.equal(wrong.reports[0].report.passed,0);

});

test('existing direct adapter exposes upstream identity only for evaluation',async()=>{
 const {createAnthropicProvider}=await import('../src/ai/anthropic.js');
 const adapter=createAnthropicProvider({apiKey:'test',model:route.model,fetchImpl:async()=>Response.json({model:'different',content:[{type:'text',text:'7'}],usage:{output_tokens:1}})});
 const req={system:'Answer only',messages:[{role:'user',content:'3+4'}],maxTokens:128};
 assert.equal((await adapter.generate(req)).reportedModel,undefined);
 assert.equal((await adapter.generate({...req,evaluationIdentity:true})).reportedModel,'different');
});
test('policy accepts only exact configured direct routes within a paid tier',async()=>{
 const {createPolicy}=await import('../src/ai/policy.js');
 const config={isProduction:false,ai:{routing:{tierRange:{max:[2,3]},levels:{3:[route]},maxTokens:{3:1024}}}};
 const provider={capsOf:()=>({trainsOnData:false}),listModels:async()=>['anthropic:'+route.model]};
 const policy=createPolicy({config,provider,logger:{warn(){},info(){}}});
 assert.deepEqual(await policy.evaluationSpec({route,tier:'max',level:3}),route);
 for(const input of [{route,tier:'max',level:4},{route,tier:'nasrinai',level:3},{route:{...route,model:'unlisted'},tier:'max',level:3}])
  assert.equal(await policy.evaluationSpec(input),null);
 assert.equal(await createPolicy({config:{...config,isProduction:true},provider,logger:{}}).evaluationSpec({route,tier:'max',level:3}),null);
});

test('controlled evaluation exercises real router, adapter and spend ledger with synthetic transport',async()=>{
 const {createRouter}=await import('../src/ai/router.js');
 const {createAnthropicProvider}=await import('../src/ai/anthropic.js');
 const {createPolicy}=await import('../src/ai/policy.js');
 const {createBudget}=await import('../src/ai/budget.js');
 const {createMemoryStore}=await import('../src/store/memory-store.js');
 const logger={info(){},warn(){},error(){}};
 const config={isProduction:false,ai:{tiers:{nasrinai:route},redactExternal:true,routing:{tierRange:{max:[2,3]},levels:{3:[route]},maxTokens:{3:128},budget:{dailyUsd:1,weeklyUsd:1,monthlyUsd:1,maxRequestUsd:.005}}}};
 const requests=[];
 const direct=createAnthropicProvider({apiKey:'test',model:route.model,fetchImpl:async(url,init)=>{
  requests.push({url,body:init.body?JSON.parse(init.body):null});
  if(url.includes('/models'))return Response.json({data:[{id:route.model}]});
  return Response.json({model:route.model,content:[{type:'text',text:'7'}],usage:{input_tokens:12,output_tokens:1}});
 }});
 const provider=createRouter({providers:{anthropic:direct},config,logger});
 const policy=createPolicy({config,provider,logger});
 const store=createMemoryStore();
 const budget=createBudget({store,config,logger});
 const result=await controlled.runControlledEvaluation({envelope:envelope(make()),publicKey:keys.publicKey,owner,suite,revision,now,clock:()=>now,mode:"fixture",isolated:true,allowProviderCalls:true,quote:async()=>5000,claim:async()=>true,policy,budget,caller:{tenantId:'tenant',actor:{type:'user',id:owner}},provider,privateKey:keys.privateKey});
 assert.equal(result.complete,true); assert.equal(result.reports[0].report.kind,"fixture");
 assert.equal(result.reports[0].report.passed,1);
 const sent=requests.filter(r=>r.body);
 assert.equal(sent.length,1);
 assert.equal(sent[0].body.max_tokens,128);
 assert.equal(sent[0].body.temperature,0);
 assert.equal(sent[0].body.thinking,undefined);
 assert.equal(sent[0].body.messages.length,1);
 assert.equal(sent[0].body.messages[0].content,suite.cases[0].prompt);
});
