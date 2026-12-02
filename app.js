{
/* ================= constantes & utilitaires ================= */
const DC=['oblig','var','imp','form','inv','dons'];               // listes de dépenses
const LBL={rev:'Revenus',oblig:'Charges fixes',var:'Vie quotidienne',imp:'Imprévus',form:'Se former',inv:'Investir',ep:'Épargne',dons:'Dons',skip:'Ignorer'};
const lbl=c=>{const o=S.ui&&S.ui.names&&S.ui.names[c];if(o)return esc(o);if(LBL[c])return LBL[c];const x=S.custom.find(y=>y.id===c);return x?esc(x.label||'Sans nom'):c};
const tname=id=>{const o=S.ui.names&&S.ui.names[id];return o?esc(o):TOOLN[id]};
const gname=g=>{const o=S.ui.names&&S.ui.names['g-'+g];return o?esc(o):GROUPS[g].t};
const parentOf=c=>DC.includes(c)?c:((S.custom.find(x=>x.id===c)||{}).parent||'var');
const ccol=c=>`var(--c-${c==='rev'?'rev':parentOf(c)})`;
const allDep=()=>[...DC,...S.custom.map(x=>x.id)];
const SUMK=['oblig','var','form','inv','ep','dons'];               // lignes du récapitulatif (var inclut imprévus)
const TK=['oblig','var','form','inv','ep'];                        // catégories avec % conseillé
const MOF=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MOS=['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'];
const TYPES=['Livret / épargne','Immobilier','Terrain','Véhicule','Autre'];
const ITYPES=['ETF / Bourse','Actions','Crypto','Obligations','SCPI / Immo papier','Autre'];
const ENVS=['PEA','Compte-titres','Assurance-vie','PER','Plateforme crypto','Autre'];
const SESS=['Asie','Londres','Londres / New York','New York'];
const EMOS=['Calme','Confiant','Impatient','Stressé','FOMO','Revanche','Fatigué'];
const fmt=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const fmt2=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const eur=v=>fmt.format(Math.round(v||0));
const sg=v=>(v>0?'+':'')+eur(v);
const pct=v=>isFinite(v)?Math.round(v*100)+' %':'–';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=s=>{if(typeof s==='number')return isFinite(s)?s:0;const n=parseFloat(String(s??'').replace(/[\s €]/g,'').replace(',','.'));return isFinite(n)?n:0};
const sum=a=>(a||[]).reduce((s,r)=>s+num(r.v),0);
const mk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const today=()=>{const d=new Date();return mk(d)+'-'+String(d.getDate()).padStart(2,'0')};
const mlabel=k=>{const[y,m]=k.split('-');return MOF[+m-1]+' '+y};
const mshort=k=>{const[y,m]=k.split('-');return MOS[+m-1]+' '+y.slice(2)};
const shift=(k,d)=>{const[y,m]=k.split('-').map(Number);return mk(new Date(y,m-1+d,1))};
const mdiff=(a,b)=>{const[ay,am]=a.split('-').map(Number),[by,bm]=b.split('-').map(Number);return(by-ay)*12+(bm-am)};
const uid=()=>Math.random().toString(36).slice(2,10);
const $=id=>document.getElementById(id);
const blank=()=>({v:2,onboarded:false,spaces:[],members:[],name:'',challenges:[],months:{},goals:[],trades:[],journal:[],assets:[],plans:[],subs:[],invest:[],custom:[],catBudget:{},ui:{hide:[],order:{},names:{}},rules:[],worth:{},invHist:{},impBudget:100,alertAt:80,subRemind:5,
  sim:{init:'',monthly:'',rate:6,years:10},targets:{oblig:50,var:20,form:10,inv:10,ep:10}});
let S=blank(),cur=mk(new Date()),ref=null,dirty=false,saving=false,timer=null,armed=null,undo=null,toastT=null;
let sample=null,assets=null,aiOut={},aiCtl=null,year=String(new Date().getFullYear()),qCat='var',csvRows=null;
const status=t=>{$('st').textContent=t};

function norm(x){const b=blank();if(!x||typeof x!=='object')return b;
  for(const k of ['goals','trades','journal','assets','plans','subs','rules'])b[k]=Array.isArray(x[k])?x[k]:[];
  for(const k of ['months','worth'])b[k]=x[k]&&typeof x[k]==='object'?x[k]:{};
  for(const k of ['impBudget','alertAt','subRemind'])if(x[k]!=null)b[k]=x[k];
  for(const k of ['spaces','members','challenges'])b[k]=Array.isArray(x[k])?x[k]:[];b.onboarded=!!x.onboarded;b.name=x.name||'';
  b.custom=Array.isArray(x.custom)?x.custom:[];b.catBudget=x.catBudget&&typeof x.catBudget==='object'?x.catBudget:{};b.ui={hide:[],order:{},names:{},...(x.ui||{})};b.ui.names=b.ui.names||{};
  b.invest=Array.isArray(x.invest)?x.invest:[];b.invHist=x.invHist&&typeof x.invHist==='object'?x.invHist:{};
  if(!Array.isArray(x.invest)){const MV={'Bourse / ETF':'ETF / Bourse','Actions':'Actions','Crypto':'Crypto'};
    b.assets.filter(a=>MV[a.type]).forEach(a=>b.invest.push({id:uid(),n:a.n,type:MV[a.type],env:a.type==='Crypto'?'Plateforme crypto':'Compte-titres',val:a.val,ops:num(a.inv)?[{d:'',amt:a.inv}]:[]}));
    b.assets=b.assets.filter(a=>!MV[a.type])}
  b.assets=b.assets.filter(a=>a.type!=='Trading');b.assets.forEach(a=>{if(!a.id)a.id=uid()});b.invest.forEach(x=>{if(!x.id)x.id=uid()});
  b.targets={...b.targets,...(x.targets||{})};b.sim={...b.sim,...(x.sim||{})};
  for(const m of Object.values(b.months)){m.rev=m.rev||[];m.dep=m.dep||{};DC.forEach(c=>m.dep[c]=m.dep[c]||[]);m.plan=m.plan||{}}
  return b}

/* ================= calculs ================= */
function ensureMonth(k){if(S.months[k])return S.months[k];
  const prev=Object.keys(S.months).filter(x=>x<k).sort().pop(),P=prev&&S.months[prev];
  const cp=a=>(a||[]).filter(r=>r.r).map(r=>({n:r.n,v:r.v,r:true}));
  const m={rev:P?cp(P.rev):[],dep:{},plan:{}};allDep().forEach(c=>m.dep[c]=P?cp(P.dep[c]):[]);
  if(!m.rev.length)m.rev=[{n:'Salaire',v:0}];
  return S.months[k]=m}
const list=(m,c)=>c==='rev'?m.rev:(m.dep[c]=m.dep[c]||[]);
function instFor(k){return S.plans.map(p=>{if(!p.start||!(num(p.count)>0))return null;const i=mdiff(p.start,k);
  return i>=0&&i<num(p.count)?{n:p.n||'Paiement',v:num(p.total)/num(p.count),cat:p.cat||'var',i:i+1,c:num(p.count)}:null}).filter(Boolean).concat(subsFor(k))}
/* abonnements : montant compté dans le mois + prochaine date de prélèvement */
function subsFor(k){return S.subs.filter(x=>x.on!==false&&num(x.amount)>0&&(!x.start||x.start<=k)&&(x.freq!=='annuel'||+k.slice(5)===num(x.month||1)))
  .map(x=>({n:x.n||'Abonnement',v:num(x.amount),cat:x.cat||'oblig',sub:true,day:subDay(x,k)}))}
const dim=(y,m)=>new Date(y,m,0).getDate();
function subDay(x,k){const[y,m]=k.split('-').map(Number);return Math.min(Math.max(1,num(x.day)||1),dim(y,m))}
function nextDue(x){const t=new Date();t.setHours(0,0,0,0);
  for(let i=0;i<=12;i++){const d=new Date(t.getFullYear(),t.getMonth()+i,1),k=mk(d);
    if(x.freq==='annuel'&&d.getMonth()+1!==num(x.month||1))continue;const due=new Date(d.getFullYear(),d.getMonth(),subDay(x,k));if(due>=t)return due}return null}
const dayDiff=d=>{const t=new Date();t.setHours(0,0,0,0);return Math.round((d-t)/864e5)};
const dfmt=d=>d.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const when=n=>n===0?"aujourd'hui":n===1?'demain':`dans ${n} jours`;
function upcoming(days){return S.subs.filter(x=>x.on!==false&&num(x.amount)>0).map(x=>{const d=nextDue(x);return d?{x,d,n:dayDiff(d)}:null}).filter(o=>o&&o.n<=days).sort((a,b)=>a.n-b.n)}
function totals(k){const m=S.months[k]||{rev:[],dep:{}};const t={rev:sum(m.rev)};allDep().forEach(c=>t[c]=sum(m.dep[c]));
  instFor(k).forEach(x=>t[x.cat]=(t[x.cat]||0)+x.v);S.custom.forEach(c=>{t[c.parent]=(t[c.parent]||0)+(t[c.id]||0)});
  t.varOnly=t.var;t.var=t.var+t.imp;t.out=t.oblig+t.var+t.form+t.inv+t.dons;t.ep=t.rev-t.out;return t}
const hasData=k=>{if(!S.months[k])return false;const t=totals(k);return t.rev>0||t.out>0};
const monthsWithData=()=>Object.keys(S.months).sort().filter(hasData);
function grade(k,p,mk_){if(k==='dons')return'free';const t=num(S.targets[k])/100;
  if(!(k==='oblig'||k==='var')&&mk_&&mk_>=mk(new Date())&&p<t)return'wait';
  if(k==='oblig'||k==='var')return p<=t?'ok':p<=t+.05?'mid':'bad';
  return p>=t?'ok':p>=t-.05?'mid':'bad'}
const gcol=g=>g==='free'||g==='wait'?'var(--line)':`var(--${g})`;
function impPot(k){const ks=monthsWithData().filter(x=>x<=k);return ks.reduce((s,x)=>s+num(S.impBudget)-totals(x).imp,0)}
function avgOblig(){const ks=monthsWithData().slice(-3);return ks.length?ks.reduce((s,k)=>s+totals(k).oblig,0)/ks.length:0}
const ownVal=()=>S.assets.reduce((s,a)=>s+num(a.val),0);
const invPaid=x=>num(x.init)+(x.ops||[]).reduce((s,o)=>s+num(o.amt),0);
const doneMonths=()=>monthsWithData().filter(k=>k<mk(new Date()));
const PLAF=[[/livret a\b/i,22950,'Livret A'],[/ldds|livret de d[eé]veloppement/i,12000,'LDDS'],[/\blep\b|[eé]pargne populaire/i,10000,'LEP'],[/livret jeune/i,1600,'Livret Jeune']];
const plafOf=a=>{for(const[re,v,n]of PLAF)if(re.test(a.n||''))return{v,n};return null};
function goalSaved(g){if(g.link){const[t,id]=g.link.split(':');const o=(t==='a'?S.assets:S.invest).find(x=>x.id===id);if(o)return num(o.val)}return num(g.saved)}
function avgInv(){const ks=monthsWithData().slice(-3).filter(k=>totals(k).inv>0);if(ks.length)return ks.reduce((s,k)=>s+totals(k).inv,0)/ks.length;
  const ops=S.invest.flatMap(x=>(x.ops||[]).filter(o=>o.d));if(!ops.length)return 0;const ms=new Set(ops.map(o=>o.d.slice(0,7)));return ops.reduce((s,o)=>s+num(o.amt),0)/ms.size}
const invVal=()=>S.invest.reduce((s,x)=>s+num(x.val),0);
const invTot=()=>S.invest.reduce((s,x)=>s+invPaid(x),0);
const assetVal=()=>ownVal()+invVal();

const ICON={wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="15" r="1.3"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',trend:'<polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/>',
bank:'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',bars:'<path d="M3 20h18"/><path d="M6 20v-7M11 20V5M16 20v-10"/>',
home:'<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/>',
alert:'<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
coins:'<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M15 11.5c3.4.2 6 1.4 6 2.9v3c0 1.7-2.7 3-6 3-2 0-3.8-.5-4.9-1.3"/>',
piggy:'<path d="M5 11a7 6 0 0 1 13-2l2-1v4l-1 1a7 6 0 0 1-3 4v3h-3v-2h-3v2H7v-3a6 6 0 0 1-2-4H3v-2z"/><circle cx="15" cy="10" r=".8"/>',
repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
split:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M8 15h2M13 15h3"/>',compare:'<path d="M4 20V10M10 20V4M16 20v-8"/><path d="M14 8l4-4 3 3"/>',
sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
download:'<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 16v4h16v-4"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 5.5 5"/>',
trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4"/><path d="M12 13v4M8 21h8M10 17h4v4h-4z"/>',
flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
pie:'<path d="M12 3v9h9a9 9 0 1 1-9-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',refund:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v8M9.5 10.5c0-1.2 1.1-2 2.5-2s2.5.6 2.5 1.8c0 2.5-5 1.4-5 4 0 1 1.1 1.7 2.5 1.7s2.5-.8 2.5-2"/>',
tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>',chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',plus:'<path d="M12 5v14M5 12h14"/>'};
const CATIC={rev:'coins',oblig:'home',var:'cart',imp:'alert',form:'book',inv:'trend',dons:'heart',ep:'piggy'};
const SECIC={subs:'repeat',plans:'split',plan:'compare',ai:'sparkle',csv:'upload',export:'download',share:'users','h-top':'list','h-cat':'pie','h-tab':'calendar','i-env':'briefcase','i-split':'pie',sim:'calc','ch-new':'flag',palmares:'trophy','x-cat':'pie','x-set':'refund','x-set2':'gear'};
const ic=(n,col)=>`<span class="ic" style="--ic:${col||'var(--acc)'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]||ICON.tag}</svg></span>`;
const CATCOL={rev:'#2e9d5b',ep:'#2e9d5b',oblig:'#6a4cff',var:'#f2a516',imp:'#e5484d',form:'#2f8cf0',inv:'#00b39b',dons:'#e0559f'};
const CUSTCOL=['#8e5cf7','#ff7a45','#22a06b','#4c6fff','#c99a06','#d6457a','#0ea5b7'];
const catCol=c=>CATCOL[c]||CUSTCOL[Math.max(0,S.custom.findIndex(x=>x.id===c))%CUSTCOL.length];
const catIc=c=>ic(CATIC[c]||'tag',catCol(c));
/* ================= sections repliables ================= */
const OPEN=new Set();const op=id=>OPEN.has(id)?' open':'';
const sec=(id,title,right,inner,sw)=>`<details class="sec" data-sec="${id}"${op(id)}><summary>${sw?`<span class="sw" style="background:${sw}"></span>`:SECIC[id]?ic(SECIC[id]):id.startsWith('i-')&&!id.startsWith('iv-')?ic('chart'):id.startsWith('a-')?ic('bank'):''}<span class="st">${title}</span>${right?`<span class="num">${right}</span>`:''}</summary><div class="in">${inner}</div></details>`;
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.sec){if(d.open)OPEN.add(d.dataset.sec);else OPEN.delete(d.dataset.sec)}},true);
/* ================= analyse du mois ================= */
let detF='all',epPer=6;
function defBudget(c,R){if(c==='oblig'||c==='var')return R*num(S.targets[c])/100;if(c==='imp')return num(S.impBudget);return 0}
function catTotals(k){const m=S.months[k]||{rev:[],dep:{}},o={};allDep().forEach(c=>o[c]=sum(m.dep[c]));instFor(k).forEach(x=>o[x.cat]=(o[x.cat]||0)+x.v);return o}
function cumDays(k){const[y,mo]=k.split('-').map(Number),n=dim(y,mo),a=Array(n).fill(0),m=S.months[k];if(!m)return a;
  allDep().forEach(c=>(m.dep[c]||[]).forEach(r=>{const d=r.d&&r.d.startsWith(k)?+r.d.slice(8,10):1;a[Math.min(n,Math.max(1,d))-1]+=num(r.v)}));
  instFor(k).forEach(x=>{a[Math.min(n,(x.day||1))-1]+=x.v});for(let i=1;i<n;i++)a[i]+=a[i-1];return a}
function donut(parts,total){const r=62,C=2*Math.PI*r;let off=0;const segs=parts.filter(p=>p.v>0).map(p=>{const L=p.v/total*C,g=parts.length>1?2:0,el=`<circle cx="80" cy="80" r="${r}" fill="none" stroke="${p.col}" stroke-width="18" stroke-dasharray="${Math.max(0,L-g)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${esc(p.l)} ${esc(eur(p.v))}</title></circle>`;off+=L;return el}).join('');
  return`<svg viewBox="0 0 160 160" class="donut" role="img" aria-label="Dépenses par catégorie"><circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--line)" stroke-width="18"/>${segs}<text x="80" y="80" text-anchor="middle" font-size="19" font-weight="800" style="fill:var(--ink)">${esc(eur(total))}</text><text x="80" y="99" text-anchor="middle" font-size="11" style="fill:var(--mute)">dépensés</text></svg>`}
function spendBlock(){const ct=catTotals(cur),R=totals(cur).rev,ids=allDep().filter(c=>ct[c]>0||num(S.catBudget[c])),tot=allDep().reduce((a,c)=>a+(ct[c]||0),0);
  if(!tot&&!ids.length)return'';const parts=ids.map(c=>({l:plain(lbl(c)),v:ct[c]||0,col:catCol(c)})).sort((a,b)=>b.v-a.v);
  const rows=ids.sort((a,b)=>(ct[b]||0)-(ct[a]||0)).map(c=>{const v=ct[c]||0,bud=num(S.catBudget[c])||defBudget(c,R),p=bud?v/bud:0,over=bud&&v>bud;
    return`<div class="cbar">${catIc(c)}<div><div class="cbt"><b>${lbl(c)}</b><span class="num ${over?'neg':''}">${eur(v)}${bud?`<small> / ${eur(bud)}</small>`:''}</span></div>${bud?`<div class="bar" style="margin:6px 0 0"><i style="width:${Math.min(100,p*100)}%;background:${over?'var(--bad)':catCol(c)}"></i></div>`:`<small class="note">${pct(tot?v/tot:0)} des dépenses</small>`}</div></div>`}).join('');
  const prev=shift(cur,-1),hasPrev=!!S.months[prev]&&hasData(prev);
  return`<div class="col" style="margin-top:22px"><div class="gh"><h3 class="grp ht">${ic('pie')}Où va ton argent</h3></div>
  <div class="card"><div class="dwrap">${donut(parts,tot||1)}<div class="dleg">${parts.slice(0,6).map(p=>`<span><i class="dot" style="background:${p.col}"></i>${esc(p.l)}<b>${pct(tot?p.v/tot:0)}</b></span>`).join('')}</div></div>
  <h4>Budget par catégorie</h4>${rows}<p class="note">Fixe un plafond dans chaque catégorie (Détail du mois) pour suivre ta barre.</p>
  <h4>Dépenses au fil du mois</h4><div class="fig s"><svg data-chart="cum" role="img" aria-label="Dépenses cumulées du mois"></svg></div>
  <div class="legend"><span><i class="dot" style="background:var(--acc)"></i>${esc(mlabel(cur))}</span>${hasPrev?`<span><i class="dot" style="background:var(--mute)"></i>${esc(mlabel(prev))} (pointillés)</span>`:''}</div></div></div>`}
function recView(){const m=S.months[cur],L=[];['rev',...allDep()].forEach(c=>list(m,c).forEach(r=>{if(r.r)L.push({n:r.n,v:num(r.v),c,t:'Chaque mois'})}));
  instFor(cur).forEach(x=>L.push({n:x.n,v:x.v,c:x.cat,t:x.sub?'Abonnement, le '+x.day:`Paiement ${x.i}/${x.c}`}));
  if(!L.length)return'<div class="empty">Aucune opération récurrente. Marque une ligne avec ↻ ou ajoute un abonnement.</div>';
  const tin=L.filter(x=>x.c==='rev').reduce((a,x)=>a+x.v,0),tout=L.filter(x=>x.c!=='rev').reduce((a,x)=>a+x.v,0);
  return`<div class="card"><p class="note" style="margin-top:0">Ce qui revient chaque mois : ${eur(tin)} d'entrées, ${eur(tout)} de sorties fixes.</p>${L.map(x=>`<div class="cbar">${catIc(x.c)}<div><div class="cbt"><b>${esc(x.n||'Sans nom')}</b><span class="num ${x.c==='rev'?'pos':''}">${x.c==='rev'?'+':''}${esc(fmt2.format(x.v))}</span></div><small class="note">${lbl(x.c)} · ${esc(x.t)}</small></div></div>`).join('')}</div>`}
/* ================= vue : MOIS ================= */
function vMois(){const m=ensureMonth(cur),t=totals(cur),R=t.rev||0;
  const empty=!monthsWithData().length;
  const varLim=R*num(S.targets.var)/100,left=varLim-t.var,used=varLim?t.var/varLim:0;
  let alert='';
  if(R&&used>=1)alert=`<div class="banner alert"><p><b>Budget vie quotidienne dépassé de ${eur(-left)}.</b> Tu as dépensé ${eur(t.var)} pour une limite de ${eur(varLim)} (${S.targets.var} % de tes revenus).</p></div>`;
  else if(R&&used>=num(S.alertAt)/100)alert=`<div class="banner warn"><p><b>Attention : ${pct(used)} de ton budget vie quotidienne est utilisé.</b> Il te reste ${eur(left)} jusqu'à la fin du mois.</p></div>`;
  const parts=SUMK.map(k=>{const v=Math.max(0,t[k]);return`<span style="width:${R?v/R*100:0}%;background:var(--c-${k})" title="${lbl(k)}"></span>`}).join('');
  const tgt=TK.map(k=>`<span style="width:${num(S.targets[k])}%;background:var(--c-${k})"></span>`).join('');
  const live=cur>=mk(new Date());const cats=SUMK.map(k=>{const p=R?t[k]/R:0,g=grade(k,p,cur),tg=S.targets[k];
    let extra='',over=false;if((k==='oblig'||k==='var')&&R){const l=R*num(tg)/100-t[k];extra=l>=0?`Reste ${eur(l)}`:`Dépassé de ${eur(-l)}`;over=l<0}
    if(g==='wait'&&k!=='ep'&&tg&&R)extra=`Objectif ${eur(R*num(tg)/100)} d'ici la fin du mois`;
    if(k==='var'&&t.imp)extra+=`${extra?' · ':''}dont imprévus ${eur(t.imp)}`;
    return`<div class="cat"><span class="dot" style="background:${gcol(g)}"></span><b class="cl">${catIc(k)}${lbl(k)}${k==='ep'&&live?' prévue':''}</b><span class="num">${eur(t[k])}</span><span class="pc">${pct(p)}${tg?' / '+tg+' %':''}</span>
    ${extra?`<em class="${over?'over':''}">${extra}</em>`:''}</div>`}).join('');
  const top=`<div class="hero"><div>
      <p class="sub">${cur>mk(new Date())?'Prévu pour ce mois':live?'Disponible ce mois':'Épargné ce mois'}</p><div class="big ${t.ep<0?'neg':''}">${eur(t.ep)}</div>
      <p class="sub">${!R?'Ajoute tes revenus pour voir la répartition':live?`Ce qu'il te reste sur ${eur(R)} de revenus, après tes dépenses notées. Ce qui reste à la fin du mois devient ton épargne.`:pct(t.ep/R)+' de '+eur(R)+' de revenus'}</p>
      ${R&&live&&cur===mk(new Date())?(()=>{const n=new Date(),dl=dim(n.getFullYear(),n.getMonth()+1)-n.getDate()+1,pd=left/dl;return pd>0?`<div class="perday ok">${ic('wallet','var(--ok)')}<span>Tu peux encore dépenser environ <b>${eur(pd)} par jour</b> jusqu'à la fin du mois</span></div>`:`<div class="perday bad">${ic('alert','var(--bad)')}<span>Ton budget vie quotidienne est épuisé pour ce mois : chaque dépense compte maintenant.</span></div>`})():''}
      ${R?`<div class="left ${used>=1?'alert':used>=num(S.alertAt)/100?'warn':''}"><span class="sub">${left<0?'Budget vie quotidienne dépassé de':'Reste pour la vie quotidienne'}</span><strong>${eur(Math.abs(left))}</strong></div>`:''}
      <div class="alloc"><div class="strip">${parts}</div><div class="cap"><span>Réel</span><span>${eur(t.out)} dépensés</span></div>
</div>
    </div><div><div class="cats">${cats}</div>
      <p class="note" style="margin-top:8px">Pastille verte : dans les clous · orange : presque · rouge : hors plan · grise : en cours</p></div></div></div>`;
  const inst=instFor(cur);
  const card=c=>{const rows=list(m,c),ins=inst.filter(x=>x.cat===c);
    let info=c!=='rev'?`<label class="l" style="margin-bottom:10px">Budget mensuel pour cette catégorie<input class="am" inputmode="decimal" data-cb="${c}" value="${esc(S.catBudget[c]||'')}" placeholder="${defBudget(c,t.rev)?Math.round(defBudget(c,t.rev))+' € (conseillé)':'Pas de plafond'}"></label>`:'';if(c==='imp'){info+=`<p class="note" data-live="impinfo">${impInfo(cur)}</p>`}
    return`<details class="sec" data-sec="c-${c}"${op('c-'+c)}><summary>${catIc(c)}<span class="st">${lbl(c)}</span><span class="num" data-live="tot-${c}">${eur(sum(rows)+ins.reduce((s,x)=>s+x.v,0))}</span></summary><div class="in">${info}
    ${rows.map((r,i)=>`<div class="row${space&&c!=='rev'?' s5':''}"><input data-f="n" data-c="${c}" data-i="${i}" value="${esc(r.n)}" placeholder="Nom" aria-label="Nom"><input class="am" inputmode="decimal" data-f="v" data-c="${c}" data-i="${i}" value="${r.v?esc(r.v):''}" placeholder="0" aria-label="Montant">${space&&c!=='rev'?`<select class="by" data-f="by" data-c="${c}" data-i="${i}" aria-label="Payé par"><option value="">?</option>${S.members.map(m=>`<option value="${esc(m)}"${r.by===m?' selected':''}>${esc(m.slice(0,6))}</option>`).join('')}</select>`:''}<button class="rec ${r.r?'on':''}" data-a="rec" data-c="${c}" data-i="${i}" aria-label="Récurrente" title="Recopier automatiquement chaque mois">↻</button><button class="x" data-a="del" data-c="${c}" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
    ${ins.map(x=>`<div class="ro"><span>${esc(x.n)} ${x.sub?`· abonnement, le ${x.day}`:`(${x.i}/${x.c})`}</span><span class="num">${fmt2.format(x.v)}</span></div>`).join('')}
    <button class="add" data-a="add" data-c="${c}">+ Ajouter</button>${c==='rev'||c==='oblig'?'<p class="note" style="margin:8px 0 0">↻ = recopiée automatiquement chaque mois.</p>':''}</div></details>`};
  const mCost=S.subs.filter(x=>x.on!==false).reduce((a,x)=>a+(x.freq==='annuel'?num(x.amount)/12:num(x.amount)),0);
  const subs=`<details class="sec" data-sec="subs"${op('subs')}><summary>${ic(SECIC['subs'])}<span class="st">${tname('subs')}</span><span class="num">${eur(mCost)} / mois</span></summary><div class="in">
    <p class="note">Netflix, Spotify, forfait, salle de sport… Je te préviens ${num(S.subRemind)} jours avant chaque prélèvement, et le montant est compté automatiquement dans ton budget. ${S.subs.length?`Soit ${eur(mCost*12)} par an.`:''}</p>
    ${S.subs.map((x,i)=>{const d=nextDue(x),n=d?dayDiff(d):null;return`<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px"><div class="row" style="grid-template-columns:minmax(0,1fr) 96px 44px"><input data-col="subs" data-i="${i}" data-f="n" value="${esc(x.n)}" placeholder="Nom (ex. Netflix)" aria-label="Nom"><input class="am" inputmode="decimal" data-col="subs" data-i="${i}" data-f="amount" value="${x.amount?esc(x.amount):''}" placeholder="0" aria-label="Montant"><button class="x" data-a="cdel" data-col="subs" data-i="${i}" aria-label="Supprimer">×</button></div>
      <div class="f3"><label class="l">Jour du prélèvement<input class="am" inputmode="numeric" data-col="subs" data-i="${i}" data-f="day" value="${esc(x.day||'')}"></label><label class="l">Fréquence<select data-col="subs" data-i="${i}" data-f="freq"><option value="mensuel"${x.freq!=='annuel'?' selected':''}>Mensuel</option><option value="annuel"${x.freq==='annuel'?' selected':''}>Annuel</option></select></label>
      ${x.freq==='annuel'?`<label class="l">Mois<select data-col="subs" data-i="${i}" data-f="month">${MOF.map((mo,j)=>`<option value="${j+1}"${num(x.month||1)===j+1?' selected':''}>${mo}</option>`).join('')}</select></label>`:''}
      <label class="l">Catégorie<select data-col="subs" data-i="${i}" data-f="cat">${allDep().map(c=>`<option value="${c}"${(x.cat||'oblig')===c?' selected':''}>${lbl(c)}</option>`).join('')}</select></label></div>
      <label class="note" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-subon="${i}"${x.on!==false?' checked':''}> Actif (compté dans le budget et rappelé)</label>
      <p class="note" style="margin:2px 0 0;${n!==null&&n<=num(S.subRemind)&&x.on!==false?'color:var(--bad);font-weight:700':''}">${x.on===false?'En pause':d?`Prochain prélèvement : ${dfmt(d)} (${when(n)})`:''}</p></div>`}).join('')}
    <button class="add" style="margin-top:10px" data-a="cadd" data-col="subs">+ Nouvel abonnement</button></div></details>`;
  const plans=`<details class="sec" data-sec="plans"${op('plans')}><summary>${ic(SECIC['plans'])}<span class="st">${tname('plans')}</span>${S.plans.length?`<span class="num">${S.plans.length}</span>`:''}</summary><div class="in">
    <p class="note">Klarna, Alma, 4x sans frais… Indique le total et le nombre de mensualités : chaque échéance s'ajoute toute seule aux bons mois.</p>
    ${S.plans.map((p,i)=>{const done=p.start?Math.max(0,Math.min(num(p.count),mdiff(p.start,mk(new Date()))+1)):0;
      return`<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px"><div class="row" style="grid-template-columns:minmax(0,1fr) 44px"><input data-col="plans" data-i="${i}" data-f="n" value="${esc(p.n)}" placeholder="Nom (ex. Klarna – baskets)" aria-label="Nom"><button class="x" data-a="cdel" data-col="plans" data-i="${i}" aria-label="Supprimer">×</button></div>
      <div class="f3"><label class="l">Total<input class="am" inputmode="decimal" data-col="plans" data-i="${i}" data-f="total" value="${p.total?esc(p.total):''}"></label><label class="l">Mensualités<input class="am" inputmode="numeric" data-col="plans" data-i="${i}" data-f="count" value="${p.count?esc(p.count):''}"></label><label class="l">1re échéance<input type="month" data-col="plans" data-i="${i}" data-f="start" value="${esc(p.start||'')}"></label><label class="l">Catégorie<select data-col="plans" data-i="${i}" data-f="cat">${allDep().map(c=>`<option value="${c}"${(p.cat||'var')===c?' selected':''}>${lbl(c)}</option>`).join('')}</select></label></div>
      <p class="note" style="margin:6px 0 0">${num(p.count)?`${fmt2.format(num(p.total)/num(p.count))} / mois · ${done}/${num(p.count)} payées`:''}</p></div>`}).join('')}
    <button class="add" style="margin-top:10px" data-a="cadd" data-col="plans">+ Nouveau paiement fractionné</button></div></details>`;
  const planT=`<details class="sec" data-sec="plan"${op('plan')}><summary>${ic(SECIC['plan'])}<span class="st">${tname('plan')}</span></summary><div class="in"><p class="note">Fixe ton budget en début de mois, compare à la fin.</p>
    <div class="scroll"><table><thead><tr><th>Catégorie</th><th>Prévu</th><th>Réel</th><th>Écart</th></tr></thead><tbody>
    ${['rev',...SUMK].map(k=>{const real=k==='rev'?t.rev:t[k];const pl=m.plan[k];const d=pl!==undefined&&pl!==''?real-num(pl):null;
      const bad=d!==null&&((k==='rev'||k==='ep')?d<0:d>0);
      return`<tr><td>${lbl(k)}</td><td><input class="am" inputmode="decimal" data-plan="${k}" value="${pl!==undefined?esc(pl):''}" placeholder="–" aria-label="Prévu ${lbl(k)}"></td><td data-live="pr-${k}">${eur(real)}</td><td data-live="pd-${k}" class="${d===null?'':bad?'neg':'pos'}">${d===null?'–':sg(d)}</td></tr>`}).join('')}
    </tbody></table></div><button class="add" style="margin-top:10px" data-a="planfill">Remplir avec les % conseillés</button></div></details>`;
  const ai=sample?`<details class="sec" data-sec="ai"${op('ai')}><summary>${ic(SECIC['ai'])}<span class="st">${tname('ai')}</span></summary><div class="in"><p class="note">Un bilan clair de ton mois et des conseils concrets pour le suivant.</p>
    <div class="tools" style="margin:8px 0 0"><button class="pri" data-a="aimonth">Analyser ${esc(mlabel(cur))}</button>${aiCtl?'<button data-a="aistop">Arrêter</button>':''}</div><div class="ai" id="aiOut">${esc(aiOut['m'+cur]||'')}</div></div></details>`:'';
  const banner=empty&&!space?`<div class="banner"><p><b>Bienvenue sur Fincap !</b> Réponds à quelques questions et ton budget est prêt en 1 minute.</p><button class="pri" data-a="onb">Configurer mon budget</button></div>`:'';
  const up=upcoming(num(S.subRemind));
  const upB=up.length?`<div class="banner warn"><p><b>${up.length===1?'1 prélèvement à venir':up.length+' prélèvements à venir'} (${eur(up.reduce((a,o)=>a+num(o.x.amount),0))})</b><br>${up.map(o=>`${esc(o.x.n||'Abonnement')} : ${esc(fmt2.format(num(o.x.amount)))}, ${when(o.n)} (${dfmt(o.d)})`).join('<br>')}</p></div>`:'';
  return{head:`${banner}${alert}${upB}<div class="mnav"><button data-a="prev" aria-label="Mois précédent">‹</button><h2>${mlabel(cur)}</h2><button data-a="next" aria-label="Mois suivant">›</button></div>
    ${cur!==mk(new Date())?'<div class="tools"><button data-a="today">Revenir au mois actuel</button></div>':''}`,
    top,list:(()=>{const csv=sec('csv',tname('csv'),'','<p class="note">Exporte un relevé CSV depuis ta banque : les dépenses sont triées automatiquement.</p><button class="pri" data-a="csv">Choisir le fichier CSV</button>');
    const T={subs,plans,plan:planT,ai,csv,export:exportSec(),share:space?shareSec():''};const ids=uiOrder('detail').filter(id=>!hidden(id)),det=detF==='rec'?recView():ids.filter(id=>detF==='all'||(detF==='in'?id==='rev':id!=='rev')).map(card).join(''),tl=uiOrder('tools').filter(id=>!hidden(id)&&T[id]).map(id=>T[id]).join('');
    return`${spendBlock()}<div class="col"><div class="gh"><h3 class="grp ht">${ic('list')}${gname('detail')}</h3><button class="mini" data-a="cust" data-g="detail">Personnaliser</button></div>
    <div class="seg">${[['all','Tout'],['in','Entrées'],['out','Sorties'],['rec','Récurrents']].map(([k,l])=>`<button data-a="detf" data-f="${k}" class="${detF===k?'on':''}">${l}</button>`).join('')}</div>
    ${det}<div class="gh"><h3 class="grp ht">${ic('wallet')}${gname('tools')}</h3><button class="mini" data-a="cust" data-g="tools">Personnaliser</button></div>${tl||'<p class="note">Tout est masqué ici. Touche « Personnaliser » pour en réafficher.</p>'}</div>`})()}}
/* ================= personnalisation ================= */
const GROUPS={detail:{t:'Détail du mois',ids:()=>['rev',...allDep()]},tools:{t:'Paiements et suivi',ids:()=>['share','subs','plans','plan','ai','csv','export']}};
const TOOLN={subs:'Abonnements',plans:'Paiements en plusieurs fois',plan:'Prévu vs réel',ai:'Analyse de Claude',csv:'Importer un relevé bancaire',export:'Exporter en PDF ou Excel',share:'Partage et équilibre'};
const hidden=id=>S.ui.hide.includes(id);
function uiOrder(g){const all=GROUPS[g].ids(),o=(S.ui.order[g]||[]).filter(x=>all.includes(x));return[...o,...all.filter(x=>!o.includes(x))]}
function custHTML(g){const ids=uiOrder(g),n=ids.length;
  const rows=ids.map((id,i)=>{const cu=S.custom.find(x=>x.id===id),ci=S.custom.indexOf(cu),name=g==='tools'?tname(id):lbl(id),dflt=g==='tools'?TOOLN[id]:LBL[id];
    return`<div class="crow"><input type="checkbox" data-uihide="${id}"${hidden(id)?'':' checked'}${id==='rev'?' disabled':''} aria-label="Afficher">
    ${cu?`<div class="cfield"><input data-cust="${ci}" data-f="label" value="${esc(cu.label)}" aria-label="Nom de la catégorie"><select data-cust="${ci}" data-f="parent" aria-label="Comptée dans">${['oblig','var','form','inv','dons'].map(p=>`<option value="${p}"${cu.parent===p?' selected':''}>dans ${lbl(p)}</option>`).join('')}</select></div>`:`<div class="cfield"><input data-rename="${id}" value="${esc((S.ui.names||{})[id]||dflt)}" placeholder="${esc(dflt)}" aria-label="Nom"></div>`}
    <span class="cbtn"><button data-a="uimv" data-g="${g}" data-id="${id}" data-d="-1"${i?'':' disabled'} aria-label="Monter">↑</button><button data-a="uimv" data-g="${g}" data-id="${id}" data-d="1"${i<n-1?'':' disabled'} aria-label="Descendre">↓</button>${cu?`<button data-a="custdel" data-i="${ci}" aria-label="Supprimer la catégorie">×</button>`:''}</span></div>`}).join('');
  return`<h3>Personnaliser</h3><label class="l">Nom de la section<input data-rename="g-${g}" value="${esc(S.ui.names['g-'+g]||GROUPS[g].t)}" placeholder="${esc(GROUPS[g].t)}"></label><p class="note">Coche ce que tu veux voir, touche un nom pour le renommer, et change l'ordre avec les flèches.${g==='detail'?' Une catégorie masquée reste comptée dans ton budget.':''}</p>
  <div style="margin:10px 0">${rows}</div>
  ${g==='detail'?`<h4>Créer une catégorie</h4><div class="f3"><label class="l">Nom<input id="cu-n" placeholder="ex. Sorties, Sport, Voiture…"></label><label class="l">Comptée dans<select id="cu-p">${['oblig','var','form','inv','dons'].map(p=>`<option value="${p}"${p==='var'?' selected':''}>${LBL[p]}</option>`).join('')}</select></label></div><p class="note">Elle compte dans le pourcentage de la catégorie choisie (règle 50/20/10/10/10).</p><button class="pri" style="width:100%" data-a="custadd">Créer la catégorie</button>`:''}
  <div class="acts"><button data-a="uireset" data-g="${g}">Rétablir par défaut</button><button class="pri" data-a="close">Terminé</button></div>`}
let custG=null;
function reCust(){if(custG){const y=$('dlg').scrollTop;$('dlg').innerHTML=custHTML(custG);$('dlg').scrollTop=y}render()}
function impInfo(k){const t=totals(k),b=num(S.impBudget);return`Enveloppe ${eur(b)} / mois · utilisé ${eur(t.imp)} · ${t.imp<=b?'reste '+eur(b-t.imp):'dépassé de '+eur(t.imp-b)} · cagnotte cumulée ${eur(impPot(k))}`}

/* ================= vue : HISTORIQUE + BILAN ================= */
function vHist(){const all=monthsWithData();
  if(!all.length)return{top:`<h2 class="ht">${ic('bars')}Historique</h2><div class="empty">Remplis au moins un mois pour voir ton évolution.</div>`,list:''};
  const yrs=[...new Set(all.map(k=>k.slice(0,4)))];if(!yrs.includes(year))year=yrs[yrs.length-1];
  const ks=all.filter(k=>k.startsWith(year)),rows=ks.map(k=>({k,t:totals(k)}));
  const T={};['rev','out','ep',...DC,'var'].forEach(f=>T[f]=rows.reduce((s,r)=>s+(r.t[f]||0),0));
  const agg={};ks.forEach(k=>{const m=S.months[k];allDep().forEach(c=>(m.dep[c]||[]).forEach(r=>{const n=(r.n||'Sans nom').trim();const key=n.toLowerCase();agg[key]=agg[key]||{n,v:0,c};agg[key].v+=num(r.v)}));
    instFor(k).forEach(x=>{const key=x.n.toLowerCase();agg[key]=agg[key]||{n:x.n,v:0,c:x.cat};agg[key].v+=x.v})});
  const topE=Object.values(agg).sort((a,b)=>b.v-a.v).slice(0,5);
  const wk=Object.keys(S.worth).filter(k=>k.startsWith(year)).sort();
  const w0=wk.length?num(S.worth[wk[0]]):null,w1=wk.length?num(S.worth[wk[wk.length-1]]):null;
  const best=rows.slice().sort((a,b)=>b.t.ep-a.t.ep)[0];
  return{top:`<h2 class="ht">${ic('bars')}Bilan ${year} : ${eur(T.ep)} mis de côté</h2><p class="sub">${ks.length} mois remplis · taux d'épargne ${pct(T.rev?T.ep/T.rev:NaN)}</p>
    <div class="years">${yrs.map(y=>`<button class="${y===year?'pri':''}" data-a="year" data-y="${y}">${y}</button>`).join('')}</div>
    <div class="kpis"><div class="kpi"><small>Revenus</small><strong>${eur(T.rev)}</strong></div><div class="kpi"><small>Dépenses</small><strong>${eur(T.out)}</strong></div><div class="kpi"><small>Épargne</small><strong class="${T.ep<0?'neg':'pos'}">${eur(T.ep)}</strong></div><div class="kpi"><small>Meilleur mois</small><strong style="text-transform:capitalize">${best?esc(mshort(best.k)):'–'}</strong></div>${w0!==null?`<div class="kpi"><small>Patrimoine</small><strong>${eur(w1)}</strong><small>${wk.length>1?sg(w1-w0)+' sur l\'année':'1 relevé'}</small></div>`:''}</div>
    <div class="card" style="margin:16px 0"><div class="cbt"><h3 class="ht" style="margin:0">${ic('piggy','var(--ok)')}Épargne mois par mois</h3></div>
    <div class="seg" style="margin:10px 0">${[[6,'6 mois'],[12,'1 an'],[0,'Tout']].map(([k,l])=>`<button data-a="epper" data-p="${k}" class="${epPer===k?'on':''}">${l}</button>`).join('')}</div>
    <p class="note" style="margin:0"><span style="color:var(--acc2);font-weight:800">- - -</span> Ton objectif : ${eur((()=>{const ks=monthsWithData().slice(epPer?-epPer:0);return ks.length?ks.reduce((a,k)=>a+totals(k).rev*num(S.targets.ep)/100,0)/ks.length:0})())} par mois · vert : objectif atteint · orange : en dessous · rouge : négatif</p>
    <div class="fig" style="min-height:240px"><svg data-chart="ep" role="img" aria-label="Épargne par mois"></svg></div></div>
    <div class="legend">${SUMK.map(k=>`<span><i class="dot" style="background:var(--c-${k})"></i>${lbl(k)}</span>`).join('')}</div>
    <div class="fig" style="margin-top:10px"><svg data-chart="hist" role="img" aria-label="Répartition des revenus par mois"></svg></div>`,
   list:`<div class="col" style="margin-top:20px">${sec('h-top','Plus grosses dépenses de '+year,'',`<table><tbody>${topE.map(e=>`<tr><td>${esc(e.n)} <span class="note">${lbl(e.c)||''}</span></td><td>${eur(e.v)}</td></tr>`).join('')||'<tr><td class="note">Aucune dépense</td></tr>'}</tbody></table>`)}${sec('h-cat','Par catégorie','',`<div class="cats">${['oblig','var','imp','form','inv','dons'].map(c=>{const v=c==='var'?T.varOnly??(T.var-T.imp):T[c];const vv=c==='var'?T.var-T.imp:v;return`<div class="cat" style="grid-template-columns:14px minmax(0,1fr) auto auto"><span class="dot" style="background:var(--c-${c})"></span><b>${lbl(c)}</b><span class="num">${eur(vv)}</span><span class="pc">${pct(T.rev?vv/T.rev:NaN)}</span></div>`}).join('')}</div>`)}${sec('h-tab','Tous les mois','',`<div class="scroll"><table><thead><tr><th>Mois</th><th>Revenus</th><th>Dépenses</th><th>Épargne</th><th>Taux</th>${TK.slice(0,4).map(k=>`<th>${lbl(k)}</th>`).join('')}</tr></thead><tbody>
   ${rows.slice().reverse().map(({k,t})=>`<tr class="click" data-a="goto" data-k="${k}"><td style="text-transform:capitalize">${mlabel(k)}</td><td>${eur(t.rev)}</td><td>${eur(t.out)}</td><td class="${t.ep<0?'neg':''}">${eur(t.ep)}</td><td>${pct(t.rev?t.ep/t.rev:NaN)}</td>${TK.slice(0,4).map(c=>{const p=t.rev?t[c]/t.rev:0;return`<td style="color:${gcol(grade(c,p,k))}">${pct(p)}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`)}</div>`}}
function drawHist(s){const ks=monthsWithData().filter(k=>k.startsWith(year));const W=s.clientWidth,H=s.clientHeight;if(!W||!ks.length){s.innerHTML='';return}
  const D=ks.map(k=>({k,t:totals(k)}));const max=Math.max(1,...D.map(d=>Math.max(d.t.rev,d.t.out)));
  const sm=W<520,pl=sm?6:56,pb=26,pt=10,iw=W-pl-6,ih=H-pb-pt,step=iw/D.length,bw=Math.min(64,step*.62);
  let g='';[0,.5,1].forEach(f=>{const y=pt+ih-f*ih;g+=`<line x1="${pl}" x2="${W-6}" y1="${y}" y2="${y}" style="stroke:var(--line)"/>`+(sm?'':`<text x="${pl-8}" y="${y+4}" text-anchor="end" font-size="12" style="fill:var(--mute)">${esc(eur(max*f))}</text>`)});
  D.forEach((d,i)=>{let y=pt+ih;const x=pl+i*step+(step-bw)/2;
    SUMK.forEach(k=>{const v=Math.max(0,d.t[k]);if(!v)return;const h=v/max*ih;y-=h;g+=`<rect x="${x}" y="${y}" width="${bw}" height="${h}" style="fill:var(--c-${k})"><title>${lbl(k)} ${esc(eur(v))}</title></rect>`});
    if(!sm||D.length<7||i%2===0)g+=`<text x="${x+bw/2}" y="${H-6}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${mshort(d.k)}</text>`});
  s.innerHTML=g}

/* ================= vue : OBJECTIFS ================= */
function vGoals(){const G=S.goals;const tot=G.reduce((s,g)=>s+goalSaved(g),0),tg=G.reduce((s,g)=>s+num(g.target),0);
  const liv=S.assets.filter(a=>a.type===TYPES[0]).reduce((s,a)=>s+num(a.val),0),ob=avgOblig(),cover=ob?liv/ob:0;
  const items=G.map((g,i)=>{const p=num(g.target)?Math.min(1,goalSaved(g)/num(g.target)):0;
    return`<div class="card"><div class="row" style="grid-template-columns:minmax(0,1fr) 44px"><input data-col="goals" data-i="${i}" data-f="n" value="${esc(g.n)}" placeholder="Nom de l'objectif" aria-label="Nom"><button class="x" data-a="cdel" data-col="goals" data-i="${i}" aria-label="Supprimer">×</button></div>
    <div class="f3"><label class="l">Objectif<input class="am" inputmode="decimal" data-col="goals" data-i="${i}" data-f="target" value="${g.target?esc(g.target):''}"></label>${g.link?`<label class="l">Déjà épargné<span class="linked">${eur(goalSaved(g))}</span></label>`:`<label class="l">Déjà épargné<input class="am" inputmode="decimal" data-col="goals" data-i="${i}" data-f="saved" value="${g.saved?esc(g.saved):''}"></label>`}<label class="l">Échéance<input type="month" data-col="goals" data-i="${i}" data-f="due" value="${esc(g.due||'')}"></label>
    <label class="l" style="grid-column:1/-1">Relié à un livret ou un placement<select data-col="goals" data-i="${i}" data-f="link"><option value="">Non, je saisis le montant moi-même</option>${S.assets.map(a=>`<option value="a:${esc(a.id)}"${g.link==='a:'+a.id?' selected':''}>${esc(a.n||'Sans nom')} (${eur(num(a.val))})</option>`).join('')}${S.invest.map(x=>`<option value="i:${esc(x.id)}"${g.link==='i:'+x.id?' selected':''}>${esc(x.n||'Sans nom')} (${eur(num(x.val))})</option>`).join('')}</select></label></div>
    <div class="bar"><i style="width:${p*100}%"></i></div><p class="note">${goalNote(g)}</p></div>`}).join('');
  return{top:`<h2 class="ht">${ic('target')}Objectifs d'épargne</h2><p class="sub">${G.length?`${eur(tot)} épargnés sur ${eur(tg)} visés`:'Voyage, permis, fonds d\'urgence… fixe une cible et une date, je calcule combien mettre de côté chaque mois.'}</p>
    <div class="kpis"><div class="kpi"><small>Fonds d'urgence</small><strong class="${cover>=3?'pos':cover>=1?'':'neg'}">${ob?cover.toFixed(1).replace('.',',')+' mois':'–'}</strong><small>${ob?`${eur(liv)} sur livrets ÷ ${eur(ob)} de charges fixes / mois · cible 3 à 6 mois`:'Ajoute un placement « Livret / épargne » dans Patrimoine'}</small></div>
    ${ob?`<div class="kpi"><small>Pour 3 mois de sécurité</small><strong>${eur(Math.max(0,ob*3-liv))}</strong><small>à mettre de côté</small></div><div class="kpi"><small>Pour 6 mois</small><strong>${eur(Math.max(0,ob*6-liv))}</strong><small>à mettre de côté</small></div>`:''}</div>`,
   list:`<div class="grid" style="margin-top:8px">${items}<button class="add" style="min-height:120px" data-a="cadd" data-col="goals">+ Nouvel objectif</button></div>${motivation()}`}}
function goalNote(g){const sv=goalSaved(g),p=num(g.target)?Math.min(1,sv/num(g.target)):0;let need='';
  if(g.due&&num(g.target)>sv){const left=mdiff(mk(new Date()),g.due);need=left>0?`${eur((num(g.target)-sv)/left)} / mois pendant ${left} mois`:'Échéance dépassée'}
  return`${pct(p)} atteint${need?' · '+need:''}`}

/* ================= vue : TRADING ================= */
function jStats(J){const n=J.length,w=J.filter(t=>num(t.pnl)>0),l=J.filter(t=>num(t.pnl)<0);
  const gw=w.reduce((s,t)=>s+num(t.pnl),0),gl=l.reduce((s,t)=>s+num(t.pnl),0);
  const Rs=J.map(rMult).filter(x=>x!==null),RR=J.map(rrPlan).filter(x=>x!==null);
  return{n,wr:n?w.length/n:NaN,pnl:gw+gl,aw:w.length?gw/w.length:0,al:l.length?gl/l.length:0,pf:gl?gw/-gl:(gw?Infinity:NaN),
    r:Rs.length?Rs.reduce((a,b)=>a+b,0)/Rs.length:NaN,rr:RR.length?RR.reduce((a,b)=>a+b,0)/RR.length:NaN}}
function rMult(t){const e=num(t.entry),sl=num(t.sl),x=num(t.exit);if(!e||!sl||!x||e===sl)return null;const risk=Math.abs(e-sl);return(t.dir==='Vente'?e-x:x-e)/risk}
function rrPlan(t){const e=num(t.entry),sl=num(t.sl),tp=num(t.tp);if(!e||!sl||!tp||e===sl)return null;return Math.abs(tp-e)/Math.abs(e-sl)}
const f1=v=>isFinite(v)?v.toFixed(2).replace('.',','):'–';
function groupBy(J,key){const g={};J.forEach(t=>{const k=key(t)||'—';g[k]=g[k]||[];g[k].push(t)});return Object.entries(g).map(([k,a])=>({k,...jStats(a)})).sort((a,b)=>b.pnl-a.pnl)}
function vTrade(){const J=S.journal.slice().sort((a,b)=>(b.d||'').localeCompare(a.d||'')),st=jStats(J);
  const T=S.trades,dep=T.reduce((s,t)=>s+num(t.dep),0),ret=T.reduce((s,t)=>s+num(t.ret),0),mp=T.reduce((s,t)=>s+num(t.pnl),0);
  const gt=(rows,lab)=>`<div class="card"><h3>${lab}</h3><div class="scroll"><table style="margin-top:6px"><thead><tr><th></th><th>Trades</th><th>Réussite</th><th>Résultat</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.k)}</td><td>${r.n}</td><td>${pct(r.wr)}</td><td class="${r.pnl<0?'neg':'pos'}">${sg(r.pnl)}</td></tr>`).join('')}</tbody></table></div></div>`;
  const ses=groupBy(J,t=>t.session),emo=groupBy(J,t=>t.emo),plan=groupBy(J,t=>t.plan==='non'?'Plan non respecté':t.plan==='oui'?'Plan respecté':'');
  const bestS=ses.filter(s=>s.k!=='—')[0];
  return{top:`<h2>Journal de trading</h2><p class="sub">${st.n?`${st.n} trades · ${bestS?'meilleure session : '+esc(bestS.k):''}`:'Note chaque trade XAU/USD : l\'app calcule ton taux de réussite, ton R moyen et tes meilleures sessions.'}</p>
    <div class="kpis"><div class="kpi"><small>Résultat</small><strong class="${st.pnl<0?'neg':'pos'}">${st.n?sg(st.pnl):'–'}</strong></div><div class="kpi"><small>Taux de réussite</small><strong>${pct(st.wr)}</strong></div><div class="kpi"><small>R moyen réalisé</small><strong>${f1(st.r)}</strong></div><div class="kpi"><small>Ratio gain/risque prévu</small><strong>${f1(st.rr)}</strong></div><div class="kpi"><small>Profit factor</small><strong>${f1(st.pf)}</strong></div><div class="kpi"><small>Gain moyen / perte moy.</small><strong style="font-size:20px">${eur(st.aw)} / ${eur(st.al)}</strong></div></div>
    <div class="tools"><button class="pri" data-a="jnew">+ Nouveau trade</button>${sample&&st.n?'<button data-a="aitrade">Analyser mon journal avec Claude</button>':''}${aiCtl?'<button data-a="aistop">Arrêter</button>':''}</div>
    <div class="ai" id="aiOutT">${esc(aiOut.trade||'')}</div>
    ${st.n?`<h4>Résultat par heure d'ouverture</h4><div class="fig s"><svg data-chart="hour" role="img" aria-label="Résultat par heure"></svg></div>`:''}`,
   list:`${J.length?`<div class="scroll" style="margin-top:16px"><table><thead><tr><th>Date</th><th>Sens</th><th>Lot</th><th>Session</th><th>R</th><th>Résultat</th></tr></thead><tbody>
    ${J.map(t=>{const r=rMult(t);return`<tr class="click" data-a="jedit" data-id="${esc(t.id)}"><td>${esc((t.d||'').replace('T',' '))} <span class="note">${esc(t.sym||'')}</span></td><td>${esc(t.dir||'')}</td><td>${esc(t.lot||'')}</td><td>${esc(t.session||'')}</td><td>${r===null?'–':f1(r)}</td><td class="${num(t.pnl)<0?'neg':'pos'}">${sg(num(t.pnl))}</td></tr>`}).join('')}</tbody></table></div>
    <div class="grid" style="margin-top:16px">${gt(ses,'Par session')}${gt(emo,'Par émotion')}${plan.some(p=>p.k!=='—')?gt(plan.filter(p=>p.k!=='—'),'Respect du plan'):''}</div>`:''}
    <h3 style="margin:28px 0 4px">Suivi mensuel du compte</h3><p class="note">Versements, retraits et résultat global par mois.</p>
    <div class="kpis"><div class="kpi"><small>Capital estimé</small><strong>${eur(dep-ret+mp)}</strong></div><div class="kpi"><small>Résultat cumulé</small><strong class="${mp<0?'neg':'pos'}">${sg(mp)}</strong></div><div class="kpi"><small>Rendement / versé</small><strong>${dep?pct(mp/dep):'–'}</strong></div></div>
    ${T.length?'<div class="fig s"><svg data-chart="trade" role="img" aria-label="Gain ou perte par mois"></svg></div>':''}
    <div class="grid" style="margin-top:12px">${T.map((t,i)=>`<div class="card"><div class="f3"><label class="l">Mois<input type="month" data-col="trades" data-i="${i}" data-f="m" value="${esc(t.m||'')}"></label><label class="l">Versé<input class="am" inputmode="decimal" data-col="trades" data-i="${i}" data-f="dep" value="${t.dep?esc(t.dep):''}"></label><label class="l">Retiré<input class="am" inputmode="decimal" data-col="trades" data-i="${i}" data-f="ret" value="${t.ret?esc(t.ret):''}"></label><label class="l">Gain / perte<input class="am" inputmode="decimal" data-col="trades" data-i="${i}" data-f="pnl" value="${t.pnl?esc(t.pnl):''}" placeholder="-120"></label></div>
    <div class="row" style="grid-template-columns:minmax(0,1fr) 44px;margin:8px 0 0"><input data-col="trades" data-i="${i}" data-f="note" value="${esc(t.note||'')}" placeholder="Note" aria-label="Note"><button class="x" data-a="cdel" data-col="trades" data-i="${i}" aria-label="Supprimer">×</button></div></div>`).join('')}
    <button class="add" style="min-height:100px" data-a="cadd" data-col="trades">+ Ajouter un mois</button></div>`}}
function guessSession(d){const h=d?+(d.split('T')[1]||'').slice(0,2):NaN;if(!isFinite(h))return'';return h>=9&&h<14?'Londres':h>=14&&h<18?'Londres / New York':h>=18&&h<23?'New York':'Asie'}
function jForm(t){const o=(a,v)=>a.map(x=>`<option${x===v?' selected':''}>${x}</option>`).join('');
  return`<h3>${t.id?'Modifier le trade':'Nouveau trade'}</h3><form id="jf" class="f3" onsubmit="return false">
  <label class="l">Date et heure<input type="datetime-local" name="d" value="${esc(t.d||'')}"></label>
  <label class="l">Actif<input name="sym" value="${esc(t.sym||'XAU/USD')}"></label>
  <label class="l">Sens<select name="dir">${o(['Achat','Vente'],t.dir||'Achat')}</select></label>
  <label class="l">Lot<input name="lot" inputmode="decimal" value="${esc(t.lot||'')}"></label>
  <label class="l">Entrée<input name="entry" inputmode="decimal" value="${esc(t.entry||'')}"></label>
  <label class="l">Stop loss<input name="sl" inputmode="decimal" value="${esc(t.sl||'')}"></label>
  <label class="l">Take profit<input name="tp" inputmode="decimal" value="${esc(t.tp||'')}"></label>
  <label class="l">Sortie<input name="exit" inputmode="decimal" value="${esc(t.exit||'')}"></label>
  <label class="l">Résultat (€)<input name="pnl" inputmode="decimal" value="${esc(t.pnl||'')}" placeholder="-80 ou 150"></label>
  <label class="l">Session<select name="session"><option value="">Auto</option>${o(SESS,t.session)}</select></label>
  <label class="l">Émotion<select name="emo"><option value="">—</option>${o(EMOS,t.emo)}</select></label>
  <label class="l">Plan respecté ?<select name="plan"><option value="">—</option><option value="oui"${t.plan==='oui'?' selected':''}>Oui</option><option value="non"${t.plan==='non'?' selected':''}>Non</option></select></label>
  <label class="l" style="grid-column:1/-1">Setup / stratégie<input name="setup" value="${esc(t.setup||'')}" placeholder="ex. cassure, retest, news CPI…"></label>
  <label class="l" style="grid-column:1/-1">Notes<textarea name="note">${esc(t.note||'')}</textarea></label>
  ${assets?`<label class="l" style="grid-column:1/-1">Capture d'écran<input type="file" name="img" accept="image/*"></label>`:''}
  </form>${t.img?`<img class="shot" src="/_blob/${encodeURIComponent(t.img)}" alt="Capture du trade">`:''}
  <p class="note" id="jmsg"></p>
  <div class="acts">${t.id?'<button data-a="jdel">Supprimer</button>':''}<button data-a="close">Annuler</button><button class="pri" data-a="jsave">Enregistrer</button></div>`}
let jEdit=null;

/* ================= vue : PATRIMOINE + SIMULATEUR ================= */
function vAssets(){const A=S.assets,iv=invVal(),own=ownVal(),val=own+iv;
  const by={};A.forEach(a=>{by[a.type]=(by[a.type]||0)+num(a.val)});if(iv)by['Investissements']=iv;
  const split=Object.entries(by).filter(e=>e[1]).sort((a,b)=>b[1]-a[1]).map(([t,v])=>`<div class="cat" style="grid-template-columns:minmax(0,1fr) auto auto"><b>${esc(t)}</b><span class="num">${eur(v)}</span><span class="pc">${pct(val?v/val:0)}</span><div class="meter" style="grid-column:1/-1"><i style="width:${val?Math.max(0,v/val*100):0}%;background:var(--c-oblig)"></i></div></div>`).join('');
  const liv=by[TYPES[0]]||0,ob=avgOblig(),wk=Object.keys(S.worth).sort();
  const items=A.map((a,i)=>sec('a-'+(a.id||i),esc(a.n||'Sans nom'),eur(num(a.val)),`<div class="row" style="grid-template-columns:minmax(0,1fr) 44px"><input data-col="assets" data-i="${i}" data-f="n" value="${esc(a.n)}" placeholder="Nom (ex. Livret A, appartement…)" aria-label="Nom"><button class="x" data-a="cdel" data-col="assets" data-i="${i}" aria-label="Supprimer">×</button></div>
    <div class="f3"><label class="l">Type<select data-col="assets" data-i="${i}" data-f="type">${TYPES.map(t=>`<option${t===a.type?' selected':''}>${t}</option>`).join('')}</select></label><label class="l">Valeur actuelle<input class="am" inputmode="decimal" data-col="assets" data-i="${i}" data-f="val" value="${a.val?esc(a.val):''}"></label></div>${(()=>{const pl=plafOf(a);if(!pl)return'';const r=num(a.val)/pl.v;return`<div class="bar"><i style="width:${Math.min(100,r*100)}%;background:var(--acc)"></i></div><p class="note">${pct(r)} du plafond ${pl.n} (${eur(pl.v)})${r>=1?' : plafond atteint, pense à un autre placement':` · encore ${eur(pl.v-num(a.val))} possibles`}</p>`})()}`)).join('');
  return{top:`<h2 class="ht">${ic('bank')}Patrimoine</h2><p class="sub">Tout ce que tu possèdes : livrets, biens, et tes investissements.</p>
   <div class="kpis"><div class="kpi"><small>Valeur totale</small><strong>${eur(val)}</strong></div><div class="kpi"><small>Dont investissements</small><strong>${eur(iv)}</strong></div><div class="kpi"><small>Fonds d'urgence</small><strong>${ob?(liv/ob).toFixed(1).replace('.',',')+' mois':'–'}</strong><small>livrets ÷ charges fixes</small></div></div>
   ${wk.length>1?`<h4>Évolution</h4><div class="fig s"><svg data-chart="worth" role="img" aria-label="Évolution du patrimoine"></svg></div>`:''}
   ${split?`<div class="cats" style="max-width:640px;margin-top:10px">${split}</div>`:''}`,
   list:`<div class="col"><h3 class="grp ht">${ic('bank')}Mes biens et livrets</h3>${items}<button class="add" style="min-height:56px" data-a="cadd" data-col="assets">+ Ajouter un livret ou un bien</button>
   <p class="note">Tes placements en bourse, crypto, etc. se gèrent dans l'onglet Investissements et sont ajoutés ici automatiquement.</p></div>`}}

/* ================= vue : INVESTISSEMENTS ================= */
function vInvest(){const I=S.invest,v=invVal(),p=invTot(),g=v-p,t=totals(cur),thisM=totals(mk(new Date())).inv,R=totals(mk(new Date())).rev,tg=R*num(S.targets.inv)/100;
  const hk=Object.keys(S.invHist).sort();
  const by={};I.forEach(x=>{by[x.type]=(by[x.type]||0)+num(x.val)});
  const split=Object.entries(by).filter(e=>e[1]).sort((a,b)=>b[1]-a[1]).map(([k,x])=>`<div class="cat" style="grid-template-columns:minmax(0,1fr) auto auto"><b>${esc(k)}</b><span class="num">${eur(x)}</span><span class="pc">${pct(v?x/v:0)}</span><div class="meter" style="grid-column:1/-1"><i style="width:${v?x/v*100:0}%;background:var(--c-oblig)"></i></div></div>`).join('');
  const items=I.map((x,i)=>{const pd=invPaid(x),d=num(x.val)-pd,pc=pd?d/pd:NaN,ops=x.ops||[];
    return sec('i-'+x.id,`${esc(x.n||'Sans nom')}<span class="note" style="display:block;font-weight:400">${esc(x.type||'')}${x.env?' · '+esc(x.env):''}</span>`,`${eur(num(x.val))}<span class="${d<0?'neg':'pos'}" style="display:block;font-size:13px;text-align:right">${pd?sg(d)+' ('+pct(pc)+')':''}</span>`,
    `<div class="f3"><label class="l">Montant versé<input class="am" inputmode="decimal" id="va-${i}" placeholder="0 €"></label><label class="l">Date<input type="date" id="vd-${i}" value="${today()}"></label></div>
    <label class="note" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="vb-${i}" checked> Compter aussi dans mon budget du mois</label>
    <button class="pri" style="margin-top:8px;width:100%" data-a="vadd" data-i="${i}">Ajouter un versement</button>
    ${sec('iv-'+x.id,`Versements · ${eur(pd)} au total`,'',`${num(x.init)?`<div class="ro"><span>Avant Fincap</span><span class="num">${eur(num(x.init))}</span></div>`:''}${ops.slice().reverse().map(o=>{const j=ops.indexOf(o);return`<div class="ro"><span>${o.d?esc(o.d.split('-').reverse().join('/')):'Avant'}</span><span class="num">${esc(fmt2.format(num(o.amt)))} <button class="x" style="min-height:32px;min-width:32px;font-size:16px" data-a="vdel" data-i="${i}" data-j="${j}" aria-label="Supprimer le versement">×</button></span></div>`}).join('')||'<p class="note">Aucun versement noté.</p>'}`)}
    ${sec('ie-'+x.id,'Modifier le placement','',`<div class="row" style="grid-template-columns:minmax(0,1fr) 44px"><input data-col="invest" data-i="${i}" data-f="n" value="${esc(x.n)}" placeholder="Nom (ex. ETF MSCI World)" aria-label="Nom"><button class="x" data-a="cdel" data-col="invest" data-i="${i}" aria-label="Supprimer">×</button></div>
    <div class="f3"><label class="l">Type<select data-col="invest" data-i="${i}" data-f="type">${ITYPES.map(o=>`<option${o===x.type?' selected':''}>${o}</option>`).join('')}</select></label><label class="l">Enveloppe<select data-col="invest" data-i="${i}" data-f="env">${ENVS.map(o=>`<option${o===x.env?' selected':''}>${o}</option>`).join('')}</select></label>
    <label class="l">Valeur actuelle<input class="am" inputmode="decimal" data-col="invest" data-i="${i}" data-f="val" value="${x.val?esc(x.val):''}"></label><label class="l">Déjà investi avant Fincap<input class="am" inputmode="decimal" data-col="invest" data-i="${i}" data-f="init" value="${x.init?esc(x.init):''}" placeholder="0 €"></label></div>
    <p class="note">« Déjà investi avant Fincap » : le total que tu avais versé avant de commencer à noter ici. Sans lui, la performance serait fausse.</p>`)}`)}).join('');
  const envs={};I.forEach(x=>{const e=x.env||'Autre';envs[e]=envs[e]||{p:0,v:0};envs[e].p+=invPaid(x);envs[e].v+=num(x.val)});
  const envT=Object.entries(envs).map(([e,o])=>{const g=o.v-o.p;return`<div class="ro" style="flex-wrap:wrap"><span><b style="color:var(--ink)">${esc(e)}</b> · versé ${eur(o.p)}</span><span class="num">${eur(o.v)} <span class="${g<0?'neg':'pos'}">${o.p?pct(g/o.p):''}</span></span>${e==='PEA'?`<span class="note" style="flex-basis:100%">Plafond de versements : ${eur(o.p)} / 150 000 € (${pct(o.p/150000)})</span>`:''}</div>`}).join('');
  const sm=S.sim,res=simulate();
  return{top:`<h2 class="ht">${ic('trend')}Investissements</h2><p class="sub">Suis tes placements : ce que tu as versé, ce que ça vaut, et ta performance.</p>
   <div class="kpis"><div class="kpi"><small>Valeur actuelle</small><strong>${eur(v)}</strong></div><div class="kpi"><small>Total versé</small><strong>${eur(p)}</strong></div><div class="kpi"><small>Plus-value</small><strong class="${g<0?'neg':'pos'}">${sg(g)}</strong><small>${p?pct(g/p):''}</small></div>
   <div class="kpi"><small>Investi ce mois-ci</small><strong>${eur(thisM)}</strong><small>${R?`objectif ${eur(tg)} (${num(S.targets.inv)} %)`:''}</small></div></div>
   ${hk.length>1?`<h4>Valeur et versements</h4><div class="fig s"><svg data-chart="inv" role="img" aria-label="Valeur des investissements dans le temps"></svg></div><div class="legend"><span><i class="dot" style="background:var(--c-ep)"></i>Valeur</span><span><i class="dot" style="background:var(--mute)"></i>Versé</span></div>`:''}`,
   list:`<div class="col"><h3 class="grp ht">${ic('chart')}Mes placements</h3>${items}<button class="add" style="min-height:56px" data-a="cadd" data-col="invest">+ Ajouter un placement</button>
   ${envT?sec('i-env','Par enveloppe','',envT+'<p class="note">Plafonds en vigueur fin 2026, à vérifier sur service-public.fr.</p>'):''}
   ${split?sec('i-split','Répartition','',`<div class="cats">${split}</div>`):''}
   <details class="sec" data-sec="sim"${op('sim')}><summary>${ic('calc')}<span class="st">Simulateur : combien j'aurai dans X ans ?</span></summary><div class="in"><p class="note">Par défaut : ta valeur actuelle et ton rythme d'investissement réel. Change les chiffres pour tester d'autres scénarios.</p>
   <div class="f3"><label class="l">Capital de départ<input class="am" inputmode="decimal" data-sim="init" value="${esc(sm.init)}" placeholder="${Math.round(v)}"></label><label class="l">Versement / mois<input class="am" inputmode="decimal" data-sim="monthly" value="${esc(sm.monthly)}" placeholder="${Math.round(avgInv())}"></label><label class="l">Rendement annuel (%)<input class="am" inputmode="decimal" data-sim="rate" value="${esc(sm.rate)}"></label><label class="l">Durée (années)<input class="am" inputmode="numeric" data-sim="years" value="${esc(sm.years)}"></label></div>
   <div id="simOut">${simOut(res)}</div><div class="fig s"><svg data-chart="sim" role="img" aria-label="Projection du capital"></svg></div>
   <p class="note">Simulation indicative : les rendements réels varient et ne sont pas garantis.</p></div></details></div>`}}
function avgEp(){const ks=monthsWithData().slice(-3);return ks.length?ks.reduce((s,k)=>s+totals(k).ep,0)/ks.length:0}
function simulate(){const s=S.sim;const init=s.init===''?invVal():num(s.init),mo=s.monthly===''?Math.round(avgInv()):num(s.monthly),r=num(s.rate)/100/12,n=Math.min(600,Math.max(1,Math.round(num(s.years)*12)));
  let v=init,paid=init;const pts=[{y:0,v,paid}];for(let i=1;i<=n;i++){v=v*(1+r)+mo;paid+=mo;if(i%12===0||i===n)pts.push({y:i/12,v,paid})}return{v,paid,pts,mo}}
const simOut=r=>`<div class="kpis"><div class="kpi"><small>Capital final</small><strong>${eur(r.v)}</strong></div><div class="kpi"><small>Total versé</small><strong>${eur(r.paid)}</strong></div><div class="kpi"><small>Intérêts gagnés</small><strong class="pos">${sg(r.v-r.paid)}</strong></div></div>`;

/* ================= vue : RÉGLAGES ================= */
function vOpts(){const t=S.targets,s=TK.reduce((a,k)=>a+num(t[k]),0);
  return{top:`<h2 class="ht">${ic('gear')}Réglages</h2><p class="sub">Répartition conseillée, alertes, imprévus, import et sauvegarde.</p>`,
   list:`<div class="grid" style="margin-top:18px"><div class="card"><h3>Répartition conseillée</h3>
   <div class="f3" style="margin-top:10px">${TK.map(k=>`<label class="l">${lbl(k)} (%)<input class="am" inputmode="decimal" data-tg="${k}" value="${esc(t[k])}"></label>`).join('')}</div>
   <p class="note" id="tsum">Total : ${s} %${s!==100?' (devrait faire 100 %)':''}</p>
   <p class="note">Charges fixes et vie quotidienne (imprévus compris) : vert sous le %, orange jusqu'à 5 points au-dessus. Se former, investir, épargne : vert si le % est atteint, orange jusqu'à 5 points en dessous.</p></div>
   <div class="card"><h3>Alertes et imprévus</h3><div class="f3" style="margin-top:10px"><label class="l">Alerte à (% du budget vie quotidienne)<input class="am" inputmode="decimal" data-opt="alertAt" value="${esc(S.alertAt)}"></label><label class="l">Enveloppe imprévus / mois (€)<input class="am" inputmode="decimal" data-opt="impBudget" value="${esc(S.impBudget)}"></label><label class="l">Rappel abonnements (jours avant)<input class="am" inputmode="numeric" data-opt="subRemind" value="${esc(S.subRemind)}"></label></div>
   <p class="note">L'enveloppe imprévus est une réserve : ce que tu n'utilises pas un mois s'ajoute à la cagnotte pour les mois difficiles.</p></div>
   <div class="card"><h3>Import bancaire</h3><p class="note">Exporte un relevé CSV depuis l'appli ou le site de ta banque, puis importe-le : les dépenses sont triées automatiquement. Quand tu corriges une catégorie, l'app retient le mot-clé.</p><button class="pri" data-a="csv">Importer un relevé CSV</button>
   <h4>Règles de tri (${S.rules.length})</h4>${S.rules.map((r,i)=>`<div class="row" style="grid-template-columns:minmax(0,1fr) 130px 44px"><input data-col="rules" data-i="${i}" data-f="kw" value="${esc(r.kw)}" aria-label="Mot-clé"><select data-col="rules" data-i="${i}" data-f="cat">${['rev',...allDep(),'skip'].map(c=>`<option value="${c}"${r.cat===c?' selected':''}>${lbl(c)}</option>`).join('')}</select><button class="x" data-a="cdel" data-col="rules" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('')}
   <button class="add" data-a="cadd" data-col="rules">+ Ajouter une règle</button></div>
   ${SBC?`<div class="card"><h3 class="ht">${ic('users')}Mon compte</h3><p class="note">Connecté en tant que <b style="color:var(--ink)">${esc(SBU&&SBU.email||'')}</b>. Tes données sont sauvegardées en ligne et synchronisées sur tous tes appareils.</p><button data-a="sbout">${armed==='sbout'?'Confirmer la déconnexion':'Se déconnecter'}</button></div>`:''}
   <div class="card"><h3>Sauvegarde</h3><p class="note">Copie tes données pour les garder ailleurs, ou colle une sauvegarde pour la restaurer.</p>
   <textarea class="mono" id="io" aria-label="Données"></textarea><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button data-a="exp">Copier mes données</button><button data-a="imp">${armed==='imp'?'Confirmer : tout remplacer':'Restaurer depuis le texte'}</button></div><p class="note" id="iomsg"></p></div></div>`}}

/* ================= graphiques ================= */
function bars(s,labels,vals,{signed=true,fmtv=eur}={}){const W=s.clientWidth,H=s.clientHeight;if(!W||!vals.length){s.innerHTML='';return}
  const max=Math.max(1,...vals.map(Math.abs));const pt=12,pb=24,ih=H-pt-pb,base=signed?pt+ih/2:pt+ih,sc=signed?ih/2:ih,step=(W-12)/vals.length,bw=Math.max(3,Math.min(44,step*.62));
  let g=`<line x1="6" x2="${W-6}" y1="${base}" y2="${base}" style="stroke:var(--mute)"/>`;const ev=Math.ceil(vals.length/(W/46));
  vals.forEach((v,i)=>{const h=Math.abs(v)/max*sc,x=6+i*step+(step-bw)/2;
    if(v)g+=`<rect x="${x}" y="${v>=0?base-h:base}" width="${bw}" height="${h}" style="fill:var(--${v>=0?'ok':'bad'})"><title>${esc(labels[i])} : ${esc(fmtv(v))}</title></rect>`;
    if(i%ev===0)g+=`<text x="${x+bw/2}" y="${H-6}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${esc(labels[i])}</text>`});
  s.innerHTML=g}
function lines(s,labels,series){const W=s.clientWidth,H=s.clientHeight;if(!W||!labels.length){s.innerHTML='';return}
  const all=series.flatMap(x=>x.v),max=Math.max(1,...all),min=Math.min(0,...all);const pl=W<520?6:64,pt=12,pb=24,iw=W-pl-14,ih=H-pt-pb;
  const X=i=>pl+(labels.length<2?iw/2:i/(labels.length-1)*iw),Y=v=>pt+ih-(v-min)/(max-min||1)*ih;
  let g='';[0,.5,1].forEach(f=>{const v=min+(max-min)*f,y=Y(v);g+=`<line x1="${pl}" x2="${W-6}" y1="${y}" y2="${y}" style="stroke:var(--line)"/>`+(W<520?'':`<text x="${pl-8}" y="${y+4}" text-anchor="end" font-size="12" style="fill:var(--mute)">${esc(eur(v))}</text>`)});
  series.forEach(x=>{g+=`<polyline fill="none" stroke-width="3" stroke-linejoin="round"${x.dash?' stroke-dasharray="6 6"':''} style="stroke:${x.c}" points="${x.v.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>`;
    x.v.forEach((v,i)=>{g+=`<circle cx="${X(i)}" cy="${Y(v)}" r="${labels.length>24||x.dash?0:4}" style="fill:${x.c}"><title>${esc(labels[i])} : ${esc(eur(v))}</title></circle>`});
    const lv=x.v[x.v.length-1];if(x.name&&W>=520)g+=`<text x="${X(x.v.length-1)-6}" y="${Y(lv)-10}" text-anchor="end" font-size="12" font-weight="700" style="fill:${x.c}">${esc(x.name)}</text>`});
  const ev=Math.ceil(labels.length/(W/60));labels.forEach((l,i)=>{const last=labels.length-1;if((i%ev===0&&(i===last||last-i>=ev))||i===last)g+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${esc(l)}</text>`});
  s.innerHTML=g}
const DRAW={hist:drawHist,
  cum:s=>{const a=cumDays(cur),p=shift(cur,-1),b=S.months[p]&&hasData(p)?cumDays(p):null,n=new Date(),lim=cur===mk(n)?n.getDate():a.length;
    if(lim<2&&!b){s.innerHTML=`<text x="50%" y="50%" text-anchor="middle" font-size="14" style="fill:var(--mute)">La courbe apparaîtra dès demain</text>`;return}const L=a.map((_,i)=>String(i+1));const ser=[];if(b)ser.push({v:b.slice(0,L.length),c:'var(--mute)',dash:1});ser.push({v:a.slice(0,lim),c:'var(--acc)'});lines(s,L,ser)},
  ep:s=>{const ks=monthsWithData().slice(epPer?-epPer:0),W=s.clientWidth,H=s.clientHeight;if(!W||!ks.length){s.innerHTML='';return}
    const D=ks.map(k=>{const t=totals(k);return{k,v:t.ep,g:t.rev*num(S.targets.ep)/100}}),goal=D.reduce((a,d)=>a+d.g,0)/D.length,mx=Math.max(1,goal,...D.map(d=>Math.abs(d.v)));
    const hasNeg=D.some(d=>d.v<0),pt=14,pb=40,ih=H-pt-pb,base=hasNeg?pt+ih*0.68:pt+ih,sc=hasNeg?ih*0.68:ih,step=(W-12)/D.length,bw=Math.min(40,step*.55);
    let g=`<line x1="6" x2="${W-6}" y1="${base}" y2="${base}" style="stroke:var(--line)"/>`;
    D.forEach((d,i)=>{const h=Math.abs(d.v)/mx*sc,x=6+i*step+(step-bw)/2,ok=d.v>=d.g;g+=`<rect x="${x}" y="${d.v>=0?base-h:base}" width="${bw}" height="${Math.max(1,h)}" rx="6" style="fill:${d.v<0?'var(--bad)':ok?'var(--ok)':'var(--mid)'}"><title>${esc(mlabel(d.k))} : ${esc(eur(d.v))}</title></rect>`;
      g+=`<text x="${x+bw/2}" y="${H-22}" text-anchor="middle" font-size="12" style="fill:var(--mute)">${mshort(d.k).split(' ')[0]}</text><text x="${x+bw/2}" y="${H-6}" text-anchor="middle" font-size="11" font-weight="700" style="fill:${d.v<0?'var(--bad)':'var(--ok)'}">${esc(Math.round(d.v)+' €')}</text>`});
    const gy=base-goal/mx*sc;g+=`<line x1="6" x2="${W-6}" y1="${gy}" y2="${gy}" stroke-dasharray="6 5" stroke-width="2" style="stroke:var(--acc2)"/>`;s.innerHTML=g},
  trade:s=>{const T=S.trades.filter(t=>t.m).slice().sort((a,b)=>a.m.localeCompare(b.m));bars(s,T.map(t=>mshort(t.m)),T.map(t=>num(t.pnl)))},
  hour:s=>{const h=Array(24).fill(0);S.journal.forEach(t=>{const x=+(String(t.d||'').split('T')[1]||'').slice(0,2);if(isFinite(x)&&t.d&&t.d.includes('T'))h[x]+=num(t.pnl)});
    let a=h.findIndex(v=>v),b=23-[...h].reverse().findIndex(v=>v);if(a<0){a=0;b=23}bars(s,h.slice(a,b+1).map((_,i)=>(a+i)+'h'),h.slice(a,b+1))},
  inv:s=>{const k=Object.keys(S.invHist).sort();lines(s,k.map(mshort),[{v:k.map(x=>num(S.invHist[x].i)),c:'var(--mute)'},{v:k.map(x=>num(S.invHist[x].v)),c:'var(--c-ep)'}])},
  worth:s=>{const k=Object.keys(S.worth).sort();lines(s,k.map(mshort),[{v:k.map(x=>num(S.worth[x])),c:'var(--c-inv)'}])},
  sim:s=>{const r=simulate();lines(s,r.pts.map(p=>p.y?p.y+' an'+(p.y>1?'s':''):'auj.'),[{v:r.pts.map(p=>p.paid),c:'var(--mute)',name:'Versé'},{v:r.pts.map(p=>p.v),c:'var(--c-ep)',name:'Valeur'}])}};
let ros=[];
function charts(){ros.forEach(r=>r.disconnect());ros=[];document.querySelectorAll('svg[data-chart]').forEach(s=>{const f=DRAW[s.dataset.chart];const ro=new ResizeObserver(()=>f(s));ro.observe(s);ros.push(ro)})}
const redraw=n=>document.querySelectorAll(`svg[data-chart="${n}"]`).forEach(s=>DRAW[n](s));

/* ================= rendu ================= */
const VIEWS={mois:vMois,objectifs:vGoals,patrimoine:vAssets,investissements:vInvest,historique:vHist,options:vOpts};
const view=()=>VIEWS[location.hash.slice(1)]?location.hash.slice(1):'mois';
function render(){const v=view(),o=space?vShared():VIEWS[v]();renderSpace();document.body.classList.toggle('shared',!!space);
  {const h=$('fabhint');if(h){const t=totals(mk(new Date()));h.hidden=!(!space&&v==='mois'&&S.onboarded&&!t.varOnly&&!t.imp&&!t.form&&!t.dons&&!hintOff())}}
  document.querySelectorAll('#tabs a,#gear').forEach(a=>{if(a.getAttribute('href')==='#'+v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  $('main').innerHTML=`${o.head||''}<section id="top">${o.top}</section><section>${o.list}</section>`;charts()}
function refreshTop(){const v=view();if(v==='options'||space)return;const o=VIEWS[v]();$('top').innerHTML=o.top;charts();
  if(v==='mois'){const t=totals(cur),m=S.months[cur],ins=instFor(cur);
    ['rev',...allDep()].forEach(c=>{const el=document.querySelector(`[data-live="tot-${c}"]`);if(el)el.textContent=eur(sum(list(m,c))+ins.filter(x=>x.cat===c).reduce((s,x)=>s+x.v,0))});
    const sh=document.querySelector('[data-sec="share"]');if(sh&&space)sh.outerHTML=shareSec();
    const ii=document.querySelector('[data-live="impinfo"]');if(ii)ii.textContent=impInfo(cur);
    ['rev',...SUMK].forEach(k=>{const real=k==='rev'?t.rev:t[k],pl=m.plan[k],a=document.querySelector(`[data-live="pr-${k}"]`),b=document.querySelector(`[data-live="pd-${k}"]`);if(!a)return;
      a.textContent=eur(real);if(pl===undefined||pl===''){b.textContent='–';b.className='';return}const d=real-num(pl);const bad=(k==='rev'||k==='ep')?d<0:d>0;b.textContent=sg(d);b.className=bad?'neg':'pos'})}
  if($('simOut'))$('simOut').innerHTML=simOut(simulate());}

/* ================= stockage ================= */
function save(){dirty=true;status('Enregistrement…');clearTimeout(timer);timer=setTimeout(flush,700)}
async function flush(){if(saving){timer=setTimeout(flush,400);return}if(!dirty)return;dirty=false;saving=true;
  try{if(SBC&&!space){try{localStorage.setItem('budget-app-v1',JSON.stringify(S))}catch(e){}}
    if(ref){await ref.set({state:JSON.parse(JSON.stringify(S)),at:new Date().toISOString()});status(SBC?'✓ Synchronisé':'✓ À jour')}
      else{try{localStorage.setItem('budget-app-v1',JSON.stringify(S));status('✓ Enregistré sur cet appareil')}catch(e){status('Non enregistré')}}}
  catch(e){if(e&&e.code==='unavailable'){dirty=true;timer=setTimeout(flush,1500+Math.random()*1000);status('Nouvel essai…')}
    else if(e&&e.code==='quota_exceeded')status('Espace de stockage plein');else if(SBC){dirty=true;timer=setTimeout(flush,5000);status('Hors connexion : enregistré sur ce téléphone')}else status('Erreur d\'enregistrement')}
  saving=false}
async function load(){
  if(!window.claude){if(await initCloud())return}
  try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);const id=db&&user?await user.id():null;
    claude.use('sample').then(s=>{sample=s;if(s&&(view()==='mois'||view()==='trading'))render()});
    claude.use('assets').then(a=>{assets=a});
    if(db&&id){DB=db;ref=db.doc('data/users/'+id+'/budget');PREF=ref;
      const tm=setTimeout(()=>status('Connexion lente…'),10000);
      const s=await ref.get();clearTimeout(tm);if(s.exists)S=norm(s.data().state);P=S;status('✓ À jour');render();{const last=lsGet('fincap-space');if(last&&P.spaces.some(x=>x.code===last)){switchSpace(last);return}}maybeOnb();return}}
  catch(e){}
  try{const x=localStorage.getItem('budget-app-v1');if(x)S=norm(JSON.parse(x))}catch(e){}
  P=S;status('✓ Enregistré sur cet appareil');render();maybeOnb()}
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||!ref||dirty||saving||!$('ov').hidden)return;
  if(document.activeElement&&document.activeElement.matches('input,select,textarea'))return;
  try{const s=await ref.get();if(s.exists&&!dirty){S=norm(s.data().state);if(!space)P=S;render()}}catch(e){}});

/* ================= modale, toast ================= */
function openModal(html,wide){$('dlg').innerHTML=html;$('dlg').classList.toggle('wide',!!wide);$('ov').hidden=false;setTimeout(()=>{const f=$('dlg').querySelector('[autofocus],input,select');f&&f.focus()},30)}
function closeModal(){custG=null;$('ov').hidden=true;$('dlg').innerHTML='';jEdit=null;csvRows=null}
$('ov').addEventListener('click',e=>{if(e.target===$('ov')&&!authLock)closeModal()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('ov').hidden&&!authLock)closeModal()});
function toast(msg,fn){$('toastT').textContent=msg;undo=fn||null;$('toastU').hidden=!fn;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$('toast').hidden=true;undo=null},6000)}

function quickHTML(){qManual=false;return`<h3>Ajouter une dépense</h3>
  <input id="qa-v" class="bigin" inputmode="decimal" placeholder="0 €" aria-label="Montant" autofocus>
  <input id="qa-n" placeholder="Quoi ? (ex. Resto, Uber, courses…)" aria-label="Nom" autocomplete="off"><p class="note" id="qa-hint" style="margin:4px 0 0"></p>
  <div class="chips" id="qa-c">${['var','imp','oblig','form','inv','dons',...S.custom.map(x=>x.id),'rev'].map(c=>`<button data-a="qcat" data-c="${c}" class="${c===qCat?'on':''}">${c==='rev'?'Revenu':lbl(c)}</button>`).join('')}</div>
  <label class="l">Date<input type="date" id="qa-d" value="${today()}"></label><p class="note" id="qa-msg"></p>
  <div class="acts"><button data-a="close">Annuler</button><button class="pri" data-a="qsave">Ajouter</button></div>`}

/* ================= import CSV ================= */
let qManual=false;
const hintOff=()=>{try{return localStorage.getItem('fincap-hint')==='1'}catch(e){return false}};
const QUICKKW=[[/resto|restaurant|mcdo|mc do|burger|kebab|pizza|sushi|caf[eé]|bar |courses|carrefour|lidl|leclerc|auchan|monoprix|franprix|intermarch|super ?u|picard|boulangerie|uber|bolt|heetch|taxi|zara|h&m|primark|shein|amazon|fnac|cin[eé]|soir[eé]e|sortie|cadeau|v[eê]tement|coiffeur|deliveroo|uber ?eats|just ?eat/i,'var'],
  [/pharmacie|m[eé]decin|dentiste|garage|r[eé]paration|amende|pv |urgence|panne|v[eé]to/i,'imp'],[/loyer|edf|engie|assurance|forfait|t[eé]l[eé]phone|internet|navigo|abonnement|essence|carburant|parking|mutuelle|cr[eè]che|cantine/i,'oblig'],
  [/livre|formation|cours|udemy|[eé]cole|fac|inscription|permis/i,'form'],[/etf|bourse|action|crypto|bitcoin|pea|assurance.vie|placement/i,'inv'],[/don |dons|association|cagnotte|zakat/i,'dons'],[/salaire|paie|prime|remboursement|vente|caf|apl|bourse crous/i,'rev']];
function qGuess(n){const L=n.toLowerCase();for(const r of S.rules)if(r.kw&&L.includes(r.kw.toLowerCase())&&r.cat!=='skip')return r.cat;for(const[re,c]of QUICKKW)if(re.test(n))return c;return null}
document.addEventListener('input',e=>{if(e.target.id!=='qa-n'||qManual)return;const g=qGuess(e.target.value);if(!g)return;qCat=g;document.querySelectorAll('#qa-c button').forEach(x=>x.classList.toggle('on',x.dataset.c===g));$('qa-hint').textContent='Catégorie proposée : '+(g==='rev'?'Revenu':lbl(g))});
const BUILTIN=[[/salaire|paie|virement de .*employ|caf |crous|apl|remboursement/i,'rev'],[/loyer|edf|engie|total ?energies|assurance|maif|macif|axa|matmut|free mobile|free telecom|sfr|orange|bouygues|navigo|ratp|sncf|essence|carburant|esso|shell|station|parking|netflix|spotify|deezer|prime video|disney|apple\.com|icloud|google storage|canal/i,'oblig'],
  [/udemy|coursera|openclassrooms|livre|librairie|formation|cours /i,'form'],[/boursorama|trade republic|xtb|degiro|binance|coinbase|kraken|etoro|ibkr|bitpanda|fortuneo|pea|ftmo|prop firm/i,'inv'],
  [/pharmacie|dépannage|depannage|garage|réparation|reparation|amende|médecin|medecin|urgence/i,'imp'],[/association|don |zakat|cagnotte|leetchi/i,'dons']];
function guess(label,amt){const L=label.toLowerCase();for(const r of S.rules)if(r.kw&&L.includes(r.kw.toLowerCase()))return r.cat;
  for(const[re,c]of BUILTIN)if(re.test(label)){if(c==='rev'&&amt<0)continue;return c}return amt>0?'rev':'var'}
function keyword(label){const w=label.toLowerCase().replace(/\d+[\/.\-]\d+([\/.\-]\d+)?/g,' ').replace(/[^a-zà-ÿ ]/g,' ').split(/\s+/).filter(x=>x.length>=3&&!['carte','prlv','sepa','vir','virement','paiement','achat','retrait','cb','facture','de','du','des','les','par','pour','inst','instantane','recu','emis'].includes(x));return w[0]||''}
function parseCSV(txt){const first=txt.split(/\r?\n/).find(l=>l.trim())||'';const d=[';','\t',','].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],f='',q=false;for(let i=0;i<txt.length;i++){const c=txt[i];if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===d){row.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&txt[i+1]==='\n')i++;row.push(f);if(row.some(x=>x.trim()))rows.push(row);row=[];f=''}else f+=c}
  row.push(f);if(row.some(x=>x.trim()))rows.push(row);return rows}
function parseDate(s){s=String(s).trim();let m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[1]}-${m[2]}-${m[3]}`:null}
function readBank(rows){const norm2=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  let hi=rows.findIndex(r=>r.some(c=>/date/.test(norm2(c)))&&r.some(c=>/montant|amount|debit|credit/.test(norm2(c))));if(hi<0)return null;
  const H=rows[hi].map(norm2);const fi=re=>H.findIndex(h=>re.test(h));
  const di=fi(/date ?(op|oper|comptable)?/),li=fi(/libell|label|description|intitul|detail|nature/),ai=fi(/^montant|amount|montant/),de=fi(/debit/),cr=fi(/credit/);
  if(di<0||(ai<0&&de<0&&cr<0))return null;
  return rows.slice(hi+1).map(r=>{const d=parseDate(r[di]||'');if(!d)return null;let a;
    if(ai>=0)a=num(String(r[ai]).replace(/\.(?=\d{3}(\D|$))/g,''));else{const dv=Math.abs(num(String(r[de]||'').replace(/\.(?=\d{3}(\D|$))/g,''))),cv=Math.abs(num(String(r[cr]||'').replace(/\.(?=\d{3}(\D|$))/g,'')));a=cv-dv}
    if(!a)return null;const n=String(li>=0?r[li]:r.filter((_,j)=>j!==di&&j!==ai).join(' ')).replace(/\s+/g,' ').trim().slice(0,60);
    const g=guess(n,a);return{d,n,a,cat:g,g,on:true}}).filter(Boolean)}
function csvHTML(){const R=csvRows;const opts=c=>['rev',...allDep(),'skip'].map(x=>`<option value="${x}"${x===c?' selected':''}>${lbl(x)}</option>`).join('');
  return`<h3>Importer ${R.length} opérations</h3><p class="note">Vérifie les catégories. Les changements que tu fais sont retenus pour les prochains imports. Les virements entre tes comptes : choisis « Ignorer ».</p>
  <div style="max-height:56vh;overflow:auto">${R.map((r,i)=>`<div class="csvr"><input type="checkbox" data-csvon="${i}"${r.on?' checked':''} aria-label="Inclure"><div><b>${esc(r.n)}</b><span class="note">${esc(r.d.split('-').reverse().join('/'))}</span></div><span class="num ${r.a<0?'':'pos'}">${esc(fmt2.format(r.a))}</span><select data-csvcat="${i}" aria-label="Catégorie">${opts(r.cat)}</select></div>`).join('')}</div><div class="acts"><button data-a="close">Annuler</button><button class="pri" data-a="csvgo">Importer</button></div>`}
$('csvIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const buf=await f.arrayBuffer();let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(err){txt=new TextDecoder('windows-1252').decode(buf)}
  const r=readBank(parseCSV(txt.replace(/^﻿/,'')));
  if(!r||!r.length){openModal(`<h3>Fichier non reconnu</h3><p>Je n'ai pas trouvé de colonnes « date » et « montant » (ou « débit / crédit »). Exporte le relevé au format CSV depuis ta banque et réessaie.</p><div class="acts"><button class="pri" data-a="close">OK</button></div>`);return}
  csvRows=r.slice(0,500);openModal(csvHTML(),true)});

/* ================= Claude ================= */
const aiErr=e=>({not_granted:'Accès à Claude refusé pour cette page.',rate_limited:'Trop de demandes, réessaie dans un moment.',cancelled:'',session_expired:'Reconnecte-toi à Claude puis réessaie.'}[e&&e.code]??'L\'analyse a échoué, réessaie.');
async function runAI(key,prompt,outId){if(!sample||aiCtl)return;aiCtl=new AbortController();const ctl=aiCtl;aiOut[key]='Claude réfléchit…';render();
  try{const{text}=await sample(prompt,{signal:ctl.signal,onText:({text})=>{aiOut[key]=text;const el=$(outId);if(el)el.textContent=text}});aiOut[key]=text}
  catch(e){aiOut[key]=(e&&e.text?e.text+'\n\n':'')+aiErr(e);if(e&&['not_granted','sampling_disabled','not_declared','capability_disabled'].includes(e.code))sample=null}
  aiCtl=null;render()}
function monthPrompt(){const t=totals(cur),m=S.months[cur],pk=shift(cur,-1),pt=hasData(pk)?totals(pk):null;
  const line=k=>`${lbl(k)} : ${Math.round(t[k])} € (${pct(t.rev?t[k]/t.rev:0)}, conseillé ${S.targets[k]??'–'} %)${pt?` — mois précédent ${Math.round(pt[k])} €`:''}`;
  const det=allDep().map(c=>`${lbl(c)} : ${(m.dep[c]||[]).filter(r=>num(r.v)).map(r=>`${r.n||'?'} ${num(r.v)} €`).join(', ')||'rien'}`).join('\n');
  return`Tu es un coach en finances personnelles, bienveillant mais franc, qui parle à un étudiant en France qui suit la règle 50/20/10/10/10 (obligatoires/variables/formations/investissements/épargne).
Analyse son mois de ${mlabel(cur)}. Réponds en français, 180 à 260 mots, en texte simple sans markdown (pas de ** ni de #), avec des tirets pour les listes :
1) Bilan en 2 phrases.
2) Les 3 points marquants, chiffrés${pt?', en comparant au mois précédent':''}.
3) 3 conseils concrets et réalistes pour le mois prochain.
Ne donne pas de conseil d'investissement personnalisé sur des titres précis.

Données :
Revenus : ${Math.round(t.rev)} €${pt?` (mois précédent ${Math.round(pt.rev)} €)`:''}
${SUMK.map(line).join('\n')}
Imprévus : ${Math.round(t.imp)} € (enveloppe ${num(S.impBudget)} €/mois, cagnotte cumulée ${Math.round(impPot(cur))} €)
Paiements fractionnés en cours : ${instFor(cur).map(x=>`${x.n} ${Math.round(x.v)} € (${x.i}/${x.c})`).join(', ')||'aucun'}
Détail :
${det}
Objectifs : ${S.goals.map(g=>`${g.n||'?'} ${num(g.saved)}/${num(g.target)} €${g.due?' pour '+g.due:''}`).join(' ; ')||'aucun'}`}
function tradePrompt(){const J=S.journal.slice().sort((a,b)=>(b.d||'').localeCompare(a.d||'')).slice(0,60),st=jStats(J);
  const rows=J.map(t=>[t.d,t.sym,t.dir,'lot '+(t.lot||'?'),'E '+(t.entry||'?'),'SL '+(t.sl||'?'),'TP '+(t.tp||'?'),'S '+(t.exit||'?'),'PnL '+num(t.pnl)+'€',t.session||guessSession(t.d),t.emo||'',t.plan?'plan '+t.plan:'',t.setup||'',(t.note||'').slice(0,80)].filter(Boolean).join(' | ')).join('\n');
  return`Tu es un coach de trading exigeant et bienveillant. Analyse le journal de trading (principalement XAU/USD) ci-dessous. Réponds en français, 200 à 300 mots, texte simple sans markdown (pas de ** ni de #), tirets pour les listes :
1) Ce qui marche (sessions, setups, conditions) avec chiffres.
2) Ce qui coûte de l'argent (erreurs récurrentes, émotions, non-respect du plan, gestion du risque).
3) 3 règles concrètes à appliquer sur les 20 prochains trades.
Ne prédis pas les cours et ne donne pas de signal d'achat ou de vente.

Stats : ${st.n} trades, réussite ${pct(st.wr)}, résultat ${Math.round(st.pnl)} €, R moyen ${f1(st.r)}, RR prévu moyen ${f1(st.rr)}, profit factor ${f1(st.pf)}.
Trades (récents d'abord) :
${rows}`}

/* ================= interactions ================= */
const SEED={rev:[['Salaires',3500,1],['Aides',300,1],['Primes',200],['Business',0]],oblig:[['Parents',350,1],['Assurance',100,1],['Essence',100,1],['Terrain',300,1],['Wifi',0,1],['Permis',200,1],['4G',10,1],['Abonnements',10,1],['Parking',55,1]],
  var:[['Saucony',0],['On',0],['Quotidien',0],['Lamine',300],['Klarna',55,1]],imp:[],form:[],inv:[['Trading',0]],dons:[['Tata',0],['Mbaring vieux',0],['Kalilou cissé',0]]};
const NEWC={goals:()=>({n:'',target:0,saved:0,due:''}),trades:()=>({m:cur,dep:0,ret:0,pnl:0,note:''}),assets:()=>({id:uid(),n:'',type:TYPES[0],val:0}),invest:()=>({id:uid(),n:'',type:ITYPES[0],env:ENVS[0],val:'',init:'',ops:[]}),
  subs:()=>({id:uid(),n:'',amount:'',day:new Date().getDate(),freq:'mensuel',month:new Date().getMonth()+1,cat:'oblig',on:true,start:mk(new Date())}),
  plans:()=>({id:uid(),n:'',total:0,count:4,start:mk(new Date()),cat:'var'}),rules:()=>({kw:'',cat:'var'})};
function snapWorth(){const k=mk(new Date());S.worth[k]=Math.round(assetVal());if(S.invest.length)S.invHist[k]={v:Math.round(invVal()),i:Math.round(invTot())}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,c=b.dataset.c,i=+b.dataset.i,col=b.dataset.col;
  if(!['imp','custdel','chquit','xdelq','xsettle','xleave','sbout'].includes(a)&&armed)armed=null;
  switch(a){
  case'prev':case'next':cur=shift(cur,a==='prev'?-1:1);render();return;
  case'today':cur=mk(new Date());render();return;
  case'goto':cur=b.dataset.k;location.hash='#mois';return;
  case'year':year=b.dataset.y;render();return;
  case'seed':{closeModal();S.onboarded=true;for(const k of Object.keys(S.months))if(!hasData(k))delete S.months[k];const r=x=>x.map(([n,v,rc])=>({n,v,...(rc?{r:true}:{})}));S.months['2026-06']={rev:r(SEED.rev),dep:Object.fromEntries(DC.map(k=>[k,r(SEED[k])])),plan:{}};
    cur='2026-06';save();render();return}
  case'add':{list(S.months[cur],c).push(space&&c!=='rev'?{n:'',v:0,by:me()}:{n:'',v:0});save();render();const ins=document.querySelectorAll(`input[data-c="${c}"][data-f="n"]`);ins[ins.length-1]?.focus();return}
  case'del':{const L=list(S.months[cur],c),[r]=L.splice(i,1),k=cur;save();render();toast(`« ${r.n||'Ligne'} » supprimée`,()=>{list(S.months[k],c).splice(i,0,r);save();render()});return}
  case'rec':{const r=list(S.months[cur],c)[i];r.r=!r.r;save();b.classList.toggle('on',!!r.r);return}
  case'cadd':{const it=NEWC[col]();S[col].push(it);if(col==='invest'){OPEN.add('i-'+it.id);OPEN.add('ie-'+it.id)}if(col==='assets')OPEN.add('a-'+it.id);save();render();
    if(col==='invest'||col==='assets'){const ins=document.querySelectorAll(`input[data-col="${col}"][data-f="n"]`);ins[ins.length-1]?.focus()}return}
  case'cdel':{const[r]=S[col].splice(i,1);if(col==='assets'||col==='invest')snapWorth();save();render();toast('Élément supprimé',()=>{S[col].splice(i,0,r);if(col==='assets'||col==='invest')snapWorth();save();render()});return}
  case'planfill':{const m=S.months[cur],R=totals(cur).rev;m.plan.rev=Math.round(R);TK.forEach(k=>m.plan[k]=Math.round(R*num(S.targets[k])/100));m.plan.dons=m.plan.dons??0;save();render();return}
  case'vadd':{const x=S.invest[i],a=num($('va-'+i).value),d=$('vd-'+i).value||today();if(!(a>0)){$('va-'+i).focus();return}
    x.ops=x.ops||[];const o={d,amt:String(a)};x.ops.push(o);if(!num(x.val))x.val=String(invPaid(x));OPEN.add('iv-'+x.id);
    let row=null;if($('vb-'+i).checked){row={n:x.n||'Investissement',v:String(a),d};list(ensureMonth(d.slice(0,7)),'inv').push(row)}
    OPEN.add('i-'+x.id);snapWorth();save();render();toast(`Versement de ${eur(a)} ajouté${row?' (et compté dans le budget)':''}`,()=>{x.ops.splice(x.ops.indexOf(o),1);if(row){const L=list(S.months[d.slice(0,7)],'inv');L.splice(L.indexOf(row),1)}snapWorth();save();render()});return}
  case'vdel':{const x=S.invest[i];x.ops.splice(+b.dataset.j,1);snapWorth();save();render();return}
  case'cust':custG=b.dataset.g;openModal(custHTML(custG));return;
  case'uimv':{const g=b.dataset.g,o=uiOrder(g),k=o.indexOf(b.dataset.id),d=+b.dataset.d;if(k<0||k+d<0||k+d>=o.length)return;[o[k],o[k+d]]=[o[k+d],o[k]];S.ui.order[g]=o;save();reCust();return}
  case'uireset':{const g=b.dataset.g;delete S.ui.order[g];delete S.ui.names['g-'+g];GROUPS[g].ids().forEach(id=>delete S.ui.names[id]);S.ui.hide=S.ui.hide.filter(id=>!GROUPS[g].ids().includes(id));save();reCust();return}
  case'custadd':{const n=$('cu-n').value.trim();if(!n){$('cu-n').focus();return}const c={id:'x'+uid(),label:n,parent:$('cu-p').value};S.custom.push(c);OPEN.add('c-'+c.id);save();reCust();toast(`Catégorie « ${n} » créée`);return}
  case'custdel':{const c=S.custom[i];if(!c)return;if(armed!=='cd'+c.id){armed='cd'+c.id;b.textContent='Sûr ?';b.style.width='auto';return}
    armed=null;Object.values(S.months).forEach(m=>{(m.dep[c.id]||[]).forEach(r=>(m.dep[c.parent]=m.dep[c.parent]||[]).push(r));delete m.dep[c.id]});
    S.subs.forEach(x=>{if(x.cat===c.id)x.cat=c.parent});S.plans.forEach(x=>{if(x.cat===c.id)x.cat=c.parent});S.rules.forEach(x=>{if(x.cat===c.id)x.cat=c.parent});
    S.custom.splice(i,1);S.ui.hide=S.ui.hide.filter(x=>x!==c.id);save();reCust();toast(`Catégorie supprimée : ses lignes sont passées dans ${LBL[c.parent]}`);return}
  case'detf':detF=b.dataset.f;render();return;
  case'epper':epPer=+b.dataset.p;render();return;
  case'undo':if(undo){const f=undo;undo=null;$('toast').hidden=true;f()}return;
  case'close':closeModal();return;
  case'quick':if(space&&SH){openModal(xquickHTML());return}try{localStorage.setItem('fincap-hint','1')}catch(e){}$('fabhint')&&($('fabhint').hidden=true);openModal(quickHTML());return;
  case'qcat':qManual=true;$('qa-hint').textContent='';qCat=c;document.querySelectorAll('#qa-c button').forEach(x=>x.classList.toggle('on',x.dataset.c===c));return;
  case'qsave':{const v=num($('qa-v').value);if(!(v>0)){$('qa-msg').textContent='Indique un montant.';$('qa-v').focus();return}
    const d=$('qa-d').value||today(),k=d.slice(0,7),m=ensureMonth(k),L=list(m,qCat),row={...(space&&qCat!=='rev'?{by:me()}:{}),n:$('qa-n').value.trim()||lbl(qCat),v:String(v),d};L.push(row);
    save();closeModal();if(view()==='mois'&&k===cur)render();else if(view()!=='options')refreshTop();
    toast(`${eur(v)} ajouté à ${qCat==='rev'?'Revenus':lbl(qCat)} · ${mlabel(k)}`,()=>{const j=L.indexOf(row);if(j>=0)L.splice(j,1);save();render()});return}
  case'csv':$('csvIn').click();return;
  case'csvgo':{let n=0;const learned=[];csvRows.forEach(r=>{if(!r.on||r.cat==='skip')return;const k=r.d.slice(0,7),m=ensureMonth(k),L=list(m,r.cat),v=String(Math.abs(r.a));
      if(L.some(x=>x.d===r.d&&x.n===r.n&&String(x.v)===v))return;L.push({n:r.n,v,d:r.d,src:'csv'});n++});
    csvRows.forEach(r=>{if(r.cat!==r.g){const kw=keyword(r.n);if(kw&&!S.rules.some(x=>x.kw===kw)&&!learned.includes(kw)){S.rules.push({kw,cat:r.cat});learned.push(kw)}}});
    save();closeModal();render();toast(`${n} opérations importées${learned.length?` · ${learned.length} règle(s) apprise(s)`:''}`);return}
  case'jnew':jEdit={id:'',d:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16),sym:'XAU/USD'};openModal(jForm(jEdit),true);return;
  case'jedit':jEdit=S.journal.find(t=>t.id===b.dataset.id);if(jEdit)openModal(jForm(jEdit),true);return;
  case'jdel':{if(!jEdit)return;const k=S.journal.indexOf(jEdit),r=jEdit;if(k>=0)S.journal.splice(k,1);save();closeModal();render();toast('Trade supprimé',()=>{S.journal.splice(k,0,r);save();render()});return}
  case'jsave':{const fd=new FormData($('jf')),t={...(jEdit||{})};for(const[k,v]of fd.entries())if(k!=='img')t[k]=typeof v==='string'?v.trim():v;
    if(!t.d){$('jmsg').textContent='Indique la date.';return}if(!t.session)t.session=guessSession(t.d);
    const file=fd.get('img');if(assets&&file&&file.size){b.disabled=true;$('jmsg').textContent='Envoi de la capture…';
      try{const up=await assets.upload(file);t.img=up.id}catch(err){$('jmsg').textContent=err&&err.code==='too_large'?'Image trop lourde (20 Mo max).':'La capture n\'a pas pu être envoyée.';b.disabled=false;return}}
    if(t.id){const k=S.journal.findIndex(x=>x.id===t.id);S.journal[k]=t}else{t.id=uid();S.journal.push(t)}save();closeModal();render();return}
  case'aimonth':runAI('m'+cur,monthPrompt(),'aiOut');return;
  case'aitrade':runAI('trade',tradePrompt(),'aiOutT');return;
  case'aistop':aiCtl&&aiCtl.abort();return;
  case'exp':{const t=JSON.stringify(S);$('io').value=t;try{await navigator.clipboard.writeText(t);$('iomsg').textContent='Copié ✓'}catch(err){$('iomsg').textContent='Sélectionne le texte et copie-le.'}return}
  case'imp':if(armed!=='imp'){try{JSON.parse($('io').value);armed='imp';b.textContent='Confirmer : tout remplacer'}catch(err){$('iomsg').textContent='Le texte collé n\'est pas une sauvegarde valide.'}return}
    try{S=norm(JSON.parse($('io').value));armed=null;save();render()}catch(err){$('iomsg').textContent='Sauvegarde invalide.'}return;
  }});
document.addEventListener('input',e=>{const el=e.target,D=el.dataset;
  if(D.csvon!==undefined){csvRows[+D.csvon].on=el.checked;return}
  if(D.csvcat!==undefined){csvRows[+D.csvcat].cat=el.value;return}
  if(D.subon!==undefined){S.subs[+D.subon].on=el.checked;save();render();return}
  if(D.rename){const v=el.value.trim();if(v)S.ui.names[D.rename]=v;else delete S.ui.names[D.rename];save();render();return}
  if(D.uihide){const id=D.uihide;S.ui.hide=el.checked?S.ui.hide.filter(x=>x!==id):[...S.ui.hide,id];save();render();return}
  if(D.cust!==undefined){const c=S.custom[+D.cust];if(!c)return;c[D.f]=el.value;save();render();return}
  if(D.cb){const v=el.value.trim();if(v)S.catBudget[D.cb]=v;else delete S.catBudget[D.cb];save();return}
  if(D.tg){S.targets[D.tg]=num(el.value);save();const s=TK.reduce((a,k)=>a+num(S.targets[k]),0);$('tsum').textContent='Total : '+s+' %'+(s!==100?' (devrait faire 100 %)':'');return}
  if(D.opt){S[D.opt]=num(el.value);save();return}
  if(D.sim){S.sim[D.sim]=el.value.trim();save();refreshTop();redraw('sim');return}
  if(D.plan){S.months[cur].plan[D.plan]=el.value.trim();save();refreshTop();return}
  if(D.c&&D.f){const r=list(S.months[cur],D.c)[+D.i];if(!r)return;r[D.f]=D.f==='v'?el.value.trim():el.value;save();refreshTop();return}
  if(D.col){const r=S[D.col][+D.i];if(!r)return;r[D.f]=el.value;if(D.col==='assets'||D.col==='invest')snapWorth();save();
    if(D.col==='goals'){const card=el.closest('.card'),p=num(r.target)?Math.min(1,num(r.saved)/num(r.target)):0;card.querySelector('.bar i').style.width=p*100+'%';card.querySelector('p.note').textContent=goalNote(r)}
    if(D.col!=='rules')refreshTop()}
});
document.addEventListener('focusout',e=>{if(e.target.matches('[data-cb],[data-col="goals"][data-f="link"],[data-col="assets"],[data-col="invest"],[data-col="plans"],[data-col="trades"],[data-col="subs"]'))setTimeout(()=>{const a=document.activeElement;if($('ov').hidden&&(!a||!a.matches('input,select,textarea')))render()},0)});
addEventListener('hashchange',()=>{armed=null;render();scrollTo(0,0)});
addEventListener('pagehide',()=>{if(dirty)flush()});

/* ================= espaces partagés ================= */
let P=null,PREF=null,DB=null,space='';
const meRaw=()=>{try{return localStorage.getItem('fincap-me-'+space)||''}catch(e){return''}};
const me=()=>{const m=meRaw(),L=SH?SH.members:S.members;return L.includes(m)?m:(L[0]||'')};
const setMe=(m,c)=>{try{localStorage.setItem('fincap-me-'+(c||space),m)}catch(e){}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},lsGet=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
function renderSpace(){const el=$('space');if(!el)return;const sp=(P||S).spaces||[];
  el.innerHTML=`<option value="">Budget perso</option>${sp.map(x=>`<option value="${esc(x.code)}"${x.code===space?' selected':''}>${esc(x.name||x.code)}</option>`).join('')}<option value="+">+ Budget à plusieurs…</option>`;el.value=space}
async function flushNow(){clearTimeout(timer);if(dirty){await flush()}while(saving)await new Promise(r=>setTimeout(r,100))}
async function savePersonal(){if(PREF)try{await PREF.set({state:JSON.parse(JSON.stringify(P)),at:new Date().toISOString()})}catch(e){}else try{localStorage.setItem('budget-app-v1',JSON.stringify(P))}catch(e){}}
let SH=null,OPS=[],unsubs=[],HDR=null,pendingRender=false;
const normSH=st=>({name:(st&&st.name)||'',members:(st&&Array.isArray(st.members))?st.members:[],split:{mode:'equal',pct:{},inc:{},...((st&&st.split)||{})},migrated:!!(st&&st.migrated)});
function safeRender(){const a=document.activeElement;if(a&&a.closest&&a.closest('#main,#dlg')&&a.matches('input,select,textarea')){pendingRender=true;return}render()}
document.addEventListener('focusout',()=>{if(pendingRender)setTimeout(()=>{const a=document.activeElement;if(!(a&&a.matches&&a.matches('input,select,textarea'))){pendingRender=false;render()}},0)});
async function switchSpace(code){await flushNow();unsubs.forEach(u=>{try{u()}catch(e){}});unsubs=[];SH=null;OPS=[];HDR=null;
  if(!code){space='';lsSet('fincap-space','');cur=mk(new Date());status(PREF?'✓ À jour':'✓ Enregistré sur cet appareil');render();return}
  if(!DB){toast('Connexion nécessaire pour le budget à plusieurs');return}
  const r=DB.doc('foyers/'+code);status('Chargement…');
  try{const d=await r.get();if(!d.exists){toast('Ce budget partagé est introuvable');status('✓ À jour');renderSpace();return}
    HDR=r;space=code;lsSet('fincap-space',code);cur=mk(new Date());const st=d.data().state||{};SH=normSH(st);
    if(!SH.migrated){const ms=st.months||{};const jobs=[];Object.values(ms).forEach(m=>Object.entries(m.dep||{}).forEach(([c,rows])=>(rows||[]).forEach(x=>{if(num(x.v))jobs.push(r.collection('ops').add({type:'exp',n:x.n||'Dépense',v:num(x.v),by:x.by||SH.members[0]||'',cat:'Autre',d:x.d||mk(new Date())+'-01',at:new Date().toISOString()}))})));
      try{await Promise.all(jobs);SH.migrated=true;await r.set({state:SH,at:new Date().toISOString()})}catch(e){}}
    const sp=P.spaces.find(x=>x.code===code);if(sp&&SH.name&&sp.name!==SH.name){sp.name=SH.name;savePersonal()}
    unsubs.push(r.onSnapshot(x=>{if(x.exists&&space===code){SH=normSH(x.data().state);safeRender()}},()=>{}));
    unsubs.push(r.collection('ops').onSnapshot(q=>{if(space!==code)return;OPS=q.docs.map(x=>({id:x.id,...x.data()}));status('✓ En direct');safeRender()},e=>{status('Connexion perdue, relance l\'app')}));
    status('Chargement…');render();if(!SH.members.includes(meRaw()))setTimeout(askMe,300)}
  catch(e){toast('Impossible d\'ouvrir ce budget partagé');status('✓ À jour');space='';renderSpace()}}
let hdrT=null;function saveHeader(){clearTimeout(hdrT);hdrT=setTimeout(async()=>{if(HDR&&SH)try{await HDR.set({state:SH,at:new Date().toISOString()})}catch(e){toast('Réglage non enregistré')}},500)}
function askMe(){if(!SH)return;openModal(`<h3>Qui es-tu dans « ${esc(SH.name||'ce budget')} » ?</h3><p class="note">Pour mettre tes dépenses à ton nom. Choix enregistré sur ce téléphone.</p>
  <div class="chips">${SH.members.map(m=>`<button data-a="xme" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
  <h4>Je ne suis pas dans la liste</h4><div class="row" style="grid-template-columns:minmax(0,1fr) auto"><input id="xme-new" placeholder="Ton prénom" aria-label="Ton prénom"><button class="pri" data-a="xmeadd">C'est moi</button></div>`)}
const XCATS=['Logement','Courses','Factures','Sorties','Transport','Maison','Autre'];
const XKW=[[/loyer|charges|caution|apl/i,'Logement'],[/courses|lidl|carrefour|leclerc|auchan|monoprix|franprix|picard|march[eé]|boulang/i,'Courses'],[/edf|engie|eau|gaz|[eé]lectricit|box|internet|free|sfr|orange|bouygues|assurance|netflix|spotify|abonnement/i,'Factures'],[/resto|restaurant|bar |ciné|cin[eé]ma|soir[eé]e|sortie|uber ?eats|deliveroo|pizza|kebab/i,'Sorties'],[/uber|bolt|navigo|essence|train|sncf|p[eé]age|parking/i,'Transport'],[/ikea|meuble|bricolage|vaisselle|m[eé]nage|produit/i,'Maison']];
let xCat='Courses',xBy='',xEdit=null,xManual=false;
function shares(){const M=SH.members,n=M.length||1,sp=SH.split,o={};
  if(sp.mode==='custom'){const t=M.reduce((a,m)=>a+num(sp.pct[m]),0);M.forEach(m=>o[m]=t?num(sp.pct[m])/t:1/n)}
  else if(sp.mode==='income'){const t=M.reduce((a,m)=>a+num(sp.inc[m]),0);M.forEach(m=>o[m]=t?num(sp.inc[m])/t:1/n)}
  else M.forEach(m=>o[m]=1/n);return o}
function balances(){const pc=shares(),net={};SH.members.forEach(m=>net[m]=0);
  OPS.forEach(o=>{const v=num(o.v);if(o.type==='settle'){if(net[o.from]!==undefined)net[o.from]+=v;if(net[o.to]!==undefined)net[o.to]-=v;return}
    if(net[o.by]!==undefined)net[o.by]+=v;SH.members.forEach(m=>net[m]-=v*pc[m])});return net}
function moves(net){const cr=Object.entries(net).filter(e=>e[1]>0.5).map(([m,b])=>({m,b})).sort((a,b)=>b.b-a.b),db=Object.entries(net).filter(e=>e[1]<-0.5).map(([m,b])=>({m,b})).sort((a,b)=>a.b-b.b),out=[];
  let i=0,j=0;while(i<db.length&&j<cr.length){const a=Math.min(-db[i].b,cr[j].b);out.push({from:db[i].m,to:cr[j].m,v:Math.round(a*100)/100});db[i].b+=a;cr[j].b-=a;if(-db[i].b<0.5)i++;if(cr[j].b<0.5)j++}return out}
function vShared(){if(!SH)return{top:'<p class="sub">Chargement du budget partagé…</p>',list:''};
  const mo=cur,ops=OPS.filter(o=>o.type!=='settle'&&(o.d||'').startsWith(mo)).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||(b.at||'').localeCompare(a.at||''));
  const tot=ops.reduce((a,o)=>a+num(o.v),0),pc=shares(),paid={};SH.members.forEach(m=>paid[m]=0);ops.forEach(o=>{if(paid[o.by]!==undefined)paid[o.by]+=num(o.v)});
  const mv=moves(balances()),mine=me(),bycat={};ops.forEach(o=>bycat[o.cat||'Autre']=(bycat[o.cat||'Autre']||0)+num(o.v));
  const settles=OPS.filter(o=>o.type==='settle').sort((a,b)=>(b.at||'').localeCompare(a.at||'')).slice(0,10);
  const sp=SH.split,modeL={equal:'à parts égales',custom:'parts personnalisées',income:'au prorata des revenus'}[sp.mode]||'à parts égales';
  return{head:`<div class="banner"><p><b>${esc(SH.name||'Budget à plusieurs')}</b> · ${SH.members.map(esc).join(', ')}<br><span class="note">Tu es ${esc(mine||'?')} · <button class="linkb" data-a="xwho">changer</button></span></p><button data-a="spperso">Mon budget perso</button></div>
    <div class="mnav"><button data-a="prev" aria-label="Mois précédent">‹</button><h2>${mlabel(cur)}</h2><button data-a="next" aria-label="Mois suivant">›</button></div>`,
   top:`<div class="hero"><div><p class="sub">Dépenses communes ce mois</p><div class="big">${eur(tot)}</div><p class="sub">Partage ${modeL} · ${SH.members.map(m=>esc(m)+' '+Math.round(pc[m]*100)+' %').join(' · ')}</p></div>
    <div><div class="card"><h3>Qui doit combien</h3>${mv.length?mv.map((x,k)=>`<div class="settle"><p><b>${esc(x.from)}</b> doit <b>${eur(x.v)}</b> à <b>${esc(x.to)}</b></p><button data-a="xsettle" data-k="${k}">Marquer comme réglé</button></div>`).join(''):'<p style="margin:8px 0 0;font-weight:700;color:var(--ok)">✓ Vous êtes à l\'équilibre</p>'}
    <p class="note" style="margin-top:10px">Calculé sur toutes vos dépenses depuis le début, moins les remboursements.</p></div>
    <div class="kpis">${SH.members.map(m=>`<div class="kpi"><small>${esc(m)} a payé</small><strong>${eur(paid[m])}</strong><small>sa part : ${eur(tot*pc[m])}</small></div>`).join('')}</div></div></div>`,
   list:`<div class="col"><div class="gh"><h3 class="grp ht">${ic('list')}Dépenses du mois</h3></div>
    ${ops.length?ops.map(o=>`<button class="xrow" data-a="xedit" data-id="${esc(o.id)}"><span><b>${esc(o.n||'Dépense')}</b><small>${esc((o.d||'').split('-').reverse().slice(0,2).join('/'))} · ${esc(o.cat||'Autre')} · payé par ${esc(o.by||'?')}</small></span><span class="num">${esc(fmt2.format(num(o.v)))}</span></button>`).join(''):'<div class="empty">Aucune dépense commune ce mois-ci. Ajoute la première avec le bouton +.</div>'}
    ${Object.keys(bycat).length?sec('x-cat','Par catégorie','',Object.entries(bycat).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="ro"><span>${esc(c)}</span><span class="num">${eur(v)} · ${pct(tot?v/tot:0)}</span></div>`).join('')):''}
    ${settles.length?sec('x-set','Remboursements','',settles.map(o=>`<div class="ro"><span>${esc((o.d||'').split('-').reverse().join('/'))} · ${esc(o.from)} → ${esc(o.to)}</span><span class="num">${esc(fmt2.format(num(o.v)))} <button class="x" style="min-height:32px;min-width:32px;font-size:16px" data-a="xdel" data-id="${esc(o.id)}" aria-label="Annuler ce remboursement">×</button></span></div>`).join('')):''}
    ${sec('x-set2','Réglages du budget','',`<label class="l">Nom<input data-x="name" value="${esc(SH.name)}"></label>
      <h4>Membres</h4>${SH.members.map(m=>`<div class="ro"><span>${esc(m)}</span>${OPS.some(o=>o.by===m||o.from===m||o.to===m)?'':`<button class="mini" data-a="xrm" data-m="${esc(m)}">Retirer</button>`}</div>`).join('')}
      <div class="row" style="grid-template-columns:minmax(0,1fr) auto;margin-top:8px"><input id="x-add" placeholder="Ajouter un membre" aria-label="Nouveau membre"><button data-a="xadd">Ajouter</button></div>
      <h4>Comment partager</h4><div class="chips">${[['equal','À parts égales'],['income','Au prorata des revenus'],['custom','Parts personnalisées']].map(([k,l])=>`<button data-a="xmode" data-m="${k}" class="${sp.mode===k?'on':''}">${l}</button>`).join('')}</div>
      ${sp.mode==='income'?`<p class="note">Revenus mensuels de chacun (restent dans ce budget commun) :</p><div class="f3">${SH.members.map(m=>`<label class="l">${esc(m)}<input class="am" inputmode="decimal" data-xi="${esc(m)}" value="${esc(sp.inc[m]||'')}" placeholder="0 €"></label>`).join('')}</div>`:''}
      ${sp.mode==='custom'?`<div class="f3">${SH.members.map(m=>`<label class="l">${esc(m)} (%)<input class="am" inputmode="decimal" data-xp="${esc(m)}" value="${esc(sp.pct[m]||'')}" placeholder="${Math.round(100/(SH.members.length||1))}"></label>`).join('')}</div>`:''}
      <h4>Inviter quelqu'un</h4><p class="note">Code à donner : <b style="font-size:18px;letter-spacing:.1em;color:var(--ink)">${esc(space)}</b>. La personne doit aussi avoir accès à l'app (menu Partager de Claude, en modification).</p>
      <button class="mini" data-a="xleave">Quitter ce budget sur ce téléphone</button>`)}</div>`}}
function xquickHTML(o){xEdit=o||null;xManual=!!o;xCat=o?o.cat||'Autre':'Courses';xBy=o?o.by:me();
  return`<h3>${o?'Modifier la dépense':'Dépense commune'}</h3><input id="xq-v" class="bigin" inputmode="decimal" placeholder="0 €" value="${o?esc(o.v):''}" aria-label="Montant" autofocus>
  <input id="xq-n" placeholder="Quoi ? (ex. Courses, loyer, EDF…)" value="${o?esc(o.n):''}" aria-label="Nom" autocomplete="off">
  <h4>Catégorie</h4><div class="chips" id="xq-c">${XCATS.map(c=>`<button data-a="xcat" data-c="${c}" class="${c===xCat?'on':''}">${c}</button>`).join('')}</div>
  <h4>Payé par</h4><div class="chips" id="xq-b">${SH.members.map(m=>`<button data-a="xby" data-m="${esc(m)}" class="${m===xBy?'on':''}">${esc(m)}</button>`).join('')}</div>
  <label class="l">Date<input type="date" id="xq-d" value="${o?esc(o.d):today()}"></label><p class="note" id="xq-msg"></p>
  <div class="acts">${o?'<button data-a="xdelq">Supprimer</button>':''}<button data-a="close">Annuler</button><button class="pri" data-a="xsave">${o?'Enregistrer':'Ajouter'}</button></div>`}
document.addEventListener('input',e=>{const el=e.target;if(!space||!SH)return;
  if(el.id==='xq-n'&&!xManual){for(const[re,c]of XKW)if(re.test(el.value)){xCat=c;document.querySelectorAll('#xq-c button').forEach(x=>x.classList.toggle('on',x.dataset.c===c));break}return}
  const D=el.dataset;if(D.x==='name'){SH.name=el.value;saveHeader();return}
  if(D.xi!==undefined){SH.split.inc[D.xi]=el.value.trim();saveHeader();return}
  if(D.xp!==undefined){SH.split.pct[D.xp]=el.value.trim();saveHeader();return}});
function spaceHTML(){return`<h3>Budget partagé</h3><p class="note">Un budget commun pour un couple ou une colocation : chacun note ce qu'il paie, et Fincap calcule qui doit combien à qui. Ton budget perso reste privé.</p>
  ${DB?`<h4>Créer un budget partagé</h4><div class="f3"><label class="l">Nom<input id="sp-n" placeholder="ex. Coloc Saint-Denis"></label><label class="l">Ton prénom<input id="sp-me" placeholder="ex. Tidiane"></label><label class="l">Prénom de l'autre (optionnel)<input id="sp-o" placeholder="ex. Sarah"></label></div>
  <button class="pri" style="width:100%;margin-top:8px" data-a="spnew">Créer</button>
  <h4>Rejoindre avec un code</h4><div class="row" style="grid-template-columns:minmax(0,1fr) auto"><input id="sp-code" placeholder="Code à 6 caractères" autocapitalize="characters" aria-label="Code"><button data-a="spjoin">Rejoindre</button></div>
  <p class="note">Pour que l'autre personne puisse écrire dans le budget, partage-lui l'app depuis le menu Partager de Claude avec un accès en modification, puis donne-lui le code.</p>`:'<p class="note">Le budget partagé demande d\'être connecté : ouvre l\'app depuis Claude pour l\'utiliser.</p>'}
  <p class="note" id="sp-msg"></p><div class="acts"><button data-a="close">Fermer</button></div>`}
function settle(){const t={};S.members.forEach(m=>t[m]=0);let tot=0;const m=S.months[cur];if(!m)return{t,tot,moves:[]};
  allDep().forEach(c=>(m.dep[c]||[]).forEach(r=>{const v=num(r.v);if(!v)return;tot+=v;if(r.by&&t[r.by]!==undefined)t[r.by]+=v}));
  const n=S.members.length||1,share=tot/n,bal=S.members.map(x=>({m:x,b:t[x]-share}));const cr=bal.filter(x=>x.b>0.5).sort((a,b)=>b.b-a.b),db=bal.filter(x=>x.b<-0.5).sort((a,b)=>a.b-b.b),moves=[];
  let i=0,j=0;while(i<db.length&&j<cr.length){const a=Math.min(-db[i].b,cr[j].b);moves.push({from:db[i].m,to:cr[j].m,v:a});db[i].b+=a;cr[j].b-=a;if(-db[i].b<0.5)i++;if(cr[j].b<0.5)j++}
  return{t,tot,share,moves}}
function shareSec(){const st=settle(),mine=me();
  return sec('share',tname('share'),'',`<p class="note">Code à donner pour rejoindre : <b style="font-size:18px;letter-spacing:.1em;color:var(--ink)">${esc(space)}</b></p>
  <h4>Je suis</h4><div class="chips">${S.members.map(m=>`<button data-a="spme" data-m="${esc(m)}" class="${m===mine?'on':''}">${esc(m)}</button>`).join('')}</div>
  <div class="row" style="grid-template-columns:minmax(0,1fr) auto"><input id="sp-add" placeholder="Ajouter un membre" aria-label="Nouveau membre"><button data-a="spadd">Ajouter</button></div>
  <h4>Ce mois-ci</h4>${S.members.map(m=>`<div class="ro"><span>${esc(m)} a payé</span><span class="num">${eur(st.t[m])}</span></div>`).join('')}
  <div class="ro"><span>Part de chacun</span><span class="num">${eur(st.share||0)}</span></div>
  <div style="margin-top:10px">${st.moves.length?st.moves.map(x=>`<p style="margin:4px 0;font-weight:700">${esc(x.from)} doit ${eur(x.v)} à ${esc(x.to)}</p>`).join(''):'<p class="note">Vous êtes à l\'équilibre.</p>'}</div>
  <p class="note">Choisis qui a payé chaque dépense avec le petit menu à côté du montant. Les dépenses ajoutées avec + sont mises à ton nom.</p>`)}

/* ================= premier lancement ================= */
let onb={step:0,d:{}};
function maybeOnb(){if(!space&&!S.onboarded&&!monthsWithData().length&&view()==='mois'){onb={step:0,d:{}};openModal(onbHTML())}}
const BRK=[['Moins de 1 200 €',900],['1 200 à 2 000 €',1600],['2 000 à 3 000 €',2500],['3 000 à 5 000 €',4000],['5 000 à 10 000 €',7500],['Plus de 10 000 €',12000]];
const OB=[['loyer','Loyer'],['transport','Transports'],['tel','Téléphone et internet'],['assur','Assurances'],['abo','Abonnements (Netflix, Spotify…)'],['autres','Autres charges fixes']];
function onbHTML(){const d=onb.d,st=onb.step,dots=`<div class="dots">${[0,1,2,3].map(i=>`<i class="${i<=st?'on':''}"></i>`).join('')}</div>`;const v=k=>esc(d[k]||'');
  if(st===0){const exact=d.mode==='exact';return`${dots}<h3>Combien gagnes-tu par mois ?</h3><p class="note">Tous revenus compris : salaire, bourse, aides… Choisis une tranche, ou indique le montant exact.</p>
    <div class="chips brk">${BRK.map((b,j)=>`<button data-a="obbrk" data-j="${j}" class="${d.mode==='b'&&+d.bj===j?'on':''}">${b[0]}</button>`).join('')}<button data-a="obexact" class="${exact?'on':''}">Montant exact</button></div>
    ${exact?`<div class="f3"><label class="l">Salaire / revenus principaux<input class="am" inputmode="decimal" data-ob="sal" value="${v('sal')}" placeholder="0 €"></label><label class="l">Aides, bourse, APL<input class="am" inputmode="decimal" data-ob="aides" value="${v('aides')}" placeholder="0 €"></label><label class="l">Autres revenus<input class="am" inputmode="decimal" data-ob="autresrev" value="${v('autresrev')}" placeholder="0 €"></label></div>`:''}
    ${d.mode==='b'?`<p class="note">On part sur ${eur(BRK[+d.bj][1])} par mois. Tu pourras mettre le montant exact plus tard dans Revenus.</p>`:''}
    <p class="note" id="ob-msg" style="color:var(--bad)"></p>
    <div class="acts"><button data-a="obskip">Passer</button><button class="pri" data-a="obnext">Continuer</button></div>
    <p class="note" style="text-align:center;margin-top:14px"><button class="mini" data-a="objoin">On m'a invité dans un budget à plusieurs</button></p><p class="note" style="text-align:center;margin-top:4px"><button class="mini" data-a="seed">J'ai déjà mes chiffres de juin 2026 (fichier Excel)</button></p>`}
  if(st===1)return`${dots}<h3>Tes charges fixes</h3><p class="note">Ce que tu paies tous les mois. Laisse vide ce qui ne te concerne pas : tu pourras tout modifier ensuite.</p>
    <div class="f3">${OB.map(([k,l])=>`<label class="l">${l}<input class="am" inputmode="decimal" data-ob="${k}" value="${v(k)}" placeholder="0 €"></label>`).join('')}</div>
    <div class="acts"><button data-a="obback">Retour</button><button class="pri" data-a="obnext">Continuer</button></div>`;
  if(st===2)return`${dots}<h3>Un objectif d'épargne ?</h3><p class="note">Un voyage, le permis, un fonds d'urgence… Optionnel.</p>
    <div class="f3"><label class="l">Objectif<input data-ob="gn" value="${v('gn')}" placeholder="ex. Voyage"></label><label class="l">Montant<input class="am" inputmode="decimal" data-ob="ga" value="${v('ga')}" placeholder="0 €"></label><label class="l">Pour quand<input type="month" data-ob="gd" value="${v('gd')}"></label></div>
    <div class="acts"><button data-a="obback">Retour</button><button class="pri" data-a="obnext">Continuer</button></div>`;
  const rev=num(d.sal)+num(d.aides)+num(d.autresrev),fix=OB.reduce((a,[k])=>a+num(d[k]),0);
  return`${dots}<h3>Ton budget est prêt</h3><p class="note">Avec la règle 50/20/10/10/10, voici ce que tu peux viser chaque mois :</p>
    <div class="cats">${[['oblig',50],['var',20],['form',10],['inv',10],['ep',10]].map(([k,p])=>`<div class="cat" style="grid-template-columns:14px minmax(0,1fr) auto"><span class="dot" style="background:var(--c-${k})"></span><b>${LBL[k]} · ${p} %</b><span class="num">${eur(rev*p/100)}</span></div>`).join('')}</div>
    ${rev&&fix>rev*.5?`<p class="note" style="color:var(--bad);font-weight:700">Tes charges fixes (${eur(fix)}) dépassent 50 % de tes revenus : c'est souvent le cas en début de vie active, l'app t'aidera à garder le reste sous contrôle.</p>`:''}
    <div class="acts"><button data-a="obback">Retour</button><button class="pri" data-a="obdone">C'est parti</button></div>`}
function obFinish(){const d=onb.d,k=mk(new Date()),m=ensureMonth(k);
  m.rev=[[d.mode==='b'?'Revenus (estimation)':'Salaire',d.sal],['Aides',d.aides],['Autres revenus',d.autresrev]].filter(x=>num(x[1])).map(([n,v])=>({n,v:String(num(v)),r:true}));
  if(!m.rev.length)m.rev=[{n:'Salaire',v:0,r:true}];
  if(num(d.abo))S.subs.push({id:uid(),n:'Mes abonnements',amount:String(num(d.abo)),day:5,freq:'mensuel',month:1,cat:'oblig',on:true,start:k});
  m.dep.oblig=OB.filter(([x])=>x!=='abo'&&num(d[x])).map(([x,l])=>({n:l.replace(/ \(.*\)/,''),v:String(num(d[x])),r:true}));
  if(d.gn||num(d.ga))S.goals.push({n:d.gn||'Mon objectif',target:num(d.ga),saved:0,due:d.gd||''});
  S.onboarded=true;cur=k;save();closeModal();render();toast('Ton budget est prêt. Ajoute tes dépenses avec le bouton +')}

/* ================= défis et badges ================= */
const CH=[['Zéro resto cette semaine',7],['Pas de livraison de repas',7],['Aucune dépense plaisir pendant 3 jours',3],['Mettre 50 € de côté cette semaine',7],['Cuisiner tous mes repas pendant 5 jours',5],['Pas de shopping en ligne pendant 2 semaines',14]];
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
function planOK(k){const t=totals(k);if(!t.rev)return false;const p=x=>t[x]/t.rev,T=x=>num(S.targets[x])/100;return p('oblig')<=T('oblig')&&p('var')<=T('var')&&p('ep')>=T('ep')}
function streaks(){const ks=doneMonths();let best=0,run=0,prev=null;for(const k of ks){if(planOK(k))run=(prev&&mdiff(prev,k)===1&&run)?run+1:1;else run=0;best=Math.max(best,run);prev=k}return{best,cur:run}}
function badges(){const ks=doneMonths(),r=k=>{const t=totals(k);return t.rev?t.ep/t.rev:0},st=streaks(),won=S.challenges.filter(c=>c.status==='ok').length;
  const liv=S.assets.filter(a=>a.type===TYPES[0]).reduce((s,a)=>s+num(a.val),0),ob=avgOblig();
  return[['Premier mois','Terminer un mois complet',ks.length>0],['Épargnant','Épargner 10 % en un mois',ks.some(k=>r(k)>=.1)],['Super épargnant','Épargner 20 % en un mois',ks.some(k=>r(k)>=.2)],
    ['3 mois parfaits','Respecter le plan 3 mois de suite',st.best>=3],['6 mois parfaits','Respecter le plan 6 mois de suite',st.best>=6],['Bouclier','Fonds d\'urgence de 3 mois',ob>0&&liv/ob>=3],
    ['Investisseur','Faire un premier versement',S.invest.some(x=>(x.ops||[]).length)],['Objectif atteint','Atteindre un objectif d\'épargne',S.goals.some(g=>num(g.target)>0&&goalSaved(g)>=num(g.target))],
    ['Premier défi','Réussir un défi',won>=1],['Champion','Réussir 5 défis',won>=5],
    ['1 an sur Fincap','Remplir 12 mois au total',ks.length>=12],['Série de 12','Respecter le plan 12 mois de suite',st.best>=12],
    ['Premiers 1 000 €','Patrimoine d\'au moins 1 000 €',assetVal()>=1000],['Cap des 10 000 €','Patrimoine d\'au moins 10 000 €',assetVal()>=10000],['Cap des 50 000 €','Patrimoine d\'au moins 50 000 €',assetVal()>=50000],
    ['Investi 1 000 €','Verser 1 000 € au total',invTot()>=1000],['Investi 10 000 €','Verser 10 000 € au total',invTot()>=10000],
    ['Sur mesure','Créer ta propre catégorie',S.custom.length>0],['Esprit d\'équipe','Créer ou rejoindre un budget à plusieurs',(P||S).spaces.length>0]]}
/* badges annuels : calculés sur l'année Y, remis à zéro le 1er janvier */
function yearBadges(Y){const ks=doneMonths().filter(k=>k.startsWith(Y)),T=ks.map(k=>({k,t:totals(k)})),n=ks.length;
  const rev=T.reduce((a,x)=>a+x.t.rev,0),ep=T.reduce((a,x)=>a+x.t.ep,0);
  const varOk=T.filter(x=>x.t.rev&&x.t.var<=x.t.rev*num(S.targets.var)/100).length,impOk=T.filter(x=>x.t.imp<=num(S.impBudget)).length,plan=ks.filter(planOK).length;
  const invM=new Set();S.invest.forEach(x=>(x.ops||[]).forEach(o=>{if(o.d&&o.d.startsWith(Y))invM.add(o.d.slice(0,7))}));
  const ch=S.challenges.filter(c=>c.status==='ok'&&(c.start||'').startsWith(Y)).length;
  const wk=Object.keys(S.worth).filter(k=>k.startsWith(Y)).sort(),wUp=wk.length>1&&num(S.worth[wk[wk.length-1]])>num(S.worth[wk[0]]);
  const gm=k=>{const t=totals(k);return t.rev?t.ep/t.rev:0};
  return[['Épargnant de l\'année','Épargner 10 % en moyenne sur l\'année',n>=3&&rev>0&&ep/rev>=.1],['Grand épargnant','Épargner 20 % en moyenne sur l\'année',n>=3&&rev>0&&ep/rev>=.2],
    ['Jamais dans le rouge','Aucun mois en négatif (3 mois minimum)',n>=3&&T.every(x=>x.t.ep>=0)],['Vie maîtrisée','Rester sous le budget vie quotidienne 6 mois',varOk>=6],
    ['Imprévus sous contrôle','Rester dans l\'enveloppe imprévus 6 mois',impOk>=6],['Plan tenu','Respecter le plan 6 mois dans l\'année',plan>=6],
    ['Année complète','Remplir les 12 mois de l\'année',n>=12],['Investisseur régulier','Investir pendant 6 mois différents',invM.size>=6],
    ['Défis de l\'année','Réussir 3 défis dans l\'année',ch>=3],['Patrimoine en hausse','Finir l\'année plus riche qu\'au début',wUp],['Mois record','Épargner 30 % sur un mois',ks.some(k=>gm(k)>=.3)]]}
const MEDAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="6"/><path d="M8.5 9 6 2h4l2 4 2-4h4l-2.5 7"/><path d="M12 11.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z"/></svg>';
function motivation(){const st=streaks(),B=badges(),nb=B.filter(b=>b[2]).length,today_=today();
  const act=S.challenges.map((c,i)=>({c,i})).filter(o=>o.c.status==='run'),done=S.challenges.filter(c=>c.status!=='run');
  const chal=act.map(({c,i})=>{const days=[...Array(num(c.days))].map((_,j)=>addDays(c.start,j)),n=c.checks.length;
    return`<div class="card"><div class="t"><h3>${esc(c.t)}</h3><span class="num">${n}/${c.days}</span></div><div class="days">${days.map((d,j)=>`<button data-a="chday" data-i="${i}" data-d="${d}" class="${c.checks.includes(d)?'on':''}"${d>today_?' disabled':''} aria-label="Jour ${j+1}">${j+1}</button>`).join('')}</div>
    <div class="bar"><i style="width:${n/c.days*100}%;background:var(--acc)"></i></div><p class="note">Coche chaque jour réussi. ${days[days.length-1]<today_?'Le défi est terminé : valide-le ou abandonne.':''}</p><button class="mini" data-a="chquit" data-i="${i}">Abandonner</button></div>`}).join('');
  return`<div class="col" style="max-width:none"><div class="gh"><h3 class="grp ht">${ic('flag')}Défis</h3></div>
  <div class="kpis"><div class="kpi"><small>Série en cours</small><strong>${st.cur} mois</strong><small>plan respecté d'affilée</small></div><div class="kpi"><small>Meilleure série</small><strong>${st.best} mois</strong></div><div class="kpi"><small>Défis réussis</small><strong>${done.filter(c=>c.status==='ok').length}</strong></div></div>
  <div class="grid">${chal}</div>
  ${sec('ch-new','Lancer un défi','',`<div class="chips">${CH.map((c,j)=>`<button data-a="chstart" data-j="${j}">${c[0]}</button>`).join('')}</div><h4>Ou crée le tien</h4><div class="f3"><label class="l">Défi<input id="ch-t" placeholder="ex. Pas de café acheté"></label><label class="l">Nombre de jours<input id="ch-d" class="am" inputmode="numeric" value="7"></label></div><button class="pri" style="width:100%;margin-top:8px" data-a="chcustom">Lancer ce défi</button>`)}
  ${(()=>{const Y=String(new Date().getFullYear()),YB=yearBadges(Y),ny=YB.filter(b=>b[2]).length;
    const past=[...new Set(monthsWithData().map(k=>k.slice(0,4)))].filter(y=>y<Y).sort().reverse().map(y=>({y,b:yearBadges(y).filter(b=>b[2])})).filter(x=>x.b.length);
    return`<div class="gh"><h3 class="grp ht">${ic('trophy')}Badges ${Y} · ${ny}/${YB.length}</h3></div><p class="note" style="margin:-4px 0 10px">Valables jusqu'au 31 décembre ${Y}. Ils repartent à zéro le 1er janvier : à toi de les regagner l'an prochain.</p>
    <div class="badges">${YB.map(([t,d,ok])=>`<div class="badge yr ${ok?'on':''}">${MEDAL}<b>${t}</b><span>${d}</span>${ok?`<small>Expire le 31/12/${Y}</small>`:''}</div>`).join('')}</div>
    ${past.length?sec('palmares','Palmarès des années passées','',past.map(x=>`<p style="margin:6px 0"><b>${x.y}</b> · ${x.b.length} badge${x.b.length>1?'s':''} : ${x.b.map(b=>b[0]).join(', ')}</p>`).join('')):''}`})()}
  <div class="gh"><h3 class="grp ht">${ic('trophy')}Badges permanents · ${nb}/${B.length}</h3></div><p class="note" style="margin:-4px 0 10px">Gagnés pour toujours.</p>
  <div class="badges">${B.map(([t,d,ok])=>`<div class="badge ${ok?'on':''}">${MEDAL}<b>${t}</b><span>${d}</span></div>`).join('')}</div></div>`}

/* ================= export PDF / Excel ================= */
let downloads=null;
function exportSec(){return sec('export',tname('export'),'',`<p class="note">Télécharge ton budget pour le garder, l'imprimer ou l'envoyer.</p>
  <div class="f3"><button data-a="xp" data-f="pdf" data-r="m">PDF · ${esc(mlabel(cur))}</button><button data-a="xp" data-f="xlsx" data-r="m">Excel · ${esc(mlabel(cur))}</button><button data-a="xp" data-f="pdf" data-r="y">PDF · année ${cur.slice(0,4)}</button><button data-a="xp" data-f="xlsx" data-r="y">Excel · année ${cur.slice(0,4)}</button></div><p class="note" id="xpmsg"></p>`)}
function loadLib(src,g){return new Promise((res,rej)=>{if(window[g])return res(window[g]);const s=document.createElement('script');s.src=src;s.onload=()=>window[g]?res(window[g]):rej();s.onerror=rej;document.head.appendChild(s)})}
const plain=s=>String(s).replace(/[  ]/g,' ');
const peur=v=>plain(eur(v)),pfmt2=v=>plain(fmt2.format(v));
function linesOf(k){const m=S.months[k]||{rev:[],dep:{}},out=[];(m.rev||[]).forEach(r=>num(r.v)&&out.push(['Revenus',r.n||'',num(r.v),r.d||'']));
  allDep().forEach(c=>(m.dep[c]||[]).forEach(r=>num(r.v)&&out.push([plain(lbl(c)).replace(/&amp;/g,'&'),r.n||'',num(r.v),r.d||''])));instFor(k).forEach(x=>out.push([plain(lbl(x.cat)),x.n+(x.sub?' (abonnement)':' ('+x.i+'/'+x.c+')'),Math.round(x.v*100)/100,'']));return out}
async function doExport(f,r){const msg=$('xpmsg');const ks=r==='m'?[cur]:monthsWithData().filter(k=>k.startsWith(cur.slice(0,4)));
  if(!ks.length||!ks.some(hasData)){msg.textContent='Rien à exporter pour cette période.';return}

  msg.textContent='Préparation du fichier…';const name=`Fincap-${r==='m'?cur:cur.slice(0,4)}.${f}`;
  try{let data;
    if(f==='xlsx'){const X=await loadLib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','XLSX');const wb=X.utils.book_new();
      const sum=[['Mois','Revenus','Obligatoires','Variables','Formations','Investissements','Dons','Épargne','Taux d\'épargne']];
      ks.forEach(k=>{const t=totals(k);sum.push([mlabel(k),t.rev,t.oblig,t.var,t.form,t.inv,t.dons,t.ep,t.rev?Math.round(t.ep/t.rev*1000)/10+' %':''])});
      X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(sum),'Résumé');
      ks.forEach(k=>X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Catégorie','Nom','Montant (€)','Date'],...linesOf(k)]),mshort(k).replace(/\W+/g,' ').trim().slice(0,31)));
      data=X.write(wb,{bookType:'xlsx',type:'array'})}
    else{await loadLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','jspdf');const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});let y=20;
      const line=(t,x,opt={})=>{doc.setFont('helvetica',opt.b?'bold':'normal');doc.setFontSize(opt.s||10);doc.setTextColor(...(opt.c||[30,35,40]));doc.text(t,x,y,opt.r?{align:'right'}:undefined)};
      const nl=h=>{y+=h;if(y>280){doc.addPage();y=20}};
      doc.setFillColor(58,26,168);doc.rect(0,0,210,12,'F');line('Fincap',14,{b:1,s:22});line(r==='m'?'Bilan de '+mlabel(cur):'Bilan '+cur.slice(0,4),196,{s:12,r:1,c:[100,105,110]});nl(12);
      if(r==='y'){let T={rev:0,out:0,ep:0};ks.forEach(k=>{const t=totals(k);T.rev+=t.rev;T.out+=t.out;T.ep+=t.ep});
        line('Revenus : '+peur(T.rev)+'    Dépenses : '+peur(T.out)+'    Épargne : '+peur(T.ep),14,{b:1,s:11});nl(10);
        line('Mois',14,{b:1});line('Revenus',90,{b:1,r:1});line('Dépenses',130,{b:1,r:1});line('Épargne',165,{b:1,r:1});line('Taux',196,{b:1,r:1});nl(7);
        ks.forEach(k=>{const t=totals(k);line(mlabel(k),14);line(peur(t.rev),90,{r:1});line(peur(t.out),130,{r:1});line(peur(t.ep),165,{r:1});line(t.rev?Math.round(t.ep/t.rev*100)+' %':'-',196,{r:1});nl(6)});nl(6)}
      ks.forEach(k=>{const t=totals(k);if(r==='y'){line(mlabel(k),14,{b:1,s:13});nl(8)}
        [['Revenus',t.rev],...SUMK.map(c=>[plain(lbl(c)),t[c]])].forEach(([l,v])=>{line(l,14,{b:l==='Revenus'||l==='Épargne'});line(peur(v),110,{r:1});if(t.rev&&l!=='Revenus'){line(Math.round(v/t.rev*100)+' %',130,{r:1,c:[100,105,110]})}nl(6)});nl(4);
        line('Détail',14,{b:1,s:11});nl(7);linesOf(k).forEach(([c,n,v,d])=>{line(String(c).slice(0,22),14,{c:[100,105,110],s:9});line(String(n).slice(0,48),60,{s:9});line(pfmt2(v),196,{r:1,s:9});nl(5)});nl(8)});
      line('Généré par Fincap le '+new Date().toLocaleDateString('fr-FR'),14,{s:8,c:[140,145,150]});data=doc.output('arraybuffer')}
    if(downloads)await downloads.save({filename:name,data});
    else{const u=URL.createObjectURL(new Blob([data],{type:f==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
    msg.textContent='Fichier prêt : '+name}
  catch(e){msg.textContent=e&&e.code==='declined'?'Téléchargement annulé.':e&&e.code?'Le téléchargement a échoué ('+e.code+').':'Impossible de préparer le fichier (connexion ?).'}}

document.addEventListener('change',async e=>{if(e.target.id!=='space')return;const v=e.target.value;if(v==='+'){e.target.value=space;openModal(spaceHTML());return}switchSpace(v)});
document.addEventListener('input',e=>{const k=e.target.dataset.ob;if(k)onb.d[k]=e.target.value.trim()});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=+b.dataset.i;
  switch(a){
  case'onb':onb={step:0,d:{}};openModal(onbHTML());return;
  case'obbrk':onb.d.mode='b';onb.d.bj=b.dataset.j;onb.d.sal=String(BRK[+b.dataset.j][1]);onb.d.aides='';onb.d.autresrev='';$('dlg').innerHTML=onbHTML();return;
  case'obexact':if(onb.d.mode!=='exact'){onb.d.mode='exact';onb.d.sal='';}$('dlg').innerHTML=onbHTML();setTimeout(()=>{const x=document.querySelector('[data-ob=sal]');x&&x.focus()},30);return;
  case'obnext':if(onb.step===0&&!(num(onb.d.sal)+num(onb.d.aides)+num(onb.d.autresrev))){$('ob-msg').textContent='Choisis une tranche ou indique un montant.';return}onb.step++;$('dlg').innerHTML=onbHTML();$('dlg').scrollTop=0;return;
  case'obback':onb.step=Math.max(0,onb.step-1);$('dlg').innerHTML=onbHTML();return;
  case'obskip':S.onboarded=true;save();closeModal();render();return;
  case'obdone':obFinish();return;
  case'spnew':{const n=$('sp-n').value.trim()||'Budget commun',m1=$('sp-me').value.trim(),m2=$('sp-o').value.trim();if(!m1){$('sp-msg').textContent='Indique ton prénom.';$('sp-me').focus();return}
    const code=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');const st=blank();st.name=n;st.members=[m1,...(m2?[m2]:[])];st.onboarded=true;
    b.disabled=true;try{await DB.doc('foyers/'+code).set({state:st,at:new Date().toISOString()})}catch(err){$('sp-msg').textContent='Création impossible ('+(err&&err.code||'erreur')+').';b.disabled=false;return}
    st.migrated=true;try{await DB.doc('foyers/'+code).set({state:normSH(st),at:new Date().toISOString()})}catch(e){}P.spaces.push({code,name:n});await savePersonal();closeModal();setMe(m1,code);await switchSpace(code);toast('Budget créé. Code à partager : '+code);return}
  case'spjoin':{const code=$('sp-code').value.trim().toUpperCase();if(code.length<4){$('sp-msg').textContent='Entre le code reçu.';return}
    try{const d=await DB.doc('foyers/'+code).get();if(!d.exists){$('sp-msg').textContent='Code introuvable. Vérifie-le, ou demande à la personne de te partager l\'app.';return}
      if(!P.spaces.some(x=>x.code===code))P.spaces.push({code,name:(d.data().state||{}).name||code});await savePersonal();closeModal();await switchSpace(code)}
    catch(err){$('sp-msg').textContent='Impossible de rejoindre ce budget.'}return}
  case'spme':setMe(b.dataset.m);render();return;
  case'objoin':closeModal();S.onboarded=true;save();openModal(spaceHTML());setTimeout(()=>{const x=$('sp-code');x&&x.focus()},50);return;
  case'spperso':switchSpace('');return;
  case'xwho':askMe();return;
  case'xme':setMe(b.dataset.m);closeModal();render();toast('Tes dépenses seront mises au nom de '+b.dataset.m);return;
  case'xmeadd':{const n=$('xme-new').value.trim();if(!n)return;if(!SH.members.includes(n))SH.members.push(n);saveHeader();setMe(n);closeModal();render();return}
  case'xcat':xManual=true;xCat=b.dataset.c;document.querySelectorAll('#xq-c button').forEach(x=>x.classList.toggle('on',x.dataset.c===xCat));return;
  case'xby':xBy=b.dataset.m;document.querySelectorAll('#xq-b button').forEach(x=>x.classList.toggle('on',x.dataset.m===xBy));return;
  case'xsave':{const v=num($('xq-v').value);if(!(v>0)){$('xq-msg').textContent='Indique un montant.';return}if(!xBy){$('xq-msg').textContent='Choisis qui a payé.';return}
    const o={type:'exp',n:$('xq-n').value.trim()||xCat,v,by:xBy,cat:xCat,d:$('xq-d').value||today()};const col=HDR.collection('ops');b.disabled=true;
    try{if(xEdit){await col.doc(xEdit.id).update(o)}else{o.at=new Date().toISOString();await col.add(o)}closeModal();toast(xEdit?'Dépense modifiée':`${eur(v)} ajouté · payé par ${xBy}`)}catch(err){$('xq-msg').textContent='Non enregistré, vérifie ta connexion.';b.disabled=false}return}
  case'xedit':{const o=OPS.find(x=>x.id===b.dataset.id);if(o)openModal(xquickHTML(o));return}
  case'xdelq':{if(armed!=='xd'){armed='xd';b.textContent='Confirmer la suppression';return}armed=null;const o=xEdit;try{await HDR.collection('ops').doc(o.id).delete();closeModal();toast('Dépense supprimée',async()=>{const c={...o};delete c.id;await HDR.collection('ops').doc(o.id).set(c)})}catch(err){}return}
  case'xdel':{const o=OPS.find(x=>x.id===b.dataset.id);if(!o)return;try{await HDR.collection('ops').doc(o.id).delete();toast('Remboursement annulé')}catch(err){}return}
  case'xsettle':{const m=moves(balances())[+b.dataset.k];if(!m)return;if(armed!=='xs'+b.dataset.k){armed='xs'+b.dataset.k;b.textContent=`Confirmer : ${m.from} a payé ${eur(m.v)}`;return}armed=null;
    try{await HDR.collection('ops').add({type:'settle',from:m.from,to:m.to,v:m.v,d:today(),at:new Date().toISOString()});toast('Remboursement enregistré')}catch(err){toast('Non enregistré, vérifie ta connexion')}return}
  case'xadd':{const n=$('x-add').value.trim();if(!n||SH.members.includes(n))return;SH.members.push(n);saveHeader();render();return}
  case'xrm':SH.members=SH.members.filter(m=>m!==b.dataset.m);saveHeader();render();return;
  case'xmode':SH.split.mode=b.dataset.m;saveHeader();OPEN.add('x-set2');render();return;
  case'xleave':{if(armed!=='xl'){armed='xl';b.textContent='Confirmer : quitter ce budget';return}armed=null;const c=space;P.spaces=P.spaces.filter(x=>x.code!==c);await savePersonal();await switchSpace('');toast('Tu as quitté ce budget sur ce téléphone');return}
  case'spadd':{const n=$('sp-add').value.trim();if(!n||S.members.includes(n))return;S.members.push(n);save();render();return}
  case'chstart':{const[t,d]=CH[+b.dataset.j];S.challenges.push({id:uid(),t,days:d,start:today(),checks:[],status:'run'});save();render();toast('Défi lancé : '+t);return}
  case'chcustom':{const t=$('ch-t').value.trim(),d=Math.max(1,Math.min(60,Math.round(num($('ch-d').value))));if(!t){$('ch-t').focus();return}S.challenges.push({id:uid(),t,days:d,start:today(),checks:[],status:'run'});save();render();return}
  case'chday':{const c=S.challenges[i],d=b.dataset.d;c.checks=c.checks.includes(d)?c.checks.filter(x=>x!==d):[...c.checks,d];
    if(c.checks.length>=num(c.days)){c.status='ok';toast('Bravo, défi réussi : '+c.t)}save();render();return}
  case'chquit':{const c=S.challenges[i];if(armed!=='q'+c.id){armed='q'+c.id;b.textContent='Confirmer l\'abandon';return}armed=null;c.status='ko';save();render();return}
  case'xp':doExport(b.dataset.f,b.dataset.r);return;
  }});
try{claude.use('downloads').then(d=>{downloads=d}).catch(()=>{})}catch(e){}

/* ================= compte en ligne (Supabase, version indépendante) ================= */
const SB_URL='https://jwvlfzcapduiqjczjqvt.supabase.co',SB_KEY='sb_publishable_0lX1x6tOg-v2kNdgjUkueg_v0THti0N',SITE='https://tdi931.github.io/fincap/';
let SBC=null,SBU=null,authLock=false,authMode='in';
function sbDB(){const uid=SBU.id;
  const pass=r=>{if(r.error)throw r.error;return r.data};
  const opsCol=code=>({
    add:async d=>{const r=pass(await SBC.from('ops').insert({code,data:d}).select('id').single());return opsDoc(code,r.id)},
    doc:id=>opsDoc(code,id),
    onSnapshot:(next,err)=>{let alive=true;const pull=async()=>{try{const rows=pass(await SBC.from('ops').select('id,data').eq('code',code).order('created_at'));if(alive)next({docs:rows.map(x=>({id:x.id,data:()=>x.data}))})}catch(e){err&&err(e)}};
      pull();const ch=SBC.channel('ops-'+code+'-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'ops',filter:'code=eq.'+code},pull).subscribe();
      return()=>{alive=false;SBC.removeChannel(ch)}}});
  const opsDoc=(code,id)=>({id,
    get:async()=>{const r=pass(await SBC.from('ops').select('data').eq('id',id).maybeSingle());return{exists:!!r,data:()=>r&&r.data}},
    set:async d=>{pass(await SBC.from('ops').upsert({id,code,data:d}))},
    update:async d=>{const r=pass(await SBC.from('ops').select('data').eq('id',id).single());pass(await SBC.from('ops').update({data:{...r.data,...d}}).eq('id',id))},
    delete:async()=>{pass(await SBC.from('ops').delete().eq('id',id))}});
  const hhDoc=code=>({
    get:async()=>{let r=pass(await SBC.from('households').select('header').eq('code',code).maybeSingle());let h=r&&r.header;
      if(!h){const j=await SBC.rpc('join_household',{c:code});h=j.error?null:j.data}return{exists:!!h,data:()=>({state:h})}},
    set:async d=>{pass(await SBC.from('households').upsert({code,header:d.state}));await SBC.from('household_members').upsert({code,user_id:uid},{ignoreDuplicates:true})},
    onSnapshot:(next)=>{const pull=async()=>{const r=await SBC.from('households').select('header').eq('code',code).maybeSingle();if(r.data)next({exists:true,data:()=>({state:r.data.header})})};
      const ch=SBC.channel('hh-'+code+'-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'households',filter:'code=eq.'+code},pull).subscribe();return()=>SBC.removeChannel(ch)},
    collection:c=>opsCol(code)});
  const budDoc={get:async()=>{const r=pass(await SBC.from('budgets').select('state').eq('user_id',uid).maybeSingle());return{exists:!!r,data:()=>r&&{state:r.state}}},
    set:async d=>{pass(await SBC.from('budgets').upsert({user_id:uid,state:d.state,updated_at:new Date().toISOString()}))}};
  return{doc:p=>{if(p.startsWith('data/users/'))return budDoc;const m=p.match(/^foyers\/([^/]+)(?:\/ops\/(.+))?$/);if(m&&m[2])return opsDoc(m[1],m[2]);if(m)return hhDoc(m[1]);throw new Error('chemin inconnu '+p)},
    collection:p=>{const m=p.match(/^foyers\/([^/]+)\/ops$/);if(m)return opsCol(m[1]);throw new Error('collection inconnue '+p)}}}
async function initCloud(){try{await loadLib('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js','supabase')}catch(e){return false}
  try{SBC=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){SBC=null;return false}
  SBC.auth.onAuthStateChange((ev,ses)=>{if(ev==='PASSWORD_RECOVERY'){SBU=ses&&ses.user;authLock=true;openModal(authHTML('newpw'))}});
  status('Connexion…');let ses=null;try{ses=(await SBC.auth.getSession()).data.session}catch(e){}
  if(ses&&ses.user){await startCloud(ses.user);return true}
  render();authLock=true;openModal(authHTML('in'));return true}
async function startCloud(u){SBU=u;authLock=false;closeModal();DB=sbDB();ref=DB.doc('data/users/'+u.id+'/budget');PREF=ref;
  let local=null;try{const x=localStorage.getItem('budget-app-v1');if(x)local=norm(JSON.parse(x))}catch(e){}
  try{const d=await ref.get();if(d.exists&&d.data().state&&Object.keys(d.data().state).length){S=norm(d.data().state)}
    else{S=local||S;dirty=true;await flush();if(local&&monthsWithData().length)toast('Tes données de ce téléphone sont maintenant sauvegardées en ligne')}}
  catch(e){if(local)S=local;status('Hors connexion : données de ce téléphone')}
  P=S;if(!$('st').textContent.startsWith('Hors'))status('✓ Synchronisé');render();
  {const last=lsGet('fincap-space');if(last&&P.spaces.some(x=>x.code===last)){switchSpace(last);return}}maybeOnb()}
function authHTML(m){authMode=m;const L={in:['Connexion','Se connecter'],up:['Créer ton compte','Créer mon compte'],forgot:['Mot de passe oublié','Recevoir le lien'],newpw:['Nouveau mot de passe','Enregistrer']}[m];
  return`<div style="display:flex;align-items:center;gap:12px;margin-bottom:6px"><svg width="44" height="44" viewBox="0 0 76 76" aria-hidden="true"><rect width="76" height="76" rx="18" fill="#00c2a8"/><path d="M0 46 L76 18 V58 a18 18 0 0 1-18 18 H18 a18 18 0 0 1-18-18Z" fill="#3a1aa8"/><path d="M22 54V22h18M22 37h13" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 50l8-16 8 16" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/></svg><h3 style="margin:0">${L[0]}</h3></div>
  <p class="note">${m==='up'?'Ton compte garde ton budget en sécurité et le synchronise sur ton téléphone et ton ordi.':m==='forgot'?'Indique ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.':m==='newpw'?'Choisis ton nouveau mot de passe (8 caractères minimum).':'Retrouve ton budget sur tous tes appareils.'}</p>
  <form id="authf" onsubmit="return false" style="display:grid;gap:10px;margin-top:8px">
  ${m!=='newpw'?`<label class="l">E-mail<input type="email" id="au-e" autocomplete="email" inputmode="email" autocapitalize="none"></label>`:''}
  ${m!=='forgot'?`<label class="l">Mot de passe<input type="password" id="au-p" autocomplete="${m==='in'?'current-password':'new-password'}"></label>`:''}
  <p class="note" id="au-msg" style="margin:0"></p>
  <button class="pri" style="width:100%" data-a="auth">${L[1]}</button></form>
  <div style="display:grid;gap:6px;margin-top:12px;text-align:center">
  ${m==='in'?'<button class="linkb" data-a="authm" data-m="up">Pas encore de compte ? Créer un compte</button><button class="linkb" data-a="authm" data-m="forgot">Mot de passe oublié ?</button>':m!=='newpw'?'<button class="linkb" data-a="authm" data-m="in">J\'ai déjà un compte : me connecter</button>':''}
  ${m!=='newpw'?'<button class="linkb" style="color:var(--mute)" data-a="authlocal">Continuer sans compte (données seulement sur ce téléphone)</button>':''}</div>`}
const authErr=e=>{const t=String(e&&e.message||e||'');return/Invalid login/i.test(t)?'E-mail ou mot de passe incorrect.':/not confirmed/i.test(t)?'Confirme d\'abord ton e-mail avec le lien reçu (regarde aussi les spams).':/already registered|already exists/i.test(t)?'Un compte existe déjà avec cet e-mail : connecte-toi.':/Password should be|at least/i.test(t)?'Le mot de passe doit faire au moins 8 caractères.':/rate limit|too many/i.test(t)?'Trop d\'essais, réessaie dans quelques minutes.':/fetch|network/i.test(t)?'Pas de connexion internet.':'Erreur : '+t}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||!SBC)return;const a=b.dataset.a;
  if(a==='authm'){$('dlg').innerHTML=authHTML(b.dataset.m);return}
  if(a==='authlocal'){authLock=false;closeModal();SBC=null;ref=null;PREF=null;try{const x=localStorage.getItem('budget-app-v1');if(x)S=norm(JSON.parse(x))}catch(err){}P=S;status('✓ Enregistré sur cet appareil');render();maybeOnb();return}
  if(a==='sbout'){if(armed!=='sbout'){armed='sbout';b.textContent='Confirmer la déconnexion';return}armed=null;await flushNow();await SBC.auth.signOut();try{localStorage.removeItem('budget-app-v1');localStorage.removeItem('fincap-space')}catch(err){}location.reload();return}
  if(a!=='auth')return;const msg=$('au-msg'),em=($('au-e')||{}).value?.trim(),pw=($('au-p')||{}).value||'';msg.style.color='var(--bad)';
  if(authMode!=='newpw'&&!/^\S+@\S+\.\S+$/.test(em||'')){msg.textContent='Indique un e-mail valide.';return}
  if(authMode!=='forgot'&&pw.length<(authMode==='in'?1:8)){msg.textContent=authMode==='in'?'Indique ton mot de passe.':'Le mot de passe doit faire au moins 8 caractères.';return}
  b.disabled=true;msg.style.color='var(--mute)';msg.textContent='Un instant…';
  try{if(authMode==='in'){const r=await SBC.auth.signInWithPassword({email:em,password:pw});if(r.error)throw r.error;await startCloud(r.data.user);toast('Connecté. Bienvenue !');return}
    if(authMode==='up'){const r=await SBC.auth.signUp({email:em,password:pw,options:{emailRedirectTo:SITE}});if(r.error)throw r.error;
      if(r.data.session){await startCloud(r.data.user);toast('Compte créé. Bienvenue sur Fincap !');return}
      $('dlg').innerHTML=authHTML('in');$('au-e').value=em;const m2=$('au-msg');m2.style.color='var(--ok)';m2.textContent='Compte créé ! Ouvre l\'e-mail de confirmation (regarde les spams), clique le lien, puis reviens ici te connecter.';return}
    if(authMode==='forgot'){const r=await SBC.auth.resetPasswordForEmail(em,{redirectTo:SITE});if(r.error)throw r.error;msg.style.color='var(--ok)';msg.textContent='E-mail envoyé. Clique le lien reçu pour choisir un nouveau mot de passe.';b.disabled=false;return}
    if(authMode==='newpw'){const r=await SBC.auth.updateUser({password:pw});if(r.error)throw r.error;await startCloud(r.data.user);toast('Mot de passe changé');return}}
  catch(err){msg.style.color='var(--bad)';msg.textContent=authErr(err);b.disabled=false}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('#authf')){e.preventDefault();const b=document.querySelector('#authf [data-a=auth]');b&&b.click()}});

try{if(!window.claude&&'serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js')}catch(e){}
load();
}
