/* js/s4-dna.js - Stage 4 module 3 (B4): MOCK DNA FINGERPRINT (engine + shareable card).
   Idea (idea list B4): one radar per mock with five traits - speed, accuracy, risk, stamina, recovery - so two mocks can be compared at a glance
   and the fingerprint can be shared.
   HONESTY (master rules 5, 6, 7, 8):
     - Every axis is a CALCULATED 0-100 index from measured exam data (answers, active time, time of the last committed answer). The formula and the
       minimum sample for each axis are printed on screen. Nothing is estimated, nothing is a prediction, nothing is a percentile or an AIR.
     - An axis with too little data is "insufficient data" and is NOT drawn (never a zero, never a guess).
     - A higher number is not always better: Risk means "how much of the paper you committed an answer to", it is a style, not a grade.
     - Mocks are only compared with mocks taken under the same exam condition (full / part / practice / retest are never mixed).
   Read-only: this file never modifies a stored attempt. The shareable card holds counts and percentages only - no question text, images, answers,
   keys, chapter names, settings or API keys. */
const S4D={
 VER:"1.0.0",
 C:{MINANS:10,MINTIME:5,MINBAND:6,MINWRONG:6,SAME:5},   /* SAME = change smaller than this many index points is shown as "about the same" */
 AX:[
  {k:"speed",   name:"Speed",    sym:"⚡",min:5, how:"Time budget per question = the paper's allotted time ÷ its number of questions. Speed = budget ÷ your median active time on answered questions × 100, capped at 100 (100 = at or under the budget). Needs 5 answered questions with a recorded time."},
  {k:"accuracy",name:"Accuracy", sym:"🎯",min:10,how:"Accuracy = correct answers ÷ answered questions × 100. Unattempted questions are not counted here (they show up in Risk). Needs 10 answered questions."},
  {k:"risk",    name:"Risk",     sym:"🎲",min:10,how:"Risk (boldness) = answered questions ÷ all questions in the paper × 100. A higher number means you committed an answer to more of the paper, so more of it could carry a negative mark. It is a style, not a score: neither high nor low is automatically better."},
  {k:"stamina", name:"Stamina",  sym:"🔋",min:6, how:"Questions are sorted by when their final answer was committed on the exam clock (paused time excluded). Stamina = accuracy in the last third of the exam ÷ accuracy in the first third × 100, capped at 100 (100 = no drop). Needs 6 answered questions in each third and at least one correct answer in the first third. Subjects attempted late are mixed in, so this shows a pattern, not a cause."},
  {k:"recovery",name:"Recovery", sym:"🔄",min:6, how:"Answers are sorted by when they were committed. Recovery = of the times a wrong answer was followed by another answer, the percentage where that next answer was right. Needs 6 such wrong answers. It compares to your overall accuracy; it does not prove why."}
 ],
 ax(k){return S4D.AX.find(a=>a.k==k)},
 fmt:v=>v==null||!isFinite(v)?"—":String(Math.round(v)),
 /* ---------- one paper -> {ok, why, axes[5], ...} ---------- */
 fp(N){if(!N)return{ok:false,why:"No paper.",axes:[]};if(N._s4d)return N._s4d;
  const C=S4D.C,out={ok:false,why:"",axes:[],name:N.a&&N.a.name,ts:N.a&&N.a.ts,kind:N.cond&&N.cond.kind,id:N.id};
  try{
   const nq=N.Q.length,ans=N.Q.filter(x=>x.has),cor=ans.filter(x=>x.status=="correct").length,A=Object.fromEntries(S4D.AX.map(a=>[a.k,{k:a.k,name:a.name,sym:a.sym,kind:"calculated",how:a.how,min:a.min,val:null,n:0,raw:"",why:""}]));
   if(ans.length<C.MINANS){out.why="Only "+ans.length+" answered question(s) in this paper. A fingerprint needs at least "+C.MINANS+" answered questions, so nothing is drawn (insufficient data).";out.axes=S4D.AX.map(a=>A[a.k]);return N._s4d=out}
   /* accuracy */
   Object.assign(A.accuracy,{val:cor/ans.length*100,n:ans.length,raw:cor+" of "+ans.length+" answered questions were correct"});
   /* risk */
   Object.assign(A.risk,{val:nq?ans.length/nq*100:null,n:nq,raw:ans.length+" of "+nq+" questions answered"});
   /* speed */
   const timed=ans.filter(x=>x.t>0),alloc=N.a.alloc;
   if(timed.length<C.MINTIME)A.speed.why="Only "+timed.length+" answered question(s) have a recorded time (needs "+C.MINTIME+").";
   else if(!(alloc>0)||!nq)A.speed.why="The paper has no recorded time allowance.";
   else{const bud=alloc/nq,med=IC.median(timed.map(x=>x.t));Object.assign(A.speed,{val:Math.min(100,bud/med*100),n:timed.length,raw:"median "+IC.fmtMs(med)+" per answered question vs a budget of "+IC.fmtMs(bud)})}
   /* stamina: thirds of the exam clock by time of the last committed answer */
   const b0=ans.filter(x=>x.band===0),b2=ans.filter(x=>x.band===2),c0=b0.filter(x=>x.status=="correct").length,c2=b2.filter(x=>x.status=="correct").length;
   if(b0.length<C.MINBAND||b2.length<C.MINBAND)A.stamina.why="Needs "+C.MINBAND+" answered questions in both the first and the last third of the exam; this paper has "+b0.length+" and "+b2.length+".";
   else if(c0==0)A.stamina.why="No correct answer in the first third, so a first-vs-last comparison is not defined.";
   else{const e=c0/b0.length*100,l=c2/b2.length*100;Object.assign(A.stamina,{val:Math.min(100,l/e*100),n:b0.length+b2.length,raw:Math.round(e)+"% correct in the first third vs "+Math.round(l)+"% in the last third",early:e,late:l})}
   /* recovery: next committed answer after each wrong answer */
   const ord=ans.filter(x=>x.tLastAns!=null).sort((p,q)=>p.tLastAns-q.tLastAns);let w=0,nc=0;
   for(let i=0;i<ord.length-1;i++)if(ord[i].status=="wrong"){w++;if(ord[i+1].status=="correct")nc++}
   if(w<C.MINWRONG)A.recovery.why="Needs "+C.MINWRONG+" wrong answers that were followed by another answer; this paper has "+w+".";
   else Object.assign(A.recovery,{val:nc/w*100,n:w,raw:"after "+w+" wrong answers the next answer was right "+nc+" time"+(nc==1?"":"s")+" (overall accuracy "+Math.round(cor/ans.length*100)+"%)"});
   S4D.AX.forEach(a=>{const x=A[a.k];x.lvl=x.val==null?"insufficient":IC.lvl(x.n,a.min);out.axes.push(x)});
   out.valid=out.axes.filter(x=>x.val!=null).length;out.ok=out.valid>=3;
   if(!out.ok)out.why="Only "+out.valid+" of the 5 traits have enough data in this paper, so no radar is drawn (at least 3 are needed).";
  }catch(e){out.ok=false;out.why="The fingerprint could not be computed: "+e.message;IC.logIssue("dna: "+e.message)}
  return N._s4d=out},
 /* papers under the same exam condition as N (interrupted ones left out when the user's settings exclude them), oldest first */
 peers(N){return IC.strictFilter(IC.all()).filter(n=>n.cond.kind==N.cond.kind)},
 /* change between two fingerprints, axis by axis (only axes valid in both) */
 diff(fa,fb){return S4D.AX.map((a,i)=>{const x=fa.axes[i],y=fb.axes[i];if(!x||!y||x.val==null||y.val==null)return{k:a.k,name:a.name,sym:a.sym,d:null};
   const d=x.val-y.val;return{k:a.k,name:a.name,sym:a.sym,a:x.val,b:y.val,d,dir:Math.abs(d)<S4D.C.SAME?"same":d>0?"up":"down"}})},
 /* radar as inline SVG (used on screen AND in the shared card). Series differ by line style AND marker shape, never colour alone. */
 svg(list,opt){opt=opt||{};const W=340,H=318,cx=170,cy=160,R=96,n=S4D.AX.length,pt=(i,r)=>{const g=-Math.PI/2+i*2*Math.PI/n;return[cx+r*Math.cos(g),cy+r*Math.sin(g)]},f=v=>Math.round(v*10)/10;
  let s=`<svg class="s4d-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label||"Mock DNA radar")}" xmlns="http://www.w3.org/2000/svg">`;
  [25,50,75,100].forEach(p=>{s+=`<polygon class="s4d-ring" points="${S4D.AX.map((_,i)=>pt(i,R*p/100).map(f).join(",")).join(" ")}"/>`});
  S4D.AX.forEach((a,i)=>{const[x,y]=pt(i,R),[lx,ly]=pt(i,R+20),anc=lx<cx-6?"end":lx>cx+6?"start":"middle";
   s+=`<line class="s4d-sp" x1="${cx}" y1="${cy}" x2="${f(x)}" y2="${f(y)}"/><text class="s4d-lb" x="${f(lx)}" y="${f(ly+4)}" text-anchor="${anc}">${a.sym} ${a.name}</text>`});
  list.forEach((it,si)=>{const f0=it.fp,pts=f0.axes.map((x,i)=>x.val==null?null:pt(i,R*Math.max(0,Math.min(100,x.val))/100));
   if(f0.axes.filter(x=>x.val!=null).length<3)return;
   const poly=pts.filter(Boolean).map(p=>p.map(f).join(",")).join(" ");
   s+=`<polygon class="s4d-s${si}" points="${poly}"/>`;
   pts.forEach((p,i)=>{if(!p)return;s+=si==0?`<circle class="s4d-m${si}" cx="${f(p[0])}" cy="${f(p[1])}" r="4.2"/>`:`<rect class="s4d-m${si}" x="${f(p[0]-4)}" y="${f(p[1]-4)}" width="8" height="8"/>`})});
  S4D.AX.forEach((a,i)=>{if(list.every(it=>it.fp.axes[i].val!=null))return;const[x,y]=pt(i,R*.5);s+=`<text class="s4d-na" x="${f(x)}" y="${f(y)}" text-anchor="middle">n/a</text>`});
  return s+"</svg>"},
 alt(list){return list.map(it=>it.tag+": "+it.fp.axes.map(x=>x.name+" "+(x.val==null?"not enough data":S4D.fmt(x.val))).join(", ")).join(". ")},
 cardName(N){const d=new Date(N.a.ts),p=v=>String(v).padStart(2,"0");return"nexora-mock-dna-"+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+".html"},
 /* standalone offline card: counts and percentages only */
 card(N,M,opt){opt=opt||{};const fa=S4D.fp(N),fb=M?S4D.fp(M):null,list=[{fp:fa,tag:"This mock"}].concat(fb&&fb.ok?[{fp:fb,tag:"Compared mock"}]:[]),
   dt=x=>new Date(x.a.ts).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}),title=(opt.name&&N.a.name?N.a.name+" · ":"")+"Mock DNA fingerprint · "+dt(N);
  const rows=S4D.AX.map((a,i)=>{const x=fa.axes[i],y=fb&&fb.ok?fb.axes[i]:null;return`<tr><td>${a.sym} <b>${a.name}</b></td><td>${x.val==null?"insufficient data":S4D.fmt(x.val)+" / 100"}</td>${y?`<td>${y.val==null?"insufficient data":S4D.fmt(y.val)+" / 100"}</td>`:""}<td class="m">${esc(x.val==null?x.why:x.raw)}</td></tr>`}).join("");
  return`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>:root{--bg:#0b1020;--tx:#e8ecf7;--mu:#9aa6c4;--bd:#2a3556;--a:#7dd3fc;--b:#fbbf24}
@media(prefers-color-scheme:light){:root{--bg:#fff;--tx:#10162a;--mu:#55607f;--bd:#c9d0e4;--a:#0369a1;--b:#b45309}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.45 system-ui,sans-serif;padding:16px;max-width:620px;margin-inline:auto}
h1{font-size:18px;margin:0 0 4px}.m,.sub{color:var(--mu);font-size:13px}.s4d-svg{width:100%;height:auto;display:block;max-width:420px;margin:8px auto}
.s4d-ring{fill:none;stroke:var(--bd)}.s4d-sp{stroke:var(--bd)}.s4d-lb{fill:var(--tx);font-size:12px;font-weight:600}.s4d-na{fill:var(--mu);font-size:11px}
.s4d-s0{fill:var(--a);fill-opacity:.22;stroke:var(--a);stroke-width:2.4}.s4d-m0{fill:var(--a)}.s4d-s1{fill:none;stroke:var(--b);stroke-width:2.4;stroke-dasharray:6 4}.s4d-m1{fill:var(--b)}
.key{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;justify-content:center}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid var(--bd);vertical-align:top}th{font-size:12px;color:var(--mu)}
.f{margin-top:14px;border:1px solid var(--bd);border-radius:10px;padding:10px;font-size:12.5px;color:var(--mu)}</style></head><body>
<h1>${esc(title)}</h1><div class="sub">${esc(IC.CONDN[N.cond.kind]||N.cond.kind)} · five traits as 0-100 indexes calculated from recorded exam behaviour</div>
${fa.ok?S4D.svg(list,{label:"Mock DNA radar. "+S4D.alt(list)}):`<p>${esc(fa.why)}</p>`}
${list.length>1?`<div class="key"><span>● solid line = this mock</span><span>■ dashed line = compared mock</span></div>`:""}
<table><tr><th>Trait</th><th>This mock</th>${fb&&fb.ok?"<th>Compared</th>":""}<th>Evidence</th></tr>${rows}</table>
<div class="f"><b>How to read this.</b> Every number is calculated from measured answers and active time. A trait without enough data is shown as insufficient data and is not drawn. Higher is not always better: Risk only says how much of the paper was answered. This is not a percentile, a rank or a prediction. The card contains no question text, answers or settings. Made with Nexora JEE.</div></body></html>`}
};
