// Browser-side artifact codecs. No network, eval, external relationships or macros.
(() => {
  'use strict';
  const enc = new TextEncoder();
  const MAX = 200000;
  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const PKG = 'http://schemas.openxmlformats.org/package/2006/';
  const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const P = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const R = OFFICE.slice(0, -1);
  const bad = (message) => { throw new Error(message); };
  const bounded = (s) => {
    if (typeof s !== 'string' || !s.trim() || s.length > MAX) bad('Use non-empty source of at most 200,000 characters.');
    return s;
  };
  const xml = (value) => {
    const s = String(value);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(s)) bad('Source contains characters that cannot be written to XML.');
    return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  };
  const documentXml = (root, ns, inner) => XML + '<' + root + ' xmlns="' + ns + '" xmlns:r="' + R + '">' + inner + '</' + root + '>';
  const relationships = (entries) => documentXml('Relationships', PKG + 'relationships', entries.map(([id, type, target]) => '<Relationship Id="' + id + '" Type="' + OFFICE + type + '" Target="' + target + '"/>').join(''));
  const types = (entries) => documentXml('Types', PKG + 'content-types', '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + entries.map(([name, mime]) => '<Override PartName="/' + name + '" ContentType="' + mime + '"/>').join(''));
  const crc32 = (data) => {
    let c = -1;
    for (const b of data) { c ^= b; for (let j=0;j<8;j++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return (c ^ -1) >>> 0;
  };
  const concat = (parts) => {
    const out = new Uint8Array(parts.reduce((n,b) => n+b.length,0));
    let offset=0; for(const b of parts) { out.set(b,offset);offset+=b.length; } return out;
  };
  // Deterministic, uncompressed ZIP; names are fixed application-owned paths.
  function zip(files) {
    const local=[], central=[]; let offset=0, centralSize=0;
    for (const [name, content] of Object.entries(files)) {
      const n=enc.encode(name), data=enc.encode(content), crc=crc32(data);
      const lh=new Uint8Array(30), l=new DataView(lh.buffer);
      l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(6,0x800,true); l.setUint16(12,33,true);
      l.setUint32(14,crc,true); l.setUint32(18,data.length,true); l.setUint32(22,data.length,true); l.setUint16(26,n.length,true);
      const ch=new Uint8Array(46), c=new DataView(ch.buffer);
      c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x800,true); c.setUint16(14,33,true);
      c.setUint32(16,crc,true); c.setUint32(20,data.length,true); c.setUint32(24,data.length,true); c.setUint16(28,n.length,true); c.setUint32(42,offset,true);
      local.push(lh,n,data); central.push(ch,n); offset+=lh.length+n.length+data.length; centralSize+=ch.length+n.length;
    }
    const end=new Uint8Array(22), e=new DataView(end.buffer), count=Object.keys(files).length;
    e.setUint32(0,0x06054b50,true); e.setUint16(8,count,true); e.setUint16(10,count,true); e.setUint32(12,centralSize,true); e.setUint32(16,offset,true);
    return concat([...local,...central,end]);
  }
  function docx(source) {
    const name='word/document.xml', mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
    if(source.replace(/\r\n?/g,'\n').split('\n').length>4000)bad('Document is limited to 4,000 paragraphs.');
    const paragraphs=source.replace(/\r\n?/g,'\n').split('\n').map(s=>'<w:p><w:r><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r></w:p>').join('');
    return zip({'[Content_Types].xml':types([[name,mime]]),'_rels/.rels':relationships([['rId1','officeDocument',name]]),
      [name]:XML+'<w:document xmlns:w="'+W+'"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>'});
  }
  function parseRows(source) {
    const rows=JSON.parse(source);
    if (!Array.isArray(rows)||!rows.length||rows.length>500||rows.some(r=>!Array.isArray(r)||r.length>32||r.some(v=>v!==null&&!['string','number','boolean'].includes(typeof v)||typeof v==='number'&&!Number.isFinite(v)))) bad('Use a JSON array of 1–500 rows, up to 32 scalar cells per row.');
    return rows;
  }
  function xlsx(source) {
    const rows=parseRows(source);
    const sheet=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{
      const col=j<26?String.fromCharCode(65+j):'A'+String.fromCharCode(65+j-26), addr=col+(i+1);
      if(v===null)return '';
      if(typeof v==='number')return '<c r="'+addr+'"><v>'+v+'</v></c>';
      if(typeof v==='boolean')return '<c r="'+addr+'" t="b"><v>'+(v?1:0)+'</v></c>';
      if(v.length>32767)bad('A spreadsheet cell exceeds 32,767 characters.');
      // Strings remain literal, including =, +, -, @ and formula-like text.
      return '<c r="'+addr+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
    }).join('')+'</row>').join('');
    const wb='xl/workbook.xml', ws='xl/worksheets/sheet1.xml';
    return zip({'[Content_Types].xml':types([[wb,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml'],[ws,'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml']]),
      '_rels/.rels':relationships([['rId1','officeDocument',wb]]),
      [wb]:documentXml('workbook',S,'<sheets><sheet name="Sheet 1" sheetId="1" r:id="rId1"/></sheets>'),
      'xl/_rels/workbook.xml.rels':relationships([['rId1','worksheet','worksheets/sheet1.xml']]),
      [ws]:documentXml('worksheet',S,'<sheetData>'+sheet+'</sheetData>')});
  }
  function pdf(source) {
    // Built-in PDF Helvetica has no Unicode font embedding. Refuse rather than silently corrupt.
    if (/[^\x09\x0A\x0D\x20-\x7E]/.test(source)) bad('Basic PDF export supports printable ASCII only. Use DOCX for Unicode text.');
    const lines=source.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n').flatMap(l=>l.match(/.{1,78}/g)||['']);
    if(lines.length>4000)bad('Basic PDF export is limited to 4,000 lines.');
    const pages=[]; for(let i=0;i<lines.length;i+=48) pages.push(lines.slice(i,i+48));
    const objects=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    const ids=[];
    for(const page of pages){
      const id=objects.length+1, content=id+1; ids.push(id+' 0 R');
      const str='BT /F1 11 Tf 14 TL 48 744 Td '+page.map((line,i)=>(i?'T* ':'')+'('+line.replace(/[\\()]/g,'\\$&')+') Tj').join('\n')+' ET\n';
      objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+content+' 0 R >>','<< /Length '+str.length+' >>\nstream\n'+str+'endstream');
    }
    objects[1]='<< /Type /Pages /Count '+pages.length+' /Kids ['+ids.join(' ')+'] >>';
    let output='%PDF-1.4\n', offsets=[0];
    objects.forEach((s,i)=>{offsets.push(output.length);output+=(i+1)+' 0 obj\n'+s+'\nendobj\n';});
    const xref=output.length;
    output+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
    return enc.encode(output);
  }
  function parseSlides(source) {
    const slides=JSON.parse(source);
    if(!Array.isArray(slides)||!slides.length||slides.length>40||slides.some(s=>!s||typeof s.title!=='string'||typeof s.body!=='string'||s.title.length>100||s.body.length>500)) bad('Provide 1–40 slides with title (100 characters) and body (500 characters).');
    return slides;
  }
  function pptx(source) {
    const slides=parseSlides(source);
    const ns=' xmlns:p="'+P+'" xmlns:a="'+A+'" xmlns:r="'+R+'"';
    const wrap=(root,body)=>XML+'<p:'+root+ns+'>'+body+'</p:'+root+'>';
    const group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
    const tree=(shapes='')=>'<p:cSld><p:spTree>'+group+shapes+'</p:spTree></p:cSld>';
    const colorMap='<p:clrMap accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" bg1="lt1" bg2="lt2" folHlink="folHlink" hlink="hlink" tx1="dk1" tx2="dk2"/>';
    const shape=(id,name,text,y,h,size,bold)=>'<p:sp><p:nvSpPr><p:cNvPr id="'+id+'" name="'+name+'"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="685800" y="'+y+'"/><a:ext cx="10820400" cy="'+h+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="square"><a:normAutofit/></a:bodyPr><a:lstStyle/>'+text.replace(/\r\n?/g,'\n').split('\n').map(t=>'<a:p><a:r><a:rPr lang="en-US" sz="'+size+'" b="'+(bold?1:0)+'"><a:solidFill><a:srgbClr val="182230"/></a:solidFill><a:latin typeface="Arial"/></a:rPr><a:t>'+xml(t)+'</a:t></a:r><a:endParaRPr lang="en-US"/></a:p>').join('')+'</p:txBody></p:sp>';
    const pref='application/vnd.openxmlformats-officedocument.presentationml.';
    const master='ppt/slideMasters/slideMaster1.xml',layout='ppt/slideLayouts/slideLayout1.xml',pres='ppt/presentation.xml',theme='ppt/theme/theme1.xml';
    const entries=[[pres,pref+'presentation.main+xml'],[master,pref+'slideMaster+xml'],[layout,pref+'slideLayout+xml'],[theme,'application/vnd.openxmlformats-officedocument.theme+xml']];
    const colors={dk1:'182230',lt1:'FFFFFF',dk2:'344054',lt2:'F2F4F7',accent1:'155EEF',accent2:'079455',accent3:'DC6803',accent4:'6938EF',accent5:'0891B2',accent6:'C11574',hlink:'155EEF',folHlink:'6938EF'};
    const fill='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
    const fills=fill.repeat(3), lines='<a:ln w="9525">'+fill+'<a:prstDash val="solid"/></a:ln>';
    const themeXml=XML+'<a:theme xmlns:a="'+A+'" name="NasrinAI"><a:themeElements><a:clrScheme name="NasrinAI">'+Object.entries(colors).map(([k,v])=>'<a:'+k+'><a:srgbClr val="'+v+'"/></a:'+k+'>').join('')+'</a:clrScheme><a:fontScheme name="Arial"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Basic"><a:fillStyleLst>'+fills+'</a:fillStyleLst><a:lnStyleLst>'+lines.repeat(3)+'</a:lnStyleLst><a:effectStyleLst>'+('<a:effectStyle><a:effectLst/></a:effectStyle>').repeat(3)+'</a:effectStyleLst><a:bgFillStyleLst>'+fills+'</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
    const files={'_rels/.rels':relationships([['rId1','officeDocument',pres]]),
      [master]:wrap('sldMaster',tree()+colorMap+'<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles>'),
      'ppt/slideMasters/_rels/slideMaster1.xml.rels':relationships([['rId1','slideLayout','../slideLayouts/slideLayout1.xml'],['rId2','theme','../theme/theme1.xml']]),
      [layout]:wrap('sldLayout',tree()+'<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>'),
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels':relationships([['rId1','slideMaster','../slideMasters/slideMaster1.xml']]),[theme]:themeXml};
    const rels=[['rId1','slideMaster','slideMasters/slideMaster1.xml']], ids=[];
    slides.forEach((slide,i)=>{
      const n=i+1,rel='rId'+(i+2),name='ppt/slides/slide'+n+'.xml';
      entries.push([name,pref+'slide+xml']);rels.push([rel,'slide','slides/slide'+n+'.xml']);ids.push('<p:sldId id="'+(256+i)+'" r:id="'+rel+'"/>');
      files[name]=wrap('sld',tree(shape(2,'Title',slide.title,548640,1371600,3200,true)+shape(3,'Body',slide.body,2194560,4114800,2200,false))+'<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>');
      files['ppt/slides/_rels/slide'+n+'.xml.rels']=relationships([['rId1','slideLayout','../slideLayouts/slideLayout1.xml']]);
    });
    files[pres]=wrap('presentation','<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>'+ids.join('')+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/>');
    files['ppt/_rels/presentation.xml.rels']=relationships(rels);files['[Content_Types].xml']=types(entries);
    return zip(files);
  }
  function notebook(source) {
    const value=JSON.parse(source);
    if(!value||!Array.isArray(value.cells)||!value.cells.length||value.cells.length>100)bad('Provide a notebook JSON object with 1–100 cells.');
    const cells=value.cells.map((c,i)=>{
      if(!c||!['code','markdown'].includes(c.cell_type))bad('Notebook cells must be code or markdown.');
      const s=Array.isArray(c.source)&&c.source.every(v=>typeof v==='string')?c.source.join(''):c.source;
      if(typeof s!=='string')bad('Notebook source must be text.');
      const cell={cell_type:c.cell_type,id:'cell-'+(i+1),metadata:{},source:s};
      if(c.cell_type==='code')Object.assign(cell,{execution_count:null,outputs:[]});
      return cell;
    });
    return {nbformat:4,nbformat_minor:5,metadata:{kernelspec:{display_name:'Python 3',language:'python',name:'python3'},language_info:{name:'python'}},cells};
  }
  // Source versions are saved as one immutable Library item. No external IDs or
  // executable content are trusted when reopening a snapshot.
  function snapshot(kind,versions,active) {
    if(typeof kind!=='string'||!/^[a-z][a-z0-9]{0,20}$/.test(kind)||!Array.isArray(versions)||versions.length<1||versions.length>12||!Number.isInteger(active)||active<0||active>=versions.length)bad('Invalid artifact history.');
    versions.forEach(bounded);
    return bounded(JSON.stringify({nasrin_artifact:1,kind,versions,active}));
  }
  function readSnapshot(text) {
    const o=JSON.parse(bounded(text));
    if(!o||o.nasrin_artifact!==1||Object.keys(o).sort().join(',')!=='active,kind,nasrin_artifact,versions')bad('Not a NasrinAI artifact snapshot.');
    snapshot(o.kind,o.versions,o.active);
    return o;
  }
  function raster(kind,source) {
    const clean=source.replace(/[ \t\r\n]/g,'');
    if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(clean)||!clean)bad('Use raw base64 image bytes, not a URL.');
    const bytes=Uint8Array.from(atob(clean),c=>c.charCodeAt(0));
    let width=0,height=0;
    const view=new DataView(bytes.buffer);
    if(kind==='png'){
      if(bytes.length<33||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(8)!==13||view.getUint32(12)!==0x49484452)bad('Invalid PNG header.');
      width=view.getUint32(16);height=view.getUint32(20);
      let pos=8, ended=false, data=false;
      while(pos+12<=bytes.length){
        const size=view.getUint32(pos),type=view.getUint32(pos+4),end=pos+12+size;
        if(end>bytes.length||crc32(bytes.subarray(pos+4,end-4))!==view.getUint32(end-4))bad('Invalid PNG chunk.');
        if(type===0x6163544c)bad('Animated PNG is not supported.');
        if(type===0x49444154)data=true;
        if(type===0x49454e44){ended=size===0&&end===bytes.length;break;}
        pos=end;
      }
      if(!ended||!data)bad('Incomplete PNG image.');

    }else{
      if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)bad('Invalid JPEG header.');
      let pos=2;
      while(pos+4<=bytes.length){
        if(bytes[pos++]!==255)bad('Invalid JPEG segment.');
        while(bytes[pos]===255)pos++;
        const mark=bytes[pos++];
        if(mark===218||mark===217)break;
        if(mark===1||mark>=208&&mark<=215)continue;
        if(pos+2>bytes.length)break;
        const len=view.getUint16(pos);
        if(len<2||pos+len>bytes.length)bad('Invalid JPEG segment length.');
        if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(mark)){
          if(len<8)bad('Invalid JPEG dimensions.');
          height=view.getUint16(pos+3);width=view.getUint16(pos+5);break;
        }
        pos+=len;
      }
    }
    if(!width||!height||width>4096||height>4096||width*height>8000000)bad('Image dimensions exceed the safe preview limit (4096 pixels per side, 8 megapixels).');
    return bytes;
  }
  const formats=Object.freeze({
    pdf:['application/pdf',pdf],
    docx:['application/vnd.openxmlformats-officedocument.wordprocessingml.document',docx],
    xlsx:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xlsx],
    pptx:['application/vnd.openxmlformats-officedocument.presentationml.presentation',pptx],
    png:['image/png',s=>raster('png',s)],
    jpeg:['image/jpeg',s=>raster('jpeg',s)],
    ipynb:['application/x-ipynb+json',s=>enc.encode(JSON.stringify(notebook(s),null,2))]
  });
  function build(kind,source) {
    if(!Object.hasOwn(formats,kind))bad('This binary export is not available.');
    const [mime,generate]=formats[kind];
    return {bytes:generate(bounded(source)),mime,extension:kind};
  }
  window.NasrinArtifactFiles=Object.freeze({build,notebook,parseRows,parseSlides,snapshot,readSnapshot,supports:k=>Object.hasOwn(formats,k)});
})();
