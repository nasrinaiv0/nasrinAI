import {createHash,verify} from 'node:crypto';
import {verifyEvaluationApproval} from './frontier-controlled.js';

// Offline acceptance helper only. A trusted independent observer must obtain
// the control-plane evidence. A valid signature is not proof of vendor behavior.
// This module never unlocks provider execution or performs provider requests.
const hash=v=>createHash('sha256').update(v).digest('hex');
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(f=>Object.hasOwn(x,f));
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const amount=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12;
const time=x=>Number.isSafeInteger(x)&&x>=0;
const scopeId=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,180}$/.test(x);
export function verifySpendAttestations({approvalEnvelope,approvalPublicKey,attestorPublicKey,owner,tenantId,suite,revision,scopes,observations,now=Date.now()}){
 try{
  if(!time(now)||approvalPublicKey?.type!=='public'||attestorPublicKey?.type!=='public'||
    attestorPublicKey.asymmetricKeyType!=='ed25519'||approvalPublicKey.asymmetricKeyType!=='ed25519'||
    hash(approvalPublicKey.export({format:'der',type:'spki'}))===hash(attestorPublicKey.export({format:'der',type:'spki'})))return null;
  const a=verifyEvaluationApproval({envelope:approvalEnvelope,publicKey:approvalPublicKey,owner,tenantId,suite,revision,now});
  if(!a)return null;
  const providers=[...new Set(a.routes.map(r=>r.provider))];
  if(!exact(scopes,providers)||!Array.isArray(observations)||observations.length!==providers.length)return null;
  const digest=hash(JSON.stringify(a)), seen=new Set(), bounds=[];
  let total=0;
  for(const envelope of observations){
   if(!exact(envelope,['payload','signature'])||typeof envelope.payload!=='string'||Buffer.byteLength(envelope.payload)>4000||
     typeof envelope.signature!=='string'||envelope.signature.length!==88||
     !verify(null,Buffer.from(envelope.payload),attestorPublicKey,Buffer.from(envelope.signature,'base64')))return null;
   const r=JSON.parse(envelope.payload);
   if(!exact(r,'version approvalDigest provider scope currency enforcement dedicated observedAt expiresAt resetAt limitMicros billedMicros pendingMicros maxOvershootMicros sourceDigest'.split(' '))||
     r.version!=='frontier-spend-observation-v1'||r.approvalDigest!==digest||!providers.includes(r.provider)||seen.has(r.provider)||
     !scopeId(r.scope)||r.scope!==scopes[r.provider]||r.currency!=='USD'||r.enforcement!=='hard'||r.dedicated!==true||
     ![r.observedAt,r.expiresAt,r.resetAt].every(time)||r.observedAt>now||now-r.observedAt>300000||
     r.expiresAt<=now||r.expiresAt>Math.min(a.expires,r.observedAt+300000)||r.resetAt<=a.expires||
     ![r.limitMicros,r.billedMicros,r.pendingMicros,r.maxOvershootMicros].every(amount)||!sha(r.sourceDigest))return null;
   seen.add(r.provider);
   const required=a.routes.filter(x=>x.provider===r.provider).length*suite.cases.length*2*a.perCallUsdMicros;
   const remaining=r.limitMicros-r.billedMicros;
   if(remaining-r.pendingMicros<required)return null;
   const maximum=remaining+r.maxOvershootMicros;
   total+=maximum;
   if(total>a.maxUsdMicros)return null;
   bounds.push({provider:r.provider,scope:r.scope,maxAdditionalMicros:maximum,expiresAt:r.expiresAt,sourceDigest:r.sourceDigest});
  }
  return {approvalDigest:digest,maxAdditionalMicros:total,bounds,mode:'offline-attestation-only'};
 }catch{return null;}
}
