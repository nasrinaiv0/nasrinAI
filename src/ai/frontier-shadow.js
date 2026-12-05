import { createPublicKey } from 'node:crypto';
import { verifyHeldoutReport } from '../knowledge/quality-benchmark.js';

export function readCodingEvidence(raw) {
  if (typeof raw !== 'string' || !raw.trim() || Buffer.byteLength(raw) > 64_000) return null;
  try {
    const value = JSON.parse(raw);
    if (/^[a-f0-9]{40}$/i.test(value?.revision || '') && typeof value.publicKey === 'string'
      && value.publicKey.length <= 2048 && Array.isArray(value.reports) && value.reports.length <= 100) {
      const publicKey = createPublicKey(value.publicKey);
      if (publicKey.asymmetricKeyType === 'ed25519') return { publicKey, revision: value.revision, reports: value.reports };
    }
  } catch { /* Optional operator configuration. */ }
  return null;
}

const routeKey = x => JSON.stringify([x?.provider,x?.model,x?.effort??null]);
const sameRun = (a,b) => ['version','suiteVersion','digest','count','task','tier','paidQuick','profile','revision','kind','timeoutMs','deadlineMs'].every(k=>a[k]===b[k]);
// Conservative Wilson intervals. Nonoverlap is a heuristic, not proof of superiority.
function interval(passed,n) {
  const z=1.96,p=passed/n,d=1+z*z/n;
  const c=(p+z*z/(2*n))/d,h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return [c-h,c+h];
}
export function rankShadow({eligible=[],selected,reports=[],publicKey,task,tier,paidQuick,profile,revision,now=Date.now()}) {
  const abstain = reason => ({recommended:null,reason,mode:'shadow'});
  if(!Array.isArray(eligible)||!Array.isArray(reports)||reports.length>100||!Number.isFinite(now)) return abstain('invalid_input');
  const allowed = new Set(eligible.map(routeKey));
  const current = routeKey(selected);
  if(!allowed.has(current)) return abstain('not_eligible');
  const valid=reports.map(x=>verifyHeldoutReport(x,publicKey)).filter(r=>r&&r.kind==='provider'
    &&r.task===task&&r.tier===tier&&r.paidQuick===paidQuick&&r.profile===profile&&r.revision===revision
    &&r.count>=30&&r.infra===0&&r.invalid===0&&r.at<=now&&now-r.at<=30*86400000
    &&allowed.has(routeKey(r.identity)));
  const bases=valid.filter(r=>routeKey(r.identity)===current);
  if(bases.length!==1) return abstain('no_unique_baseline');
  const base=bases[0], [,upper]=interval(base.passed,base.count);
  const comparable=valid.filter(r=>routeKey(r.identity)!==current&&sameRun(base,r));
  const unique=comparable.filter(r=>comparable.filter(x=>routeKey(x.identity)===routeKey(r.identity)).length===1);
  const better=unique.filter(r=>interval(r.passed,r.count)[0]>upper+0.02)
    .sort((a,b)=>b.passed-a.passed||routeKey(a.identity).localeCompare(routeKey(b.identity)));
  if(!better.length) return abstain('insufficient_evidence');
  return {recommended:better[0].identity,reason:'conservative_interval_margin',mode:'shadow',sampleCount:base.count};
}
