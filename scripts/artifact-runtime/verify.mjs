// Run with the separately locked artifact runtime installed, no runtime fetches.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const program=fileURLToPath(new URL('./render.mjs',import.meta.url));
const target=new URL('./preview.html',import.meta.url);
const run=(kind,source)=>execFileSync(process.execPath,[program,kind,Buffer.from(source).toString('base64')],{stdio:'pipe',timeout:40000});
try{
  run('tsx','import {useState} from "react"; export default function App(){const [n,setN]=useState(0);return <button onClick={()=>setN(n+1)}>{n}</button>}');
  const react=await readFile(target,'utf8');
  assert.match(react,/Content-Security-Policy/);
  assert.match(react,/blob:/);
  assert.ok(react.length>1000);
  run('mermaid','flowchart TD\nA[Start] --> B[Finish]');
  const diagram=await readFile(target,'utf8');
  assert.match(diagram,/Content-Security-Policy/);
  assert.ok(diagram.length>1000);
  for(const source of ['import fs from "node:fs"; export default ()=>null','export default ()=>import("https://example.invalid/script.js")','export default ()=>require("fs")','export {default} from "./arbitrary.js"']){
    assert.throws(()=>run('tsx',source),/Command failed/);
  }
  console.log('Offline artifact bundle and import boundary verification passed.');
}finally{await rm(target,{force:true})}
