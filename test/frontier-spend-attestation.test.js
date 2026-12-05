import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {digestSuite} from '../src/ai/frontier-controlled.js';
import {verifySpendAttestations} from '../src/ai/frontier-spend-attestation.js';
const approvalKey=generateKeyPairSync('ed25519'), attestor=generateKeyPairSync('ed25519');
const now=Date.now(), owner='owner-a',tenantId='tenant-a',revision='a'.repeat(40);
const suite={version:'v1',task:'reasoning',split:'heldout',cases:[{id:'a',prompt:'2+2',expected:'4'}]};
const approval={version:'frontier-approval-v1',id:'a'.repeat(32),owner,tenantId,revision,expires:now+60000,suiteDigest:digestSuite(suite),tier:'max',level:3,routes:[{provider:'anthropic',model:'pinned-model',effort:'none'}],maxTokens:128,maxCalls:2,maxUsdMicros:220,perCallUsdMicros:100};
const approvalEnvelope={approval,signature:sign(null,Buffer.from(JSON.stringify(approval)),approvalKey.privateKey).toString('base64')};
const record={version:'frontier-spend-observation-v1',approvalDigest:createHash('sha256').update(JSON.stringify(approval)).digest('hex'),provider:'anthropic',scope:'workspace-test',currency:'USD',enforcement:'hard',dedicated:true,observedAt:now-100,expiresAt:now+30000,resetAt:now+600000,limitMicros:1200,billedMicros:1000,pendingMicros:0,maxOvershootMicros:20,sourceDigest:'b'.repeat(64)};
const seal=(r,key=attestor.privateKey)=>{const payload=JSON.stringify(r);return {payload,signature:sign(null,Buffer.from(payload),key).toString('base64')}};
const base={approvalEnvelope,approvalPublicKey:approvalKey.publicKey,attestorPublicKey:attestor.publicKey,owner,tenantId,suite,revision,scopes:{anthropic:'workspace-test'},now};
test('signed independent spend observation must cover the exact approval within its authorized ceiling',()=>{
 assert.equal(verifySpendAttestations({...base,observations:[seal(record)]})?.maxAdditionalMicros,220);
 for(const patch of [{enforcement:'alert'},{scope:'other'},{dedicated:false},{maxOvershootMicros:null},{maxOvershootMicros:21},{pendingMicros:1},{expiresAt:now},{resetAt:now+1000},{observedAt:now-300001},{approvalDigest:'c'.repeat(64)}]){
  assert.equal(verifySpendAttestations({...base,observations:[seal({...record,...patch})]}),null);
 }
 assert.equal(verifySpendAttestations({...base,observations:[seal(record),seal(record)]}),null);
 assert.equal(verifySpendAttestations({...base,attestorPublicKey:approvalKey.publicKey,observations:[seal(record,approvalKey.privateKey)]}),null);
 assert.equal(verifySpendAttestations({...base,observations:[]}),null);
});
