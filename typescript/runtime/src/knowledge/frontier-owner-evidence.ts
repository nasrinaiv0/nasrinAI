import {createPublicKey,sign,verify,createHash} from 'node:crypto';
import {verifyHeldoutReport,wilsonInterval} from './heldout-evaluation.js';
import {verifyEvaluationApproval} from '../ai/frontier-controlled.js';

const VERSION='frontier-owner-evidence-v1';
export const EVIDENCE_RETENTION_MS=90*86400000;
const fingerprint=k=>createHash('sha256').update(k.export({format:'der',type:'spki'})).digest('hex');
const ownerId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(v);
const runId=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const exact=(x,fields)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
const keyFor=r=>JSON.stringify([r.kind,r.identity,r.version,r.suiteVersion,r.digest,r.count,r.task,r.tier,r.paidQuick,r.profile,r.timeoutMs,r.deadlineMs]);
export function evidencePublicKey(value){
  try { const key=value?.type==='public'?value:createPublicKey(value); return key.asymmetricKeyType==='ed25519'?key:null; }
  catch {return null;}
}

export function verifyOwnerEvidence({envelope,publicKey,owner,now=Date.now()}){
  try{
    if(!ownerId(owner)||publicKey?.asymmetricKeyType!=='ed25519'
      ||!exact(envelope,['payload','signature'])||typeof envelope.payload!=='string'||Buffer.byteLength(envelope.payload)>14000
      ||typeof envelope.signature!=='string'||envelope.signature.length!==88
      ||!verify(null,Buffer.from(envelope.payload),publicKey,Buffer.from(envelope.signature,'base64'))) return null;
    const p=JSON.parse(envelope.payload);
    if(!exact(p,['version','owner','id','createdAt','reports','budget'])||p.version!==VERSION||p.owner!==owner||!runId(p.id)
      ||!whole(p.createdAt,0,now+30000)||!Array.isArray(p.reports)||!whole(p.reports.length,1,4)) return null;
    const reports=p.reports.map(e=>exact(e,['report','signature'])?verifyHeldoutReport(e,publicKey):null);
    if(reports.some(r=>!r||r.kind==='fixture'||r.at>p.createdAt)) return null;
    if(new Set(reports.map(r=>keyFor(r))).size!==reports.length) return null;
    const b=p.budget;
    if(reports.every(r=>r.kind==='local-deterministic')){
      if(b!==null) return null;
    }else{
      if(!reports.every(r=>r.kind==='provider'&&r.profile.startsWith('direct-text-v2-temp0-tokens-'))
        ||!exact(b,['approvalId','tenantId','calls','maxCalls','reservedMicros','perCallUsdMicros','maxUsdMicros'])
        ||b.approvalId!==p.id||!ownerId(b.tenantId)||!whole(b.maxCalls,1,1600)||!whole(b.calls,1,b.maxCalls)
        ||!whole(b.perCallUsdMicros,1,1000000)||!whole(b.maxUsdMicros,b.maxCalls*b.perCallUsdMicros,100000000)
        ||b.reservedMicros!==b.calls*b.perCallUsdMicros||reports.some(r=>['digest','count','tier','profile','revision','version','timeoutMs','deadlineMs'].some(k=>r[k]!==reports[0][k]))) return null;
    }
    return {id:p.id,createdAt:p.createdAt,reports,budget:b,reportSignatures:p.reports.map(e=>e.signature)};
  }catch{return null;}
}

export function sealOwnerEvidence({owner,id,createdAt=Date.now(),reports,budget=null,privateKey}){
  const payload=JSON.stringify({version:VERSION,owner,id,createdAt,reports,budget});
  const envelope={payload,signature:sign(null,Buffer.from(payload),privateKey).toString('base64')};
  if(!verifyOwnerEvidence({envelope,publicKey:createPublicKey(privateKey),owner,now:createdAt})) throw Error('invalid owner evidence');
  return envelope;
}

export function summarizeOwnerEvidence(bundles){
  const seen=new Set(), runs=[];
  for(const b of bundles){
    b.reports.forEach((r,i)=>{
      if(seen.has(b.reportSignatures[i]))return;
      seen.add(b.reportSignatures[i]);
      const score=r.invalid===0&&r.infra===0?r.passed/r.count:null;
      runs.push({...r,bundleId:b.id,recordedAt:b.createdAt,budget:b.budget,signerFingerprint:b.signerFingerprint,signerStatus:b.signerStatus,score,
        confidence:score!==null&&r.kind==='provider'?wilsonInterval(r.passed,r.count):null,regression:null});
    });
  }
  runs.sort((a,b)=>a.at-b.at||a.bundleId.localeCompare(b.bundleId));
  const previous=new Map();
  for(const r of runs){
    if(r.score===null)continue;
    const k=keyFor(r),p=previous.get(k);
    if(p&&p.at<r.at)r.regression={delta:r.score-p.score,previousRevision:p.revision,previousAt:p.at,previousScore:p.score};
    if(!p||p.at<r.at)previous.set(k,r);
  }
  return runs.reverse();
}

export function createOwnerFrontierStore({store,publicKey,previousPublicKeys=[],revokedFingerprints=[],now=Date.now}){
  const previous=Array.isArray(previousPublicKeys)?previousPublicKeys.slice(0,4).map(evidencePublicKey).filter(Boolean):[];
  const revocationsValid=Array.isArray(revokedFingerprints)&&revokedFingerprints.length<=128&&revokedFingerprints.every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v));
  const revoked=new Set(revocationsValid?revokedFingerprints:[]);
  const trusted=k=>k?.asymmetricKeyType==='ed25519'&&!revoked.has(fingerprint(k));
  const keys=[publicKey,...previous].filter(trusted);
  const configured=revocationsValid&&typeof store?.request==='function'&&trusted(publicKey);
  const select='owner_id,bundle_id,evidence_json';
  return {
    configured,
    async claimAttested({envelope,owner,tenantId,suite,revision}){
      if(!configured||!ownerId(owner))return false;
      const approval=verifyEvaluationApproval({envelope,publicKey,owner,tenantId,suite,revision,now:now()});
      if(!approval)return false;
      const digest=createHash('sha256').update(JSON.stringify(approval)).digest('hex');
      return await store.request('POST','rpc/owner_frontier_claim_attested',{body:{
        p_owner:owner,p_id:approval.id,p_tenant:tenantId,p_digest:digest,p_expires:new Date(approval.expires).toISOString()
      }})===true;
    },
    async save(owner,envelope){
      if(!configured)return 'not_configured';
      const b=verifyOwnerEvidence({envelope,publicKey,owner,now:now()});
      if(!b||b.createdAt<now()-EVIDENCE_RETENTION_MS||b.reports.some(r=>r.at<now()-EVIDENCE_RETENTION_MS||r.kind!=='local-deterministic'))return 'invalid';
      const rows=await store.request('POST','owner_frontier_evidence?on_conflict=owner_id,bundle_id&select=owner_id,bundle_id',{
        body:{owner_id:owner,bundle_id:b.id,evidence_json:JSON.stringify(envelope)},prefer:'resolution=ignore-duplicates,return=representation'});
      if(Array.isArray(rows)&&rows.length===0)return 'duplicate';
      if(!Array.isArray(rows)||rows.length!==1||rows[0].owner_id!==owner||rows[0].bundle_id!==b.id)throw Error('evidence write unverified');
      return 'saved';
    },
    async list(owner){
      if(!configured)return {status:'not_configured',runs:[],bundles:0,rejected:0};
      if(!ownerId(owner))throw Error('invalid owner');
      const rows=await store.request('GET','owner_frontier_evidence?owner_id=eq.'+encodeURIComponent(owner)+'&select='+select+'&order=created_at.desc,bundle_id.desc&limit=50');
      if(!Array.isArray(rows)||rows.length>50)throw Error('invalid evidence source');
      const bundles=[];
      for(const row of rows){
        try{
          if(row.owner_id!==owner||typeof row.evidence_json!=='string'||Buffer.byteLength(row.evidence_json)>18000)continue;
          const envelope=JSON.parse(row.evidence_json);
          for(const key of keys){
            const b=verifyOwnerEvidence({envelope,publicKey:key,owner,now:now()});
            if(!b)continue;
            if(b.id===row.bundle_id&&b.createdAt>=now()-EVIDENCE_RETENTION_MS&&b.reports.every(r=>r.at>=now()-EVIDENCE_RETENTION_MS&&r.kind==='local-deterministic')){
              bundles.push({...b,signerFingerprint:fingerprint(key),signerStatus:fingerprint(key)===fingerprint(publicKey)?'active':'previous'});
            }
            break;
          }
        }catch{/* Do not return invalid evidence or its contents. */}
      }
      return {status:'available',runs:summarizeOwnerEvidence(bundles),bundles:bundles.length,rejected:rows.length-bundles.length,
        signerFingerprint:createHash('sha256').update(publicKey.export({format:'der',type:'spki'})).digest('hex')};
    }
  };
}
