/* js/qp-ui.js - Stage 3.5 / N1: post-exam QUESTION PANEL (all questions, one screen) + ENLARGED viewer with Next/Previous.
   Uses the app's own mtAnalyze() output (same statuses/marks as every analysis screen). Read-only: changes no data.
   Statuses: Correct, Wrong, Not attempted (+ Marked for review). Every status has a symbol AND a word (never colour alone). */
(function(){
const QP=window.QP={f:"all",s:"all",mode:"grid",list:[],idx:0,open:false,layer:null,zoom:false,last:null,aid:null};
const ST={correct:["✔","Correct","ok"],wrong:["✘","Wrong","no"],unattempted:["—","Not attempted",""]};
const FL=[["all","All"],["correct","✔ Correct"],["wrong","✘ Wrong"],["unattempted","— Not attempted"],["att","Answered"],["marked","⚑ Marked"]];
const sgn=m=>(m>0?"+":"")+m;
function attempt(){const a=S.mt.find(x=>x.id==MTA);return a?mtAnalyze(a):null}
function match(x,f){return f=="all"||(f=="att"?x.has:f=="marked"?x.marked:x.status==f)}
function base(A){return QP.s=="all"?A.Q:A.Q.filter(x=>x.s==QP.s)}
function filtered(A){return base(A).filter(x=>match(x,QP.f))}
function cnt(A,f){return base(A).filter(x=>match(x,f)).length}
function tile(x){const s=ST[x.status];return`<button class="qp-t qp-${x.status}${QP.last===x.n?" qp-last":""}" onclick="QPo(${x.n})" aria-label="Question ${x.n}, ${s[1]}${x.marked?", marked for review":""}, ${sgn(x.marks)} marks"><b>${x.n}</b><span>${s[0]}${x.marked?"⚑":""}</span></button>`}
function row(x){const s=ST[x.status];return`<button class="qp-r" onclick="QPo(${x.n})" aria-label="Question ${x.n}, ${s[1]}"><b>Q${x.n}</b><span class="pill ${s[2]}">${s[0]} ${s[1]} ${sgn(x.marks)}</span><span class="pill a">${esc(x.s)}</span>${x.marked?'<span class="pill">⚑ marked</span>':""}<span class="qp-m">${esc(x.ch)} · ${fm(x.t)}</span></button>`}
window.qpView=function(){const A=attempt();
 if(!A)return`<h1>Question panel</h1><div class="g"><div class="sub">Open a test attempt first, then use “Question panel”.</div></div><button class="btn" onclick="go('mt')">Mock tests</button>`;
 QP.aid=MTA;const subs=[...new Set(A.Q.map(x=>x.s))],L=filtered(A);
 let body;
 if(!L.length)body=`<div class="g"><div class="sub">No question matches this filter.</div></div>`;
 else if(QP.mode=="grid"){const by={};L.forEach(x=>(by[x.s]=by[x.s]||[]).push(x));body=Object.keys(by).map(s=>`<div class="qp-sh">${esc(s)} · ${by[s].length}</div><div class="qp-grid">${by[s].map(tile).join("")}</div>`).join("")}
 else body=`<div class="qp-list">${L.map(row).join("")}</div>`;
 const T=base(A);
 return`<h1>Question panel</h1><div class="sub">${esc(A.a.name)} · tap a question to enlarge it, then use Next / Previous.</div>
<div class="qp-sum" role="group" aria-label="Summary"><span class="pill ok">✔ ${cnt(A,"correct")} correct</span><span class="pill no">✘ ${cnt(A,"wrong")} wrong</span><span class="pill">— ${cnt(A,"unattempted")} not attempted</span><span class="pill">⚑ ${cnt(A,"marked")} marked</span><span class="pill a">${T.length} questions</span></div>
<div class="qp-bar">${["all",...subs].map(s=>`<button class="an-b ${QP.s==s?"sel":""}" onclick="QP.s='${s}';R()">${s=="all"?"All subjects":esc(s)}</button>`).join("")}</div>
<div class="qp-bar">${FL.map(([k,n])=>`<button class="an-b ${QP.f==k?"sel":""}" onclick="QP.f='${k}';R()" aria-pressed="${QP.f==k}">${n} (${cnt(A,k)})</button>`).join("")}</div>
<div class="qp-bar"><button class="an-b ${QP.mode=="grid"?"sel":""}" onclick="QP.mode='grid';R()">▦ Grid</button><button class="an-b ${QP.mode=="list"?"sel":""}" onclick="QP.mode='list';R()">☰ List</button><span class="sub" style="margin-left:auto">${L.length} shown</span></div>
${body}<div class="an-foot"><button class="btn s" onclick="go('mta')">← Back to analysis</button></div>`};
/* ---------- enlarged viewer ---------- */
function vEl(){let e=document.getElementById("qvw");if(!e){e=document.createElement("div");e.id="qvw";e.setAttribute("role","dialog");e.setAttribute("aria-modal","true");e.setAttribute("aria-label","Question viewer");document.body.appendChild(e);
 let sx=0,sy=0;e.addEventListener("touchstart",t=>{const c=t.changedTouches[0];sx=c.clientX;sy=c.clientY},{passive:true});
 e.addEventListener("touchend",t=>{if(QP.zoom)return;const c=t.changedTouches[0],dx=c.clientX-sx,dy=c.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<55){dx<0?QPn(1):QPn(-1)}},{passive:true})}return e}
function vRender(){const A=QP.multi?{}:attempt(),e=vEl();if(!A){QPc();return}
 const L=QP.list,i=Math.max(0,Math.min(L.length-1,QP.idx)),x=L[i];if(!x){QPc();return}QP.idx=i;QP.last=x.n;
 if(QP.multi&&x._aid)MTA=x._aid;const s=ST[x.status],fl=QP.multi?esc(x._name||""):(FL.find(f=>f[0]==QP.f)||FL[0])[1],q=x.q,img=q.qi?mtImg(q.qi,"qvimg"):`<div class="qv-txt">${q.q||""}</div>`,figs=(q.fig||[]).map(f=>mtImg(f,"qvimg")).join(""),sfig=(q.sfig||[]).map(f=>mtImg(f,"qvimg")).join("");
 const lo=Math.max(0,Math.min(L.length-9,i-4)),strip=L.slice(lo,lo+9).map((z,k)=>{const zs=ST[z.status];return`<button class="qv-n qp-${z.status}${lo+k==i?" cur":""}" onclick="QPg(${lo+k})" aria-label="Go to question ${z.n}, ${zs[1]}"${lo+k==i?' aria-current="true"':""}>${z.n}</button>`}).join("");
 e.innerHTML=`<div class="qv-top"><button class="qv-x" onclick="QPc()" aria-label="Close viewer">✕</button><div class="qv-title"><b>Q${x.n}</b> · ${esc(x.s)}<span>${i+1} of ${L.length} · ${fl}</span></div><span class="pill ${s[2]}">${s[0]} ${s[1]} ${sgn(x.marks)}</span></div>
<div class="qv-body" id="qvb"><div class="qv-img${QP.zoom?" zoom":""}" id="qvi" onclick="QPz()" title="Tap to zoom">${img}${figs}</div><button class="an-b qv-zb" onclick="QPz()" aria-pressed="${QP.zoom}">${QP.zoom?"🔍 Fit to screen":"🔍 Zoom in"}</button>
<div class="g qv-facts"><div class="sub"><b>${esc(x.ch)}</b> › ${esc(x.tp)}</div><div class="qv-row"><span>Your answer</span><b>${mtAnsText(q,x.ans)}</b></div><div class="qv-row"><span>Correct answer</span><b>${mtAnsText(q,q.a)}</b></div><div class="qv-row"><span>Time spent</span><b>${fm(x.t)}</b></div><div class="qv-row"><span>Visits</span><b>${x.v}${x.changes?" · answer changed "+x.changes+"×":""}${x.marked?" · ⚑ marked":""}</b></div>${typeof S4!="undefined"?S4.line(MTA,x.n):""}</div>
${q.sol||sfig?`<details class="g" open><summary><b>Solution</b></summary><div class="sub" style="margin-top:6px">${q.sol||""}${sfig}</div></details>`:""}</div>
<div class="qv-strip" role="navigation" aria-label="Jump to question">${strip}</div>
<div class="qv-nav"><button class="btn s" id="qvp" onclick="QPn(-1)" ${i==0?'disabled aria-disabled="true"':""}>◀ Previous</button><button class="btn" id="qvx" onclick="QPn(1)" ${i==L.length-1?'disabled aria-disabled="true"':""}>Next ▶</button></div>`;
 try{imgHydrate(e)}catch(z){}const b=document.getElementById("qvb");if(b&&!QP._keep)b.scrollTop=0;QP._keep=false}
window.QPo=function(n){const A=attempt();if(!A)return;QP.list=filtered(A);const i=QP.list.findIndex(z=>z.n==n);if(i<0)return;QP.idx=i;QP.zoom=false;QP.open=true;
 document.body.classList.add("qv-on");const e=vEl();e.classList.add("on");
 if(window.NB&&QP.layer==null)QP.layer=NB.openLayer(()=>QPc(true));vRender()};
/* chapter explorer: browse a list of questions taken from several mocks without leaving the current screen */
window.QPm=function(items,i){const L=[];items.forEach(it=>{const a=S.mt.find(z=>z.id==it.aid);if(!a)return;const N=IC.norm(a);const x=N&&N.Q.find(z=>z.n==it.n);if(x){const c=Object.create(x);c._aid=it.aid;c._name=(a.name||"")+" · "+new Date(a.ts).toLocaleDateString();L.push(c)}});if(!L.length)return;
 QP.multi=true;QP.prevMTA=(QP.prevMTA!==undefined&&QP.open)?QP.prevMTA:MTA;QP.list=L;QP.idx=Math.max(0,Math.min(L.length-1,i||0));QP.zoom=false;QP.open=true;document.body.classList.add("qv-on");vEl().classList.add("on");if(window.NB&&QP.layer==null)QP.layer=NB.openLayer(()=>QPc(true));vRender()};
window.QPn=function(d){if(!QP.open)return;const j=QP.idx+d;if(j<0||j>=QP.list.length)return;QP.idx=j;QP.zoom=false;vRender()};
window.QPg=function(j){if(!QP.open)return;QP.idx=j;QP.zoom=false;vRender()};
window.QPz=function(){QP.zoom=!QP.zoom;QP._keep=true;vRender()};
window.QPc=function(fromNB){if(!QP.open)return;QP.open=false;if(QP.multi){QP.multi=false;if(QP.prevMTA!==undefined){MTA=QP.prevMTA;QP.prevMTA=undefined}}const e=document.getElementById("qvw");if(e){e.classList.remove("on");e.innerHTML=""}document.body.classList.remove("qv-on");QP.zoom=false;
 const L=QP.layer;QP.layer=null;if(!fromNB&&window.NB&&L!=null)NB.closeLayer(L);
 try{if(V=="qpanel")R()}catch(x){}};
document.addEventListener("keydown",e=>{if(!QP.open)return;if(e.key=="ArrowRight"){e.preventDefault();QPn(1)}else if(e.key=="ArrowLeft"){e.preventDefault();QPn(-1)}else if(e.key=="Escape"){e.preventDefault();QPc()}},true);
/* entry points: analysis header + question explorer; registered as a normal view so Back works */
const rv=window.regViews;window.regViews=function(){rv();VIEWS.qpanel=window.qpView};
if(typeof VIEWS=="object"&&VIEWS.home)VIEWS.qpanel=window.qpView;
window.qpOpen=function(aid){if(aid)MTA=aid;QP.f="all";QP.s="all";QP.last=null;go("qpanel")};
const ah=window.anHeader;if(typeof ah=="function"){window.anHeader=function(N){let h=ah(N);const b=`<button class="an-b qp-entry" onclick="qpOpen()" aria-label="Open question panel: all questions with status">▦ Question panel</button>`;const k='<button class="an-b" onclick="anExportOpen()"';const i=h.indexOf(k);return i>=0?h.slice(0,i)+b+h.slice(i):h.replace(/<\/div>$/,b+"</div>")}}
})();
