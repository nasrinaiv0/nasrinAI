import { verify } from 'node:crypto';
import { prepareHeldoutSuite,runHeldoutEvaluation } from '../knowledge/heldout-evaluation.js';
import { isReasoningModel } from './openai.js';
import { redactForProvider } from './redact.js';

const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9._:-]{1,180}$/.test(v);
const fields=(x,keys)=>x&&typeof x==='object'&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const exact=(a,b)=>a?.provider===b?.provider&&a?.model===b?.model&&a?.effort===b?.effort;
export const digestSuite=suite=>prepareHeldoutSuite(suite).digest;
export function isDirectEvaluationRoute(r){
  return fields(r,['provider','model','effort'])&&id(r.model)&&r.effort==='none'
    &&(r.provider==='anthropic'||(r.provider==='openai'&&!isReasoningModel(r.model)));
}
export function verifyEvaluationApproval({envelope,publicKey,owner,tenantId,suite,revision,now=Date.now()}){
  try{
    const a=envelope?.approval;
    if(!fields(a,'version id owner tenantId revision expires suiteDigest tier level routes maxTokens maxCalls maxUsdMicros perCallUsdMicros'.split(' '))
      ||a.version!=='frontier-approval-v1'||!id(owner)||a.owner!==owner||!id(tenantId)||a.tenantId!==tenantId||!/^([a-f0-9]{32})$/.test(a.id)
      ||typeof revision!=='string'||!/^[a-f0-9]{40}$/.test(revision)||a.revision!==revision
      ||!whole(a.expires,now+1,now+900000)||!['max','ultra'].includes(a.tier)||!whole(a.level,1,5)
      ||!Array.isArray(a.routes)||!whole(a.routes.length,1,4)||!Array.from(a.routes).every(isDirectEvaluationRoute)
      ||new Set(a.routes.map(r=>r.provider+':'+r.model)).size!==a.routes.length
      ||!whole(a.maxTokens,32,1024)||!whole(a.maxCalls,1,1600)||a.maxCalls!==suite.cases.length*a.routes.length*2
      ||!whole(a.perCallUsdMicros,1,1000000)||!whole(a.maxUsdMicros,a.maxCalls*a.perCallUsdMicros,100000000)
      ||a.suiteDigest!==digestSuite(suite)||publicKey?.asymmetricKeyType!=='ed25519'
      ||typeof envelope.signature!=='string'||envelope.signature.length!==88
      ||!verify(null,Buffer.from(JSON.stringify(a)),publicKey,Buffer.from(envelope.signature,'base64'))) return null;
    return structuredClone(a);
  }catch{return null;}
}

// Trusted isolated operator harness only; no web endpoint dispatches this.
const SYSTEM='Return only the requested answer. Do not use tools or external sources.';
export async function runControlledEvaluation({envelope,publicKey,owner,suite,revision,now=Date.now(),
  clock=Date.now,mode="provider",isolated=false,allowProviderCalls=false,claim,quote,policy,budget,caller,provider,privateKey}){
  // Real paid execution stays closed until independently enforced isolation and
  // vendor-side spending attestation are available. Fixtures are never evidence.
  if(mode!=="fixture"||!process.env.NODE_TEST_CONTEXT) throw Error("provider evaluation unavailable");
  suite=structuredClone(suite);
  const a=verifyEvaluationApproval({envelope,publicKey,owner,tenantId:caller?.tenantId,suite,revision,now});
  if(!a||isolated!==true||allowProviderCalls!==true||caller?.actor?.type!=='user'||caller.actor.id!==owner
    ||!caller.tenantId||typeof claim!=='function'||typeof quote!=='function'
    ||typeof budget?.reserveSpend!=='function'||typeof budget?.settleSpend!=='function'
    ||typeof policy?.evaluationSpec!=='function'||typeof provider?.generate!=='function'
    ||privateKey?.asymmetricKeyType!=='ed25519') throw Error('evaluation not authorized');
  const {cases}=prepareHeldoutSuite(suite);
  for(const c of cases) if(redactForProvider(c.prompt)!==c.prompt) throw Error('sensitive suite');
  for(const route of a.routes){
    const verified=await policy.evaluationSpec({route,tier:a.tier,level:a.level,maxTokens:a.maxTokens});
    if(!exact(verified,route)) throw Error('ineligible evaluation route');
    const cap=await quote({route:structuredClone(route),maxTokens:a.maxTokens,
      maxPromptBytes:Math.max(...cases.map(c=>Buffer.byteLength(c.prompt))),system:SYSTEM});
    if(!whole(cap,1,a.perCallUsdMicros)) throw Error('unknown cost ceiling');
  }
  if(clock()>=a.expires||await claim({envelope,owner,tenantId:a.tenantId,suite,revision})!==true) throw Error('approval expired or already claimed');
  let calls=0,reservedMicros=0,halted=false;
  const reports=[];
  for(const route of a.routes){
    if(halted||clock()>=a.expires) break;
    const report=await runHeldoutEvaluation({suite,identity:route,tier:a.tier,paidQuick:false,
      profile:'direct-text-v2-temp0-tokens-'+a.maxTokens+'-level-'+a.level,revision,kind:'fixture',privateKey,now:clock(),
      runCandidate:async ({prompt,signal})=>{
        if(halted||signal.aborted||clock()>=a.expires||calls>=a.maxCalls
          ||reservedMicros+a.perCallUsdMicros>a.maxUsdMicros) throw Error('evaluation stopped');
        calls++; reservedMicros+=a.perCallUsdMicros;
        let hold;
        try{
          hold=await budget.reserveSpend({caller,amountUsd:a.perCallUsdMicros/1e6,maxRequestUsd:a.perCallUsdMicros/1e6});
          if(!hold?.id||Math.round(hold.reservedUsd*1e6)!==a.perCallUsdMicros) throw Error('reservation missing');
          if(signal.aborted||clock()>=a.expires) throw Error('evaluation expired');
          const out=await provider.generate({system:SYSTEM,messages:[{role:'user',content:prompt}],route:{...route},
            maxTokens:a.maxTokens,reasoningEffort:'none',disableFallback:true,evaluationIdentity:true,attachments:[],tools:[],signal,sensitive:true});
          if(signal.aborted||out?.fallback!==false||out.provider!==route.provider
            ||out.reportedModel!==route.model||out.model!==route.model
            ||!whole(out.reportedUsage?.inputTokens,1,1000000)||!whole(out.reportedUsage?.outputTokens,0,a.maxTokens)) throw Error('unverified executed route');
          return ['length','max_tokens'].includes(out.finishReason)?null:out.text;
        }catch{halted=true;throw Error('evaluation attempt failed');}
        finally{
          if(hold?.id){
            try{await budget.settleSpend(hold,a.perCallUsdMicros/1e6);}
            catch{halted=true;throw Error('evaluation settlement failed');}
          }
        }
      }});
    reports.push(report);
    if(report.report.infra>0) halted=true;
  }
  return {approvalId:a.id,owner,calls,reservedMicros,reports,complete:!halted&&reports.length===a.routes.length};
}
