import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import * as bench from '../src/knowledge/quality-benchmark.js';
import * as shadow from '../src/ai/frontier-shadow.js';

const keys = generateKeyPairSync('ed25519');
const now = Date.parse('2026-12-05T00:00:00Z');
const tasks = Array.from({length:30}, (_,i)=>({id:'case-'+i,prompt:'Compute '+i+' + 1',expected:String(i+1)}));
const suite = {version:'internal-v1',task:'reasoning',split:'heldout',cases:tasks};
const context = {tier:'max',paidQuick:false,profile:'text-350-v1',revision:'a'.repeat(40),now};
const identity = model=>({provider:'openai',model,effort:'low'});
async function run(model, correct) {
  return bench.runHeldoutEvaluation({suite,...context,kind:"provider",identity:identity(model),runCandidate:async ({prompt})=>({answer:correct?String(Number(prompt.match(/\d+/)[0])+1):'wrong',identity:identity(model)}),privateKey:keys.privateKey});
}
test('held-out grader sends no keys or rubric and repairs malformed output only once', async()=>{
  let calls=0;
  const envelope=await bench.runHeldoutEvaluation({suite:{...suite,cases:tasks.slice(0,1)},...context,identity:identity('a'),privateKey:keys.privateKey,runCandidate:async input=>{
    assert.deepEqual(Object.keys(input).sort(),['attempt','prompt','signal']);
    assert.equal(input.prompt,tasks[0].prompt); calls++; return calls===1?'':'1';
  }});
  assert.equal(calls,2); assert.equal(envelope.report.passed,1); assert.equal(envelope.report.repairs,1);
  assert.equal(JSON.stringify(envelope).includes(tasks[0].prompt),false);
});
test('signed comparable evidence can recommend but not dispatch',async()=>{
  const a=await run('a',false),b=await run('b',true);
  const input={eligible:[identity('a'),identity('b')],selected:identity('a'),reports:[a,b],publicKey:keys.publicKey,task:'reasoning',tier:'max',paidQuick:false,profile:context.profile,revision:context.revision,now};
  assert.equal(shadow.rankShadow(input).recommended.model,'b');
  assert.equal(shadow.rankShadow({...input,eligible:[identity('a')]}).recommended,null);
  assert.equal(shadow.rankShadow({...input,reports:[a,{...b,report:{...b.report,passed:29}}]}).recommended,null);
  assert.equal(shadow.rankShadow({...input,now:now+31*86400000}).recommended,null);
  assert.equal(shadow.rankShadow({...input,profile:'different'}).recommended,null);
});

test('timeout stops evaluation without dispatching overlapping candidates',async()=>{
  let calls=0;
  const e=await bench.runHeldoutEvaluation({suite:{...suite,cases:tasks.slice(0,2)},...context,identity:identity('a'),privateKey:keys.privateKey,timeoutMs:20,runCandidate:()=>{calls++;return new Promise(()=>{});}});
  assert.equal(calls,1);
  assert.equal(e.report.infra,2);
  assert.equal(e.report.passed,0);
});
test('incorrect nonempty answer is graded once with no correctness feedback',async()=>{
  let calls=0;
  const e=await bench.runHeldoutEvaluation({suite:{...suite,cases:tasks.slice(0,1)},...context,identity:identity('a'),privateKey:keys.privateKey,runCandidate:async()=>{calls++;return 'wrong';}});
  assert.equal(calls,1);
  assert.equal(e.report.passed,0);
  assert.equal(e.report.repairs,0);
});
test('duplicate case prompts fail before executor is invoked',async()=>{
  await assert.rejects(bench.runHeldoutEvaluation({suite:{...suite,cases:[tasks[0],{...tasks[0],id:'duplicate'}]},...context,identity:identity('a'),privateKey:keys.privateKey,runCandidate:async()=>assert.fail('called')}),/duplicate heldout/);
});

test('fixture and local deterministic scores cannot influence provider routing',async()=>{
  const a=await run('a',false);
  const b=await bench.runHeldoutEvaluation({suite,...context,kind:'local-deterministic',identity:identity('b'),privateKey:keys.privateKey,runCandidate:async ({prompt})=>String(Number(prompt.match(/\d+/)[0])+1)});
  const input={eligible:[identity('a'),identity('b')],selected:identity('a'),reports:[a,b],publicKey:keys.publicKey,task:'reasoning',tier:'max',paidQuick:false,profile:context.profile,revision:context.revision,now};
  assert.equal(shadow.rankShadow(input).recommended,null);
  const provider=await run('b',true);
  assert.equal(shadow.rankShadow({...input,reports:[a,provider,provider]}).recommended,null);
});
test('lab includes measured local evidence but excludes fixture and tampered records',async()=>{
  const { renderFrontierLab }=await import('../scripts/eval/frontier-lab.js');
  const local=await bench.runHeldoutEvaluation({suite,...context,kind:'local-deterministic',identity:identity('local-math'),privateKey:keys.privateKey,runCandidate:async ({prompt})=>String(Number(prompt.match(/\d+/)[0])+1)});
  const fixture=await bench.runHeldoutEvaluation({suite,...context,identity:identity('fixture-only'),privateKey:keys.privateKey,runCandidate:async()=> 'wrong'});
  const bad={...local,report:{...local.report,identity:identity('tampered')}};
  const html=renderFrontierLab({reports:[local,fixture,bad],publicKey:keys.publicKey});
  assert.match(html,/local-math/);
  assert.match(html,/30\/30/);
  assert.doesNotMatch(html,/fixture-only|tampered|Compute 0/);
  assert.match(renderFrontierLab({reports:[],publicKey:keys.publicKey}),/No verified measurements/);
});

test('provider fallback or missing executed identity is not credited to requested model',async()=>{
  for(const answer of ['1',{answer:'1',identity:identity('different')}]) {
    const e=await bench.runHeldoutEvaluation({suite:{...suite,cases:tasks.slice(0,1)},...context,kind:'provider',identity:identity('a'),privateKey:keys.privateKey,runCandidate:async()=>answer});
    assert.equal(e.report.passed,0);
    assert.equal(e.report.infra,1);
  }
});
