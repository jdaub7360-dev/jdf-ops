// Staffing tab: how long since each person's last raise, with their hourly rate. Yellow at 6 months, red at 12.
// Shirt sizes come from the Notes column. Display only, nothing here feeds labor or any calculation.
// The Needs attention block is a native details element so it collapses with no script. Its open state is kept in ST and remembered per browser.
const SZO=['xs','extra small','small','s','medium','m','large','l','xl','extra large','2xl','xxl','3xl'],szk=z=>{const i=SZO.indexOf(String(z).toLowerCase());return i<0?99:i};
const ST={f:null};
document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('[data-stf]');if(!b)return;const f=b.dataset.stf;ST.f=ST.f===f?null:f;if(typeof current!=='undefined'&&current==='Staffing')show('Staffing',true)});
const KEYIC='<svg class="kic" style="vertical-align:-1px" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Key holder"><circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5 21 2M17 6l3 3M14.5 8.5l2.5 2.5"/></svg>';
const stTen=m=>m<1?'<1 mo':m<24?m+' mo':Math.floor(m/12)+'y '+(m%12)+'m';
const stLab=m=>m==null?'No date':m<1?'<1 mo':m<24?m+' mo':Math.floor(m/12)+'y '+(m%12)+'m';
const stSd=v=>{const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(v||''));return m?String(+m[2]).padStart(2,'0')+'/'+String(+m[3]).padStart(2,'0')+'/'+m[1].slice(2):String(v||'')};
const stChip=x=>`<span class="stg ${x.level==='red'?'r':x.level==='yellow'?'y':x.level==='ok'?'g':'n'}" title="${x.level==='red'?'12 months or more':x.level==='yellow'?'6 to 12 months':x.level==='ok'?'Under 6 months':'No date'}">${stLab(x.months)}</span>`;
const shirtBlock=R0=>{const all=S.flatMap(s=>R0.stores[s]),sizes=[...new Set(all.filter(x=>x.shirt).map(x=>x.shirt))].sort((a,b)=>szk(a)-szk(b)||a.localeCompare(b)),none=all.filter(x=>!x.shirt).length;
 if(!sizes.length)return '';const cnt=(xs,z)=>xs.filter(x=>x.shirt===z).length,tot=sizes.map(z=>`<b>${esc(z)}</b> ${cnt(all,z)}`).concat(none?[`No size ${none}`]:[]).join(' &nbsp;·&nbsp; ');
 const card=s=>{const xs=R0.stores[s].slice().sort((a,b)=>szk(a.shirt||'')-szk(b.shirt||'')||a.name.localeCompare(b.name));
  return `<div class="card"><h3>${s}</h3><p class="sub" style="margin:0 0 4px">${sizes.filter(z=>cnt(xs,z)).map(z=>esc(z)+' '+cnt(xs,z)).join(' · ')}</p>${xs.length?`<table class="stt"><tr><th>Employee</th><th style="text-align:right">Shirt</th></tr>${xs.map(x=>`<tr><td>${esc(x.name)}</td><td style="text-align:right;white-space:nowrap">${x.shirt?esc(x.shirt):'<span class="src">no size</span>'}</td></tr>`).join('')}</table>`:'<p class="sub">No employees listed.</p>'}</div>`};
 return `<div class="stsh"><h2>Shirt sizes</h2><p class="sub">Pulled from the Notes column when it says Shirt Size. Smallest size first. Company totals for ordering: ${tot}.</p><div class="stgrid">${S.map(card).join('')}</div></div>`};
T.Staffing=()=>{const R0=R.roster,css=`<style>
.stg{display:inline-block;border-radius:999px;padding:1px 9px;font-size:11.5px;font-weight:650;white-space:nowrap;min-width:46px;text-align:center}
.stg.r{background:color-mix(in srgb,var(--crit) 15%,transparent);color:var(--crit)}.stg.y{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.stg.g{background:color-mix(in srgb,var(--pos,#2a9d5c) 14%,transparent);color:var(--pos,#2a9d5c)}.stg.n{background:var(--line);color:inherit}
.stk{display:flex;gap:8px;margin:0 0 6px}.stk>button{flex:1;border:1px solid var(--line);border-radius:12px;padding:9px 12px;background:var(--card);min-width:0;font:inherit;color:inherit;text-align:left;cursor:pointer}.stk>button:hover{border-color:color-mix(in srgb,var(--line) 40%,currentColor)}.stk>button.on{box-shadow:0 0 0 2px currentColor inset}.sthint{font-size:12px;opacity:.7;margin:0 0 14px}
.stk b{font-size:22px;line-height:1.1;display:block}.stk span{font-size:12px;opacity:.75}.stk .r{border-left:4px solid var(--crit)}.stk .y{border-left:4px solid var(--warn)}.stk .g{border-left:4px solid var(--pos,#2a9d5c)}
.stt{width:100%;font-size:13px;border-collapse:collapse}.stt td,.stt th{padding:6px 6px;vertical-align:middle;text-align:left;white-space:normal}.stt th{font-size:11.5px;font-weight:600;opacity:.7;white-space:nowrap}
.stt td{border-top:1px solid var(--line)}.stt .nw{white-space:nowrap}.stt .rt{text-align:right}.stt .rate{font-weight:700;text-align:right;white-space:nowrap}
.stt td.nm{width:100%;max-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stt .n1{font-weight:650;overflow:hidden;text-overflow:ellipsis}.stt .n2{font-size:10.5px;opacity:.6;overflow:hidden;text-overflow:ellipsis}.stt .hire{font-size:10.5px;font-weight:600;opacity:.65;margin-left:4px}.stt .kw{margin-left:5px;opacity:.8;white-space:nowrap}.stt .kw .kic{vertical-align:-2px}.stt sup.hire{vertical-align:super;font-size:9.5px}
.stgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:12px;align-items:start}.stgrid .card{margin:0;padding:12px 10px 6px}.stgrid .stt td,.stgrid .stt th{padding-left:4px;padding-right:4px}.stgrid h3{margin:0 0 6px}
.pn,.pc,.pl,.prt{display:none}.stpr{border:1px solid var(--line);border-radius:999px;background:var(--card);color:inherit;font:inherit;font-size:13px;font-weight:600;padding:7px 16px;cursor:pointer;margin:0 0 10px}.stpr:hover{border-color:color-mix(in srgb,var(--line) 40%,currentColor)}
@media print{@page{margin:0}header,nav,.foot,#askfab,#askp,.stk,.stpr,.noprint,main>h2{display:none!important}
:root{--bg:#fff;--card:#fff;--ink:#000;--ink2:#000;--mut:#333;--line:#888;--warn:#000;--crit:#000;--pos:#000}
html,body{background:#fff!important;color:#000!important}main{padding:0!important;max-width:none!important}
.stgrid{display:block}.stgrid .card{box-shadow:none!important;border:0!important;margin:0!important;break-inside:avoid}
.stp .card{padding:11mm 10mm 0!important}.stp .card+.card{break-before:page}
.stp h3{display:flex;justify-content:space-between;align-items:baseline;font-size:20px;border-bottom:2px solid #000;padding-bottom:4px;margin:0 0 4px!important}.stp h3 .prt{display:inline;font-size:12px;font-weight:500;margin:0}
.pl{display:block;font-size:11px;margin:0 0 6px}
.stp .stt{table-layout:fixed;width:100%;font-size:12pt}.stp .stt th{font-size:10pt;opacity:1;padding:3px 4px;border-bottom:1px solid #000}
.stp .stt th:nth-child(1){width:24%}.stp .stt th:nth-child(2){width:10.5%}.stp .stt th:nth-child(3){width:12%}.stp .stt th:nth-child(4){width:9.5%}.stp .stt th:nth-child(5){width:14%}
.stp .stt td{height:10.5mm;border-top:1px solid #888;padding:2px 6px 2px 4px;font-size:11pt;white-space:nowrap}.stp .stt td.nm{width:auto;max-width:none;overflow:hidden}.stp .stt .n1{font-size:11pt;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stp .stt .n2{display:none}.stp .stt .stg{font-size:9.5pt;padding:1px 6px;min-width:0}
.stp .stt .rate{text-align:left;font-size:11.5pt}.stp .stt .rt{text-align:left}
.pc,.pn{display:table-cell}.stp .pn{border-left:1px solid #888}
.stsh{break-before:page;padding:11mm 12mm 0}.stsh .stgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.stsh .pn,.stsh .pc{display:none}
.stg{background:none!important;color:#000!important;border:1px solid #000;font-weight:700}.stg.r{border-width:2px;font-weight:800}.stg.r::before{content:"▲▲ "}.stg.y::before{content:"▲ "}
.stsh h3{font-size:16px;border-bottom:2px solid #000;padding-bottom:3px}}
.stt .ix{display:inline-block;min-width:22px;font-weight:600;font-size:11px;opacity:.5;font-variant-numeric:tabular-nums}.stt .n2i{padding-left:22px}.sttot{margin:0 0 8px}.wd{display:none}@media(min-width:720px){.wd{display:table-cell}.nr{display:none}}
@media(max-width:340px){.stt{font-size:11.5px}.stt td,.stt th{padding-left:3px;padding-right:3px}}
</style>`,
 head='<h2>Staffing</h2><button class="stpr" onclick="window.print()">Save for reMarkable</button><p class="sub noprint">Time since each person\'s last pay raise, so raises can stay on a six month rhythm. The colored badge shows how long it has been, yellow at 6 months and red at 12. Each store list is sorted by seniority, longest here first. Under each name is the last raise date, or the hire date when no raise is recorded, then how long they have been here.</p><p class="sub noprint" style="margin-top:-6px"><b>S</b> after a name means seasonal. '+KEYIC+' means key.</p>';
 if(!modLive('roster')||!R0)return css+head+'<div class="card"><span class="tag warn">● Not connected</span> <span class="sub">Staffing reads straight from the Roster tab of the Pulp Employee Roster and Pay sheet and is not kept as a snapshot. This fills in as soon as Google Sheets answers for it.</span></div>';
 if(!R0.total)return css+head+'<div class="card"><p class="sub">The Roster tab has no employee rows yet.</p></div>';
 const all=S.flatMap(s=>R0.stores[s]),cur=all.filter(x=>x.level==='ok').length,
 sd2=x=>x.raise?esc(stSd(x.raise)):x.hire?esc(stSd(x.hire))+'<span class="hire">hired</span>':'<span class="src">none</span>',
 sd3=v=>stSd(v).replace(/^0/,'').replace('/0','/'),
 sub=(x,ss)=>(ss?x.store.slice(0,3).toUpperCase()+' · ':'')+(x.raise?'Raised '+sd3(x.raise):x.hire?'Hired '+sd3(x.hire):'No dates')+(x.tenure!=null&&x.tenure>=0?' · '+stTen(x.tenure)+' here':''),
 rt=x=>x.rate!=null?'$'+x.rate.toFixed(2):'<span class="src">none</span>',
 tbl=(xs,ss)=>`<table class="stt"><tr><th>Name</th><th class="rt">Rate/hr</th><th class="pc">Raised</th><th class="pc">Here</th><th class="rt">Since</th><th class="pn">Notes</th></tr>${xs.map((x,i)=>`<tr><td class="nm"><div class="n1"><span class="ix">${i+1}</span>${esc(x.name)}${x.seasonal?'<sup class="hire" title="Seasonal">S</sup>':''}${x.key?'<span class="kw" title="Key holder"><svg class="kic" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Key holder"><circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5 21 2M17 6l3 3M14.5 8.5l2.5 2.5"/></svg></span>':''}</div><div class="n2 n2i">${esc(sub(x,ss))}</div></td><td class="rate">${rt(x)}</td><td class="pc">${x.raise?sd3(x.raise):x.hire?sd3(x.hire)+'*':'none'}</td><td class="pc">${x.tenure!=null&&x.tenure>=0?stTen(x.tenure):''}</td><td class="rt">${stChip(x)}</td><td class="pn"></td></tr>`).join('')}</table>`;
 const lv={red:'12 months or more',yellow:'6 to 12 months',ok:'Under 6 months'},fl=ST.f?{red:'red',yellow:'yellow',green:'ok'}[ST.f]:null,
 tile=(k,c,n,t)=>`<button class="${c}${ST.f===k?' on':''}" data-stf="${k}" aria-pressed="${ST.f===k}"><b>${n}</b><span>${t}</span></button>`,
 show1=xs=>fl?xs.filter(x=>x.level===fl):xs;
 return css+head+`<p class="sub sttot noprint"><b>${all.length} employees</b> · ${S.map(s=>s+' '+R0.stores[s].length).join(' · ')}</p><div class="stk">${tile('red','r',R0.red,lv.red)}${tile('yellow','y',R0.yellow,lv.yellow)}${tile('green','g',cur,lv.ok)}</div><p class="sthint noprint">${fl?'Showing only people at '+lv[fl].toLowerCase()+'. Tap the tile again to show everyone.':'Tap a tile to show only those people.'}</p>
 <h2>By store</h2><div class="stgrid stp">${S.map(s=>{const xs=show1(R0.stores[s]).slice().sort((a,b)=>(b.tenure==null?-1:b.tenure)-(a.tenure==null?-1:a.tenure)||a.name.localeCompare(b.name));return `<div class="card"><h3><span>${s} <span class="src">${xs.length}</span></span><span class="prt">JDF Group staffing, ${new Date().toLocaleDateString('en-US')}</span></h3><div class="pl">▲▲ 12 months or more since the last raise. ▲ 6 to 12 months. S seasonal. Key icon means key holder. * means the hire date, since no raise is recorded.</div>${xs.length?tbl(xs,false):`<p class="sub">${fl?'No one in this group.':'No employees listed.'}</p>`}</div>`}).join('')}</div>
 ${shirtBlock(R0)}${R0.unknown?`<p class="sub">${R0.unknown} ${R0.unknown===1?'person has':'people have'} no raise or hire date, so no flag.</p>`:''}`};

window.addEventListener('beforeprint',()=>{window.__t=document.title;document.title='JDF Staffing '+new Date().toISOString().slice(0,10)});window.addEventListener('afterprint',()=>{if(window.__t)document.title=window.__t});
