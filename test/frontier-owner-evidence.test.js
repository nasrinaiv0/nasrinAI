import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {runHeldoutEvaluation} from '../src/knowledge/heldout-evaluation.js';
import {answerWithLogic} from '../src/ai/logic.js';
import * as evidence from '../src/knowledge/frontier-owner-evidence.js';

const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const now=Date.now(),owner='owner-a',revision='a'.repeat(40);
const suite={version:'internal-math-v1',task:'reasoning',split:'heldout',cases:[{id:'one',prompt:'Calculate 4 + 9',expected:'4 + 9 = 13'}]};
async function bundle({at=now-100,id='a'.repeat(32),kind='local-deterministic',who=owner}={}){
 const report=await runHeldoutEvaluation({suite,identity:{provider:'local',model:'logic',effort:null},tier:'local',paidQuick:false,profile:'logic-v1',revision,now:at,kind,privateKey,runCandidate:async ({prompt})=>answerWithLogic(prompt)?.text});
 return evidence.sealOwnerEvidence({owner:who,id,createdAt:at,reports:[report],budget:null,privateKey});
}
test('signed evidence binds exact owner and refuses altered or fixture data',async()=>{
 const e=await bundle();
 assert.equal(evidence.verifyOwnerEvidence({envelope:e,publicKey,owner,now}).reports[0].passed,1);
 assert.equal(evidence.verifyOwnerEvidence({envelope:e,publicKey,owner:'owner-b',now}),null);
 assert.equal(evidence.verifyOwnerEvidence({envelope:{...e,payload:e.payload.replace('owner-a','owner-b')},publicKey,owner:'owner-b',now}),null);
 await assert.rejects(bundle({kind:'fixture'}));
});
test('persistent storage is owner-filtered, rejects replay and verifies every read',async()=>{
 const rows=[], requests=[];
 const store={request:async(method,path,options)=>{
  requests.push({method,path});
  if(method==='GET')return rows;
  const row=options.body;
  if(rows.some(r=>r.bundle_id===row.bundle_id&&r.owner_id===row.owner_id))return [];
  rows.push(row);return [row];
 }};
 const db=evidence.createOwnerFrontierStore({store,publicKey,now:()=>now});
 const e=await bundle();
 assert.equal(await db.save(owner,e),'saved');
 assert.equal(await db.save(owner,e),'duplicate');
 assert.equal(await db.save('owner-b',e),'invalid');
 const other=await bundle({who:'owner-b',id:'b'.repeat(32)});
 await db.save('owner-b',other);
 const next=await bundle({id:'d'.repeat(32),at:now-50});
 await db.save(owner,next);
 const data=await db.list(owner);
 assert.equal(data.runs.length,2);
 assert.equal(data.runs[0].score,1);
 assert.equal(data.runs[0].confidence,null);
 assert.equal(data.runs[0].regression.delta,0);
 assert.match(requests.at(-1).path,/owner_id=eq.owner-a/);
 assert.equal((await evidence.createOwnerFrontierStore({store}).list(owner)).status,'not_configured');
});

test('rotation permits historical reads but refuses retired signer imports and expired evidence',async()=>{
 const retired=await bundle();
 const next=generateKeyPairSync('ed25519');
 const rows=[{owner_id:owner,bundle_id:'a'.repeat(32),evidence_json:JSON.stringify(retired)}];
 const store={request:async(method)=>{if(method==='GET')return rows;assert.fail('must not persist retired evidence');}};
 const db=evidence.createOwnerFrontierStore({store,publicKey:next.publicKey,previousPublicKeys:[publicKey],now:()=>now});
 assert.equal(await db.save(owner,retired),'invalid');
 const list=await db.list(owner);
 assert.equal(list.runs.length,1);
 assert.equal(list.runs[0].signerStatus,'previous');
 assert.equal((await evidence.createOwnerFrontierStore({store,publicKey:next.publicKey,previousPublicKeys:[publicKey],now:()=>now+91*86400000}).list(owner)).runs.length,0);
});
test('provider reports cannot enter owner evidence before execution and cost attestation is available',async()=>{
 const report=await runHeldoutEvaluation({suite,identity:{provider:'anthropic',model:'example',effort:'none'},tier:'max',paidQuick:false,profile:'direct-text-v2-temp0-tokens-128-level-3',revision,now,kind:'provider',privateKey,runCandidate:async()=>({answer:suite.cases[0].expected,identity:{provider:'anthropic',model:'example',effort:'none'}})});
 const e=evidence.sealOwnerEvidence({owner,id:'e'.repeat(32),reports:[report],budget:{approvalId:'e'.repeat(32),tenantId:'tenant',calls:1,maxCalls:2,perCallUsdMicros:100,maxUsdMicros:200,reservedMicros:100},privateKey});
 const db=evidence.createOwnerFrontierStore({publicKey,now:()=>now,store:{request:async()=>assert.fail('unattested evidence reached storage')}});
 assert.equal(await db.save(owner,e),'invalid');
});

test('attested claim verifies signed approval before calling atomic RPC',async()=>{
 const {sign}=await import('node:crypto');
 const {digestSuite}=await import('../src/ai/frontier-controlled.js');
 const approval={version:'frontier-approval-v1',id:'f'.repeat(32),owner,tenantId:'tenant',revision,expires:now+60000,suiteDigest:digestSuite(suite),tier:'max',level:3,routes:[{provider:'anthropic',model:'pinned-model',effort:'none'}],maxTokens:128,maxCalls:2,maxUsdMicros:200,perCallUsdMicros:100};
 const envelope={approval,signature:sign(null,Buffer.from(JSON.stringify(approval)),privateKey).toString('base64')};
 let calls=0;
 const db=evidence.createOwnerFrontierStore({publicKey,now:()=>now,store:{request:async(method,path,{body})=>{
  calls++;assert.equal(path,'rpc/owner_frontier_claim_attested');assert.equal(body.p_owner,owner);assert.equal(body.p_tenant,'tenant');assert.match(body.p_digest,/^[a-f0-9]{64}$/);return calls===1;
 }}});
 assert.equal(await db.claimAttested({envelope,owner,tenantId:'other',suite,revision}),false);
 assert.equal(await db.claimAttested({envelope,owner,tenantId:'tenant',suite,revision}),true);
 assert.equal(await db.claimAttested({envelope,owner,tenantId:'tenant',suite,revision}),false);
 assert.equal(calls,2);
});

test('revoked active and historical signer fingerprints fail closed',async()=>{
 const {createHash}=await import('node:crypto');
 const revoked=createHash('sha256').update(publicKey.export({format:'der',type:'spki'})).digest('hex');
 const e=await bundle();
 const row={owner_id:owner,bundle_id:'a'.repeat(32),evidence_json:JSON.stringify(e)};
 const store={request:async(method)=>{if(method==='GET')return [row];assert.fail('revoked signer reached write');}};
 const active=evidence.createOwnerFrontierStore({store,publicKey,revokedFingerprints:[revoked],now:()=>now});
 assert.equal(await active.save(owner,e),'not_configured');
 assert.equal((await active.list(owner)).runs.length,0);
 const next=generateKeyPairSync('ed25519');
 const history=evidence.createOwnerFrontierStore({store,publicKey:next.publicKey,previousPublicKeys:[publicKey],revokedFingerprints:[revoked],now:()=>now});
 assert.equal((await history.list(owner)).runs.length,0);
});
