// Credential-free measurement of the existing deterministic logic tier.
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { generateKeyPairSync } from 'node:crypto';
import { join } from 'node:path';
import { answerWithLogic } from '../../src/ai/logic.js';
import { runHeldoutEvaluation } from '../../src/knowledge/quality-benchmark.js';
import { renderFrontierLab } from './frontier-lab.js';

export async function runLocal({manifestPath,outputPath,revision}) {
if(!/^[a-f0-9]{40}$/.test(revision))throw Error('invalid revision');
const info=await stat(manifestPath);
if(!info.isFile()||info.size>512000)throw Error('invalid manifest file');
const { suites }=JSON.parse(await readFile(manifestPath,'utf8'));
if(!Array.isArray(suites)||suites.length<1||suites.length>4) throw Error('expected 1-4 heldout suites');
const prompts=suites.flatMap(s=>Array.isArray(s?.cases)?s.cases.map(c=>c?.prompt?.trim()):[]);
if(new Set(prompts).size!==prompts.length) throw Error('duplicate prompt across suites');
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const reports=[];
for(const suite of suites){
  reports.push(await runHeldoutEvaluation({suite,identity:{provider:'local',model:'deterministic-logic-tier',effort:null},
    tier:'local',paidQuick:false,profile:'local-logic-exact-v1',revision,kind:'local-deterministic',privateKey,
    runCandidate:async ({prompt})=>answerWithLogic(prompt)?.text??null}));
}
await mkdir(outputPath,{mode:0o700});
await writeFile(join(outputPath,'public-key.pem'),publicKey.export({type:'spki',format:'pem'}),{mode:0o600,flag:'wx'});
await writeFile(join(outputPath,'reports.json'),JSON.stringify(reports,null,2),{mode:0o600,flag:'wx'});
await writeFile(join(outputPath,'index.html'),renderFrontierLab({reports,publicKey}),{mode:0o600,flag:'wx'});
return reports.map(({report:r})=>({kind:r.kind,suite:r.suiteVersion,passed:r.passed,count:r.count,infra:r.infra,invalid:r.invalid,repairs:r.repairs}));

}
