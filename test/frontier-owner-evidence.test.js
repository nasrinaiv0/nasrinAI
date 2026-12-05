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
 const rows=[],claims=new Set(), requests=[];
 const store={request:async(method,path,options)=>{
  requests.push({method,path});
  if(method==='GET')return rows;
  if(path.startsWith('owner_frontier_claims')){
   const key=options.body.owner_id+options.body.approval_id;
   if(claims.has(key))return [];
   claims.add(key);return [options.body];
  }
  const row=options.body;
  if(rows.some(r=>r.bundle_id===row.bundle_id&&r.owner_id===row.owner_id))return [];
  rows.push(row);return [row];
 }};
 const db=evidence.createOwnerFrontierStore({store,publicKey,now:()=>now});
 const e=await bundle();
 assert.equal(await db.save(owner,e),'saved');
 assert.equal(await db.save(owner,e),'duplicate');
 assert.equal(await db.save('owner-b',e),'invalid');
 assert.equal(await db.claim({owner,id:'c'.repeat(32)}),true);
 assert.equal(await db.claim({owner,id:'c'.repeat(32)}),false);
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
