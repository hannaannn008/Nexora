/* js/an-layout.js - Stage 4 / L1: After-Exam Analysis LAYOUT v2 ("breathable, hierarchical, structured").
   PRESENTATION ONLY. No number, label, section, subsection, engine or stored value is changed or removed.
   What changes:
     1. Header   : one quiet status line + three equal action buttons (Search this paper, Question panel, Export).
     2. Sections : a wrapping grid of 7 tiles (no sideways scrolling, nothing cut off) instead of a scrolling pill row.
     3. Sections > subsections: a sticky bar "02 · Performance  >  B · Chapters  [prev] [picker] [next]". The picker lists every
        subsection of the open section in a clean one/two-column list; prev/next walk through the whole report in reading order.
     4. Summary  : the same cards, regrouped under three headings (Where the marks went / Strengths & weaknesses / What to do next),
        with the evidence-label legend folded into one line.
   The Universal Command Search is NOT touched: the "Search this paper" button calls exactly the same S3.open({ctx:MTA}) as before,
   keeps its class (s3-ah) and the floating search button / panel / engine are unchanged.
   State model is unchanged (AN.sec, AN.sub[sec]) so Back / edge-swipe (nav-back.js), search jumps (S3.toAttempt) and tests keep working. */
(function(){
const ICON={sum:"◎",perf:"▥",time:"◷",mist:"⚠",strat:"♞",hist:"↺",miss:"➤"};
const FLAT=()=>AN_SECS.flatMap(s=>s.subs.map(x=>({sec:s,k:x[0],n:x[1]})));
const curIdx=()=>{const k=anSubOf(AN.sec);return FLAT().findIndex(f=>f.sec.id==AN.sec&&f.k==k)};
function toTop(){try{const s=document.getElementById("anTop");if(s){const y=s.getBoundingClientRect().top+(window.scrollY||0);if((window.scrollY||0)>y)window.scrollTo(0,y)}}catch(e){}}
window.anMenuT=function(b){const m=document.getElementById("anMenu");if(!m)return;const open=m.hidden;m.hidden=!open;b.setAttribute("aria-expanded",String(open));if(open){try{const c=m.querySelector(".sel");c&&c.scrollIntoView({block:"nearest"})}catch(e){}}};
window.anPickSub=function(sec,k){AN.sub[sec]=k;AN.rpMore=0;R();toTop()};
window.anStep=function(d){const L=FLAT(),i=curIdx(),j=i+d;if(i<0||j<0||j>=L.length)return;const t=L[j];AN.sec=t.sec.id;AN.sub[t.sec.id]=t.k;AN.rpMore=0;R();toTop()};
document.addEventListener("keydown",e=>{if(e.key!="Escape")return;const m=document.getElementById("anMenu");if(m&&!m.hidden){m.hidden=true;const b=document.querySelector(".an-pick");if(b){b.setAttribute("aria-expanded","false");try{b.focus()}catch(x){}}}});

/* ---------- 1. header ---------- */
anHeader=function(N){const c=N.cond,a=N.a;
 const status=`<div class="an-status${c.interrupted?" warn":""}" role="status"><span class="an-st1"><b>${c.interrupted?"⏸ ":""}${esc(c.label)}</b></span>${c.interrupted?`<span class="an-st2">${c.pauseCount} pause(s) · ${IC.fmtMs(c.pauseMs)} paused</span>`:""}</div>`;
 const meta=`<div class="an-meta"><span>${esc(anD(a.ts))}</span><span>${a.mode=="exam"?"Exam mode":"Practice"}</span><span>${IC.min1(a.used)} of ${Math.round(a.alloc/6e4)} min</span></div>`;
 const acts=`<div class="an-acts" role="group" aria-label="Report actions"><button class="an-b s3-ah" onclick="S3.open({ctx:MTA})" aria-label="Search this paper">🔎 <span>Search this paper</span></button><button class="an-b qp-entry" onclick="qpOpen()" aria-label="Open question panel: all questions with status">▦ <span>Question panel</span></button><button class="an-b" onclick="anExportOpen()" aria-label="Export this report">⬇ <span>Export report</span></button></div>`;
 const exp=AN.exp?`<div class="g an-card an-exp"><div class="t1">Export this report</div><div class="sub">Includes this paper's results, diagnostics and evidence labels. It never includes API keys or app settings.</div><div class="an-actions"><button class="btn" style="margin:0;width:auto" onclick="anExport('html')">Readable report (HTML)</button><button class="btn s" style="margin:0;width:auto" onclick="anExport('json')">Structured data (JSON)</button><button class="an-b" onclick="anExportOpen()">Cancel</button></div></div>`:"";
 return`<div class="an-head2">${status}${meta}${acts}</div>${exp}${AN.msg?`<div class="g an-msg" role="status">${esc(AN.msg)}</div>`:""}`};

/* ---------- 2 + 3. section grid and sticky context bar ---------- */
anNav=function(){const cur=AN_SECS.find(x=>x.id==AN.sec),sub=anSubOf(AN.sec),L=FLAT(),i=curIdx(),sn=cur.subs.find(x=>x[0]==sub),inSec=cur.subs.findIndex(x=>x[0]==sub)+1;
 const prev=L[i-1],next=L[i+1],lbl=f=>f?f.sec.no+" "+f.n:"";
 return`<div class="an-nav an-v2" role="navigation" aria-label="Analysis sections"><div class="an-grid" role="tablist" aria-label="Report sections">${AN_SECS.map(s=>`<button role="tab" class="an-b an-s an-tile ${s.id==AN.sec?"sel":""}" aria-selected="${s.id==AN.sec}" aria-current="${s.id==AN.sec?"page":"false"}" onclick="anSec('${s.id}')"><b class="an-no">${s.no}</b><span class="an-ic" aria-hidden="true">${ICON[s.id]||"•"}</span><span class="an-lb">${esc(s.short)}</span></button>`).join("")}</div></div>
 <div id="anTop" aria-hidden="true"></div>
 <div class="an-ctx"><div class="an-crumb"><span class="an-cs">${cur.no} · ${esc(cur.t)}</span><span class="an-cn">${inSec} of ${cur.subs.length}</span></div>
  <div class="an-step"><button class="an-b an-sb" onclick="anStep(-1)" ${prev?"":'disabled aria-disabled="true"'} aria-label="${prev?"Previous: "+esc(lbl(prev)):"No previous subsection"}">‹</button><button class="an-b an-pick" aria-expanded="false" aria-controls="anMenu" onclick="anMenuT(this)"><span class="an-pn">${esc(sn?sn[1]:"")}</span><span class="an-pc" aria-hidden="true">▾</span><span class="sr">Choose a subsection</span></button><button class="an-b an-sb" onclick="anStep(1)" ${next?"":'disabled aria-disabled="true"'} aria-label="${next?"Next: "+esc(lbl(next)):"No next subsection"}">›</button></div>
  <div id="anMenu" class="an-menu" role="tablist" aria-label="${esc(cur.t)} subsections" hidden>${cur.subs.map(([k,n])=>`<button role="tab" class="an-b an-t ${k==sub?"sel":""}" aria-selected="${k==sub}" onclick="anPickSub('${cur.id}','${k}')">${esc(n)}</button>`).join("")}</div></div>`};

/* ---------- 4. Summary regrouped (same cards, same order inside each group) ---------- */
const sum0=anSum;
anSum=function(N,k){const h=sum0(N,k);if(k!="main")return h;
 try{const M={leg:'<div class="g an-legend">',leak:'<div class="g an-card s3compact">',hero:'<div class="g an-hero">',kg:'<div class="an-kgrid">',subj:'<div class="t1">Subjects</div>',find:'<div class="t1">Three most important findings',two:'<div class="an-two">',opp:'<div class="t1">Opportunity-loss estimate',act:'<div class="t1">Top three recommended actions',mis:'<div class="t1">Next Exam Mission',btn:'<div class="an-actions">'};
  const card='<div class="g an-card">',pos={};
  for(const key of Object.keys(M)){let i=h.indexOf(M[key]);if(i>=0&&["subj","find","opp","act","mis"].includes(key)){const j=h.lastIndexOf(card,i);if(j>=0&&i-j<card.length+4)i=j}pos[key]=i}
  const need=["leg","hero","kg","subj","find","two","opp","act","mis","btn"];if(need.some(x=>pos[x]<0))return h;
  const order=Object.keys(pos).filter(x=>pos[x]>=0).sort((a,b)=>pos[a]-pos[b]);
  const sequence=["leg","leak","hero","kg","subj","find","two","opp","act","mis","btn"].filter(x=>pos[x]>=0);
  if(order.join()!=sequence.join())return h;                       /* unexpected order: keep the original layout untouched */
  const seg={};order.forEach((x,n)=>{seg[x]=h.slice(pos[x],n+1<order.length?pos[order[n+1]]:h.length)});
  if(h.slice(0,pos[order[0]]).trim())return h;
  const G=(t,c)=>`<div class="an-grp"><h4>${t}</h4><div class="sub">${c}</div></div>`;
  return seg.hero+seg.kg+`<details class="an-leg2"><summary>How to read the evidence labels</summary>${seg.leg}</details>`
   +G("Where the marks went","Subjects, the biggest losses and what could realistically be recovered.")+(seg.leak||"")+seg.subj+seg.opp+seg.find
   +G("Strengths & weaknesses","Only shown when there are enough attempted questions to say so.")+seg.two
   +G("What to do next","The three actions with the most marks at stake, then your mission.")+seg.act+seg.mis+seg.btn;
 }catch(e){IC.logIssue("summary regroup: "+e.message);return h}};
})();
