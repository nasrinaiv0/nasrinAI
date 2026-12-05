// Credential-free measurement of the existing deterministic logic tier.
import { readFile, mkdir, writeFile, stat, realpath } from 'node:fs/promises';
import { generateKeyPairSync } from 'node:crypto';
import { join, resolve, relative, isAbsolute, dirname, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { answerWithLogic } from '../../src/ai/logic.js';
import { runHeldoutEvaluation } from '../../src/knowledge/quality-benchmark.js';
import { renderFrontierLab } from './frontier-lab.js';

const [manifestArg, outputArg, ...rest]=process.argv.slice(2);
if(!manifestArg||!outputArg||rest.length) throw Error('usage: node scripts/eval/run-frontier-local.js <private-manifest.json> <new-output-directory>');
const root=await realpath(execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim());
const manifestPath=await realpath(manifestArg);
const outputPath=join(await realpath(dirname(resolve(outputArg))),basename(resolve(outputArg)));
const outside=p=>{const r=relative(root,p);return r==='..'||r.startsWith('../')||isAbsolute(r);};
if(!outside(manifestPath)||!outside(outputPath)) throw Error('keep private manifests and reports outside the repository');
const info=await stat(manifestPath);
if(!info.isFile()||info.size>512000) throw Error('invalid manifest file');
const { suites }=JSON.parse(await readFile(manifestPath,'utf8'));
if(!Array.isArray(suites)||suites.length<1||suites.length>4) throw Error('expected 1-4 heldout suites');
const prompts=suites.flatMap(s=>Array.isArray(s?.cases)?s.cases.map(c=>c?.prompt?.trim()):[]);
if(new Set(prompts).size!==prompts.length) throw Error('duplicate prompt across suites');
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(execFileSync('git',['diff','HEAD','--','src/ai/logic.js'],{encoding:'utf8'}).trim()) throw Error('local logic source differs from recorded revision');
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
console.log(JSON.stringify(reports.map(({report:r})=>({kind:r.kind,suite:r.suiteVersion,passed:r.passed,count:r.count,infra:r.infra,invalid:r.invalid,repairs:r.repairs}))));
