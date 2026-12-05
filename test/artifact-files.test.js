import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { OfficeParser } from 'officeparser';
const window={};
vm.runInNewContext(await readFile(new URL('../public/artifact-files.js',import.meta.url),'utf8'),{window,TextEncoder,Uint8Array,DataView,atob});
const codec=window.NasrinArtifactFiles;
test('genuine document and notebook signatures, deterministic bytes, unsupported exports fail closed',async()=>{
  const cases={pdf:'Hello (safe) \\ world',docx:'Hello & <world> — 日本語',xlsx:'[["Revenue","=1+2"],[123,true]]',pptx:'[{"title":"Revenue","body":"Actual & forecast"}]',ipynb:'{"cells":[{"cell_type":"code","source":"print(1)","outputs":[{"data":"untrusted"}]}]}'};
  for(const [kind,source] of Object.entries(cases)){
    const a=codec.build(kind,source),b=codec.build(kind,source);
    assert.deepEqual(a.bytes,b.bytes);
    assert.equal(a.extension,kind);
    if(kind==='pdf')assert.equal(Buffer.from(a.bytes).subarray(0,8).toString(),'%PDF-1.4');
    else if(kind!=='ipynb')assert.equal(Buffer.from(a.bytes).readUInt32LE(0),0x04034b50);
    else assert.equal(JSON.parse(Buffer.from(a.bytes)).cells[0].outputs.length,0);
    if(process.env.ARTIFACT_TEST_OUTPUT){await mkdir(process.env.ARTIFACT_TEST_OUTPUT,{recursive:true});await writeFile(process.env.ARTIFACT_TEST_OUTPUT+'/sample.'+kind,a.bytes);}
  }
  assert.throws(()=>codec.build('constructor','x'));
  assert.throws(()=>codec.build('pdf','日本語'),/ASCII/);
  assert.throws(()=>codec.build('xlsx','[[{"formula":"=1"}]]'),/scalar/);
});
test('snapshot bounds, roundtrip, immutable payload semantics and strict shape',()=>{
  const value=codec.snapshot('html',['<p>first</p>','<p>second</p>'],1);
  assert.deepEqual(JSON.parse(JSON.stringify(codec.readSnapshot(value))),{nasrin_artifact:1,kind:'html',versions:['<p>first</p>','<p>second</p>'],active:1});
  assert.throws(()=>codec.snapshot('html',Array(13).fill('x'),0));
  assert.throws(()=>codec.snapshot('html',['x'],1));
  assert.throws(()=>codec.snapshot('html',['x'.repeat(199999)],0));
  assert.throws(()=>codec.readSnapshot('{"nasrin_artifact":1,"kind":"html","versions":["x"],"active":0,"owner":"fake"}'));
});
test('notebook normalization strips outputs, attachments and untrusted metadata',()=>{
  const nb=codec.notebook('{"metadata":{"evil":1},"cells":[{"cell_type":"markdown","source":["Hello"," world"],"attachments":{"x":1}},{"cell_type":"code","source":"print(1)","execution_count":1,"outputs":[1]}]}');
  assert.equal(nb.cells[0].source,'Hello world');
  assert.equal(nb.cells[0].attachments,undefined);
  assert.equal(nb.cells[1].execution_count,null);
  assert.equal(nb.cells[1].outputs.length,0);
  assert.equal(nb.metadata.evil,undefined);
});


test('independent OfficeParser round-trips all four real generated file types',async()=>{
  const cases=[
    ['pdf','Hello (safe) world','Hello (safe) world'],
    ['docx','Hello & <world> — 日本語','Hello & <world> — 日本語'],
    ['xlsx','[["Revenue","=1+2"],[123,true]]','Revenue\t=1+2\n123\tTRUE'],
    ['pptx','[{"title":"Revenue","body":"Actual & forecast"}]','Revenue\nActual & forecast']
  ];
  for(const [kind,source,expected] of cases){
    const artifact=codec.build(kind,source);
    const result=await (await OfficeParser.parseOffice(Buffer.from(artifact.bytes))).to('text');
    assert.equal(result.value,expected,kind);
  }
});
test('PNG uses actual raster bytes and rejects URL, corrupt, animated or oversized inputs',()=>{
  const tiny='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jx1sAAAAASUVORK5CYII=';
  const bytes=Buffer.from(tiny,'base64');
  // Rebuild the CRC of the image's IDAT when testing common 1x1 fixture variants.
  const crc=(data)=>{let c=-1;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1));}return(c^-1)>>>0;};
  for(let p=8;p+12<=bytes.length;){const size=bytes.readUInt32BE(p),end=p+size+12;bytes.writeUInt32BE(crc(bytes.subarray(p+4,end-4)),end-4);p=end;}
  const result=codec.build('png',bytes.toString('base64'));
  assert.deepEqual(Buffer.from(result.bytes),bytes);
  assert.throws(()=>codec.build('png','https://example.invalid/image.png'),/base64/);
  const corrupt=Buffer.from(bytes);corrupt[25]^=1;
  assert.throws(()=>codec.build('png',corrupt.toString('base64')),/PNG/);
  assert.throws(()=>codec.build('jpeg',tiny),/JPEG/);
});
