// Credential-free measurement of the existing deterministic logic tier.
import { stat, realpath } from 'node:fs/promises';
import { join, resolve, relative, isAbsolute, dirname, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import {runLocal} from './frontier-local-core.js';

const [manifestArg, outputArg, ...rest]=process.argv.slice(2);
if(!manifestArg||!outputArg||rest.length) throw Error('usage: node scripts/eval/run-frontier-local.js <private-manifest.json> <new-output-directory>');
const root=await realpath(execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim());
const manifestPath=await realpath(manifestArg);
const outputPath=join(await realpath(dirname(resolve(outputArg))),basename(resolve(outputArg)));
const outside=p=>{const r=relative(root,p);return r==='..'||r.startsWith('../')||isAbsolute(r);};
if(!outside(manifestPath)||!outside(outputPath)) throw Error('keep private manifests and reports outside the repository');
const info=await stat(manifestPath);
if(!info.isFile()||info.size>512000) throw Error('invalid manifest file');
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(execFileSync('git',['diff','HEAD','--','src/ai/logic.js'],{encoding:'utf8'}).trim()) throw Error('local logic source differs from recorded revision');
console.log(JSON.stringify(await runLocal({manifestPath,outputPath,revision})));
