// Fixed evaluator entrypoint. No arbitrary program or shell input.
import fs from 'node:fs';
import net from 'node:net';
import {spawnSync} from 'node:child_process';
import {runLocal} from './frontier-local-core.js';
if(process.pid!==1)throw Error('PID namespace required');
if(process.argv[2]==='--probe'){
 const denied=p=>{try{fs.writeFileSync(p,'probe');return false;}catch{return true;}};
 const hostTcpDenied=await new Promise(resolve=>{
  const s=net.connect(5432,'127.0.0.1');
  s.setTimeout(500);s.on('connect',()=>{s.destroy();resolve(false);});
  s.on('error',()=>resolve(true));s.on('timeout',()=>{s.destroy();resolve(true);});
 });
 fs.writeFileSync('/out/probe','ok');
 console.log(JSON.stringify({pid:process.pid,hostFileDenied:!fs.existsSync('/etc/passwd'),hostProcDenied:!fs.existsSync('/proc/1/status'),rootWriteDenied:denied('/app/probe'),inputWriteDenied:denied('/input/manifest.json'),outputWritable:fs.readFileSync('/out/probe','utf8')==='ok',hostTcpDenied,shellAbsent:spawnSync('/bin/sh',['-c','true']).error?.code==='ENOENT'}));
}else{
 console.log(JSON.stringify(await runLocal({manifestPath:'/input/manifest.json',outputPath:'/out/result',revision:process.argv[2]})));
}
