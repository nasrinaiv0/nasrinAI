import { verifyHeldoutReport } from '../../src/knowledge/quality-benchmark.js';
const escape = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function renderFrontierLab({reports=[],publicKey}) {
  if(!Array.isArray(reports)||reports.length>100) throw Error('invalid evidence collection');
  const runs=reports.map(e=>verifyHeldoutReport(e,publicKey)).filter(r=>r&&r.kind!=='fixture');
  const cards=runs.map(r=>{
    const blocked=r.infra>0||r.invalid>0;
    const score=blocked?'Incomplete':r.passed+'/'+r.count;
    return `<article class="run"><div class="head"><h2>${escape(r.identity.model)}</h2><span class="tag">${r.kind==='local-deterministic'?'Local deterministic':'Provider evidence'}</span></div><p class="muted">${escape(r.suiteVersion)} · ${escape(r.task)}</p><div class="score">${escape(score)}</div><p class="muted">${r.count} tasks · ${r.infra} infrastructure failures · ${r.invalid} invalid · ${r.repairs} repairs</p><details><summary>Evaluation provenance</summary><dl><dt>Grader</dt><dd>${escape(r.version)}</dd><dt>Source revision</dt><dd>${escape(r.revision)}</dd><dt>Suite digest</dt><dd>${escape(r.digest)}</dd><dt>Resource profile</dt><dd>${escape(r.profile)}</dd><dt>Tier / effort</dt><dd>${escape(r.tier)} / ${escape(r.identity.effort??'default')}</dd><dt>Recorded</dt><dd>${escape(new Date(r.at).toISOString())}</dd></dl></details></article>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>NasrinAI · Benchmark Lab</title><style>${CSS}</style></head><body><main><header><span class="mark" aria-hidden="true">N</span><div><strong>NasrinAI</strong><div class="muted">Isolated evaluation workspace</div></div></header><section class="intro"><h1>Benchmark Lab</h1><p class="muted">Verified internal measurements only. Not official frontier benchmark scores.</p><p><strong>${runs.length}</strong> signed measured runs · shadow mode only</p></section><section class="runs" aria-label="Measured runs">${cards||'<p>No verified measurements</p>'}</section><footer>Provider routing is unchanged. A signature authenticates the trusted runner, not the model’s intrinsic capability.</footer></main></body></html>`;
}

const CSS=`
:root{color-scheme:light dark;--bg:#f5f5f2;--panel:#fff;--fg:#20221f;--muted:#535d57;--line:#d8ded9;--accent:#166044}
@media(prefers-color-scheme:dark){:root{--bg:#141715;--panel:#1e2320;--fg:#f1f4f1;--muted:#bac6bf;--line:#39433c;--accent:#93ddbd}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif}
main{max-width:1050px;margin:auto;padding:clamp(16px,4vw,40px)}header{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--line);padding-bottom:18px}
.mark{background:var(--fg);color:var(--bg);display:grid;place-items:center;width:38px;height:38px;border-radius:12px;font-weight:700;flex:none}
h1{font-size:clamp(24px,4vw,36px);letter-spacing:-.04em;margin:0}h2{font-size:16px;margin:0;overflow-wrap:anywhere}p{margin:8px 0}.muted{color:var(--muted)}.intro{margin:24px 0}.runs{display:grid;align-items:start;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:14px}.run{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:18px;min-width:0}.head{display:flex;align-items:start;gap:8px;flex-wrap:wrap;justify-content:space-between}.tag{color:var(--accent);font-size:12px;font-weight:600}.score{font-size:36px;font-weight:650;letter-spacing:-.04em;font-variant-numeric:tabular-nums;margin-top:16px}details{border-top:1px solid var(--line);margin-top:18px}summary{cursor:pointer;padding:12px 0;min-height:44px;font-weight:600}summary:focus-visible{outline:2px solid var(--accent);outline-offset:4px}dl{margin:0}dt{color:var(--muted);font-size:12px}dd{margin:0 0 12px;overflow-wrap:anywhere;font-size:13px}footer{margin:24px 0;color:var(--muted);font-size:13px}
@media(prefers-reduced-motion:no-preference){.run{transition:border-color .18s ease}.run:focus-within{border-color:var(--accent)}}
`;
