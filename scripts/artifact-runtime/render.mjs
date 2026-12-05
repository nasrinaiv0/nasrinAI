// Executed only inside the disposable, network-denied artifact browser sandbox.
// No user modules are installed; only allowlisted React imports are bundled.
import { build } from 'esbuild';
import ts from 'typescript';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const target = path.join(root, 'preview.html');
const approved = new Set(['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom/client']);
const kind = process.argv[2];
const encoded = process.argv[3];
if (!['jsx','tsx','mermaid'].includes(kind) || typeof encoded !== 'string' || encoded.length > 26668) throw Error('Invalid artifact source');
const source = Buffer.from(encoded,'base64').toString('utf8');
if (!source.trim() || Buffer.byteLength(source,'utf8') > 20000) throw Error('Invalid artifact source');
const mermaid = kind === 'mermaid';
if (!mermaid) {
  const ast = ts.createSourceFile('artifact.'+kind,source,ts.ScriptTarget.ESNext,true,kind==='tsx'?ts.ScriptKind.TSX:ts.ScriptKind.JSX);
  if (ast.parseDiagnostics.length) throw Error('Invalid React source');
  function check(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && (!ts.isStringLiteral(node.moduleSpecifier) || !approved.has(node.moduleSpecifier.text))) throw Error('Only approved React imports are supported');
    }
    if (ts.isImportEqualsDeclaration(node) || (ts.isCallExpression(node) && (node.expression.kind===ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression) && node.expression.text==='require')))) throw Error('Dynamic and CommonJS imports are not supported');
    ts.forEachChild(node,check);
  }
  check(ast);
}
const entry = mermaid ?
  "import mermaid from 'mermaid';mermaid.initialize({startOnLoad:false,securityLevel:'strict',maxTextSize:20000,maxEdges:200,flowchart:{htmlLabels:false},suppressErrorRendering:true});const source=new TextDecoder().decode(Uint8Array.from(atob("+JSON.stringify(encoded)+"), c=>c.charCodeAt(0)));mermaid.render('artifact-diagram',source).then(({svg})=>{document.getElementById('root').innerHTML=svg;document.body.dataset.ready='yes';}).catch(()=>{document.getElementById('root').textContent='Diagram could not be rendered';document.body.dataset.ready='error';});" :
  "import React from 'react';import {createRoot} from 'react-dom/client';import Artifact from 'nasrin-user';createRoot(document.getElementById('root')).render(React.createElement(Artifact));document.body.dataset.ready='yes';";
const result = await build({
  stdin:{contents:entry,resolveDir:root,sourcefile:'entry.js',loader:'js'},
  bundle:true,write:false,platform:'browser',format:'iife',target:'es2022',jsx:'automatic',minify:true,
  define:{'process.env.NODE_ENV':'"production"'},
  logLevel:'silent',
  plugins:[{name:'artifact-import-boundary',setup(api){
    api.onResolve({filter:/^nasrin-user$/},()=>({path:'component',namespace:'artifact-user'}));
    api.onLoad({filter:/.*/,namespace:'artifact-user'},()=>({contents:source,loader:kind==='tsx'?'tsx':'jsx',resolveDir:root}));
    api.onResolve({filter:/.*/,namespace:'artifact-user'},async args=>{
      if (!approved.has(args.path)) return {errors:[{text:'Only approved React imports are supported.'}]};
      return api.resolve(args.path,{resolveDir:root,kind:args.kind});
    });
  }}]
});
if(result.outputFiles.length!==1 || result.outputFiles[0].contents.length>12_000_000)throw Error('Artifact bundle exceeds limit');
const js=Buffer.from(result.outputFiles[0].contents).toString('base64');
// Embedded byte-only bundle; no external URL or runtime import. CSP is
// defense-in-depth; the Vercel sandbox network policy is the actual boundary.
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\' blob:;style-src \'unsafe-inline\';img-src data: blob:;font-src data:;connect-src \'none\';object-src \'none\';frame-src \'none\';form-action \'none\';base-uri \'none\'"><style>body{margin:0;padding:24px;color:#182230;background:#fff;font:16px system-ui,sans-serif}svg{max-width:100%;height:auto}</style><div id="root"></div><script>const bytes=Uint8Array.from(atob("'+js+'"),c=>c.charCodeAt(0));const s=document.createElement("script");s.src=URL.createObjectURL(new Blob([bytes],{type:"text/javascript"}));document.head.append(s);</script>';
await writeFile(target,html,{mode:0o600});
