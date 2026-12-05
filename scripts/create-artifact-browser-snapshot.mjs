// Prepare a dedicated browser snapshot for the artifact runtime. Run only in
// an approved non-production environment; never modify project env variables.
import { Sandbox } from '@vercel/sandbox';
import { getSandboxCredentials, installAgentBrowserInVercelSandbox } from '@agent-browser/sandbox/vercel';
import { readFile } from 'node:fs/promises';
const creds=getSandboxCredentials();
if(!creds.token)throw Error('Set Vercel sandbox credentials using approved secret management.');
const root='/vercel/sandbox/artifact-runtime';
const sandbox=await Sandbox.create({...creds,runtime:'node24',timeout:900000,networkPolicy:{allow:['registry.npmjs.org','github.com','*.githubusercontent.com','storage.googleapis.com','*.amazonaws.com','cdn.playwright.dev','*.playwright.dev']}});
try{
  // The existing browser installer uses system packages and may require other
  // approved registry domains on a given image; never open production networking.
  await installAgentBrowserInVercelSandbox(sandbox);
  await sandbox.writeFiles(await Promise.all(['package.json','package-lock.json','render.mjs'].map(async name=>({path:root+'/'+name,content:await readFile(new URL('./artifact-runtime/'+name,import.meta.url))}))));
  for(const [cmd,args] of [['npm',['ci','--ignore-scripts','--no-audit','--no-fund']],['npm',['audit','--omit=dev','--audit-level=high']]]){
    const r=await sandbox.runCommand({cmd,args,cwd:root});
    if(r.exitCode!==0)throw Error('Artifact runtime install/audit failed.');
  }
  const {snapshotId}=await sandbox.snapshot();
  console.log('ARTIFACT_BROWSER_SNAPSHOT_ID='+snapshotId);
}finally{try{await sandbox.stop();}catch{}}
