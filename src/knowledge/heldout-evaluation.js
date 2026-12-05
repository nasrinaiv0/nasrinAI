import { createHash, sign, verify } from 'node:crypto';

const VERSION = 'internal-exact-v1';
const id = v => typeof v === 'string' && /^[a-zA-Z0-9._:/-]{1,180}$/.test(v);
const sha = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const int = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
const canonical = v => typeof v === 'string' && v.length<=2000 && v.trim().length>0 ? v.trim() : null;
const key = r => JSON.stringify(r);
const identityValid = x => x && id(x.provider) && id(x.model) && (x.effort===null || id(x.effort));
const contextValid = r => identityValid(r.identity) && id(r.task) && id(r.tier)
  && typeof r.paidQuick==='boolean' && id(r.profile) && typeof r.revision==='string' && /^[a-f0-9]{40}$/.test(r.revision)
  && ['provider','local-deterministic','fixture'].includes(r.kind) && int(r.at,0,8640000000000000)
  && int(r.timeoutMs,10,10000) && int(r.deadlineMs,10,120000);

export function prepareHeldoutSuite(suite) {
  if(!id(suite?.version)||!id(suite.task)||suite.split!=='heldout'||!Array.isArray(suite.cases)
    ||!int(suite.cases.length,1,200)) throw Error('invalid heldout suite');
  const cases=Array.from(suite.cases,c=>{
    if(!id(c?.id)||!canonical(c.prompt)||!canonical(c.expected)) throw Error('invalid heldout case');
    return {id:c.id,prompt:c.prompt,expected:c.expected.trim()};
  });
  if(new Set(cases.map(c=>c.id)).size!==cases.length||new Set(cases.map(c=>c.prompt.trim())).size!==cases.length) throw Error('duplicate heldout case');
  const digest=createHash('sha256').update(JSON.stringify({version:suite.version,task:suite.task,split:suite.split,cases})).digest('hex');
  return {cases,digest};
}

export async function runHeldoutEvaluation({suite,identity,tier,paidQuick,profile,revision,now=Date.now(),kind='fixture',runCandidate,privateKey,timeoutMs=10000,deadlineMs=60000}) {
  const base={version:VERSION,identity:{provider:identity?.provider,model:identity?.model,effort:identity?.effort??null},
    tier,paidQuick,profile,revision,task:suite?.task,kind,at:now,timeoutMs,deadlineMs};
  if(!contextValid(base)||!id(suite?.version)||suite.split!=='heldout'||!Array.isArray(suite.cases)
    || !int(suite.cases.length,1,200)||typeof runCandidate!=='function'||privateKey?.asymmetricKeyType!=='ed25519') throw Error('invalid evaluation configuration');
  const {cases,digest}=prepareHeldoutSuite(suite);
  let passed=0,invalid=0,repairs=0,infra=0;
  const end=performance.now()+deadlineMs;
  // A non-cooperative executor may ignore its signal. Stop issuing calls on
  // deadline, race the wait, and mark the unfinished cases as infrastructure failures.
  casesLoop: for(let index=0;index<cases.length;index++){
    const c=cases[index];
    let answer=null;
    for(let attempt=0;attempt<2;attempt++){
      const remaining=Math.floor(end-performance.now());
      if(remaining<=0){infra+=cases.length-index;break casesLoop;}
      if(attempt) repairs++;
      const controller=new AbortController();
      let timer;
      try {
        const timeout=new Promise((_,reject)=>{
          timer=setTimeout(()=>{controller.abort();reject(Error('timeout'));},Math.min(timeoutMs,remaining));
        });
        const output=await Promise.race([Promise.resolve().then(()=>runCandidate({prompt:c.prompt,attempt,signal:controller.signal})),timeout]);
        if(kind==='provider'&&(!identityValid(output?.identity)||output.identity.provider!==base.identity.provider
          ||output.identity.model!==base.identity.model||output.identity.effort!==base.identity.effort)) throw Error('executed identity mismatch');
        answer=canonical(kind==='provider'?output.answer:output);
        if(controller.signal.aborted) throw Error('timeout');
      } catch {
        answer=null;
        if(controller.signal.aborted){infra+=cases.length-index;break casesLoop;}
        infra++;break;
      } finally {clearTimeout(timer);}
      if(answer!==null) break;
      if(attempt===1) invalid++;
    }
    if(answer===c.expected) passed++;
  }
  const report={...base,suiteVersion:suite.version,digest,count:cases.length,passed,invalid,infra,repairs};
  return {report,signature:sign(null,Buffer.from(key(report)),privateKey).toString('base64')};
}

export function verifyHeldoutReport(envelope,publicKey) {
  try {
    const r=envelope?.report;
    const fields='version identity tier paidQuick profile revision task kind at timeoutMs deadlineMs suiteVersion digest count passed invalid infra repairs'.split(' ');
    if(!r||Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k))
      ||!r.identity||Object.keys(r.identity).length!==3||!Object.hasOwn(r.identity,'provider')
      ||!Object.hasOwn(r.identity,'model')||!Object.hasOwn(r.identity,'effort')) return null;
    if(publicKey?.asymmetricKeyType!=='ed25519'||!r||r.version!==VERSION||!contextValid(r)
      ||!id(r.suiteVersion)||!sha(r.digest)||!int(r.count,1,200)
      ||![r.passed,r.invalid,r.infra,r.repairs].every(v=>int(v,0,r.count))
      ||r.passed+r.invalid+r.infra>r.count
      ||typeof envelope.signature!=='string'||envelope.signature.length!==88
      ||!verify(null,Buffer.from(key(r)),publicKey,Buffer.from(envelope.signature,'base64'))) return null;
    return Object.freeze({...r,identity:Object.freeze({...r.identity})});
  } catch { return null; }
}

// Conservative Wilson intervals. Nonoverlap is a heuristic, not proof of superiority.
export function wilsonInterval(passed,n) {
  const z=1.96,p=passed/n,d=1+z*z/n;
  const c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return [c-h,c+h];
}
