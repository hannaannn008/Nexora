/* js/p3-engines.js — Part 3 (spec §9, §10): Strategy Laboratory engines, strategy memory/effectiveness, Next Exam Mission.
   Pure calculations over the user's own recorded attempts. Every simulator states its assumptions, gives a range, and says
   "insufficient evidence" instead of inventing a number. Nothing recommends blind guessing. Persists only in IC.store()
   (strat[], stratMem{}, mission, missionHist[]); old missions are archived, never deleted. */
IC.strat=(function(){
const MINCH=()=>IC.MIN.chapter||3,r1=v=>Math.round(v*10)/10;
const wil=(k,n)=>{if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[Math.max(0,(c-a)/d),Math.min(1,(c+a)/d)]};
const dur=N=>{let d=+N.d.duration;if(!d)return 180;if(d>1000)d/=60000;return d};
const negAbs=(N,x)=>Math.abs(N.d.marks[x.ty=="num"?"num":"mcq"][1]);
const chMap=()=>Object.fromEntries(IC.perf.chapters().map(r=>[r.k,r]));
function subj(N){const m={};N.Q.forEach(x=>{const g=m[x.s]=m[x.s]||{s:x.s,n:0,att:0,cor:0,t:0,ts:[],max:0,neg:0,score:0};g.n++;g.t+=x.t;g.max+=x.max;g.score+=x.marks;if(x.has){g.att++;g.neg+=negAbs(N,x);if(x.status=="correct")g.cor++;if(x.t>0)g.ts.push(x.t)}});
 Object.values(m).forEach(g=>{g.acc=g.att?g.cor/g.att:null;g.medT=IC.median(g.ts);g.avgMax=g.n?g.max/g.n:4;g.avgNeg=g.att?g.neg/g.att:1;g.mpm=g.t>0?g.score/(g.t/6e4):null});return m}
/* success probability for a question: chapter evidence first, subject-level as a clearly-labelled fallback */
function pFor(x,cm,ss){const r=cm[x.cv];if(r&&r.att>=MINCH()&&r.acc!=null){const k=Math.round(r.acc*r.att/100),w=wil(k,r.att);return{lo:w[0],mid:k/r.att,hi:w[1],src:"chapter",n:r.att}}
 const s=ss[x.s];if(s&&s.att>=10){const w=wil(s.cor,s.att);return{lo:w[0],mid:s.cor/s.att,hi:w[1],src:"subject",n:s.att}}return null}
const tFor=(x,cm,ss)=>{const r=cm[x.cv];if(r&&r.medT>0)return r.medT;const s=ss[x.s];return s&&s.medT||null};
const E=(p,mx,ng)=>p*mx-(1-p)*ng;
/* ---------- D. question-selection optimizer ---------- */
function selection(N){
 const cm=chMap(),ss=subj(N),budget=dur(N)*6e4,items=[],unk=[];
 N.Q.forEach(x=>{const P=pFor(x,cm,ss),t=tFor(x,cm,ss);if(!P||!t){unk.push(x);return}const ng=negAbs(N,x);items.push({x,n:x.n,s:x.s,ch:x.q.ch,P,t,ng,ev:E(P.mid,x.max,ng),evLo:E(P.lo,x.max,ng),evHi:E(P.hi,x.max,ng),rate:E(P.mid,x.max,ng)/(t/6e4)})});
 const pos=items.filter(i=>i.ev>0).sort((a,b)=>b.rate-a.rate);let used=0;const pick=[];
 pos.forEach(i=>{if(used+i.t<=budget){used+=i.t;pick.push(i)}});
 const skip=items.filter(i=>i.ev<=0),act=items.filter(i=>i.x.has);
 const sum=(a,k)=>a.reduce((s,i)=>s+i[k],0);
 return{pick,skip,unk,budgetMin:dur(N),usedMin:r1(used/6e4),
  opt:{mid:r1(sum(pick,"ev")),lo:r1(sum(pick,"evLo")),hi:r1(sum(pick,"evHi"))},
  act:{mid:r1(sum(act,"ev")),lo:r1(sum(act,"evLo")),hi:r1(sum(act,"evHi")),n:act.length,realized:N.T.score},
  subjFallback:items.filter(i=>i.P.src=="subject").length,
  how:"Per question: expected marks = p×marks − (1−p)×penalty, where p is YOUR accuracy in that chapter (≥"+MINCH()+" attempted questions) or, if the chapter has too little data, in that subject (labelled). Time cost = your median time in that chapter/subject. Questions are ranked by expected marks per minute and picked while the paper's time allows. The 'actual' line applies the same model to the questions you really attempted, so the two are comparable. Limit: chapter accuracy is only a proxy for how solvable a specific question is for you; the model cannot see that. Questions without evidence are excluded, not guessed.",kind:"estimated"}}
/* ---------- E. subject time allocation ---------- */
function allocation(N){
 const ss=subj(N),S=Object.values(ss).filter(g=>g.att>=3&&g.medT>0),D=dur(N);
 if(S.length<2)return{ok:false,why:"Needs at least two subjects with 3+ attempted questions."};
 const cap=g=>g.n;
 const mk=(g,min,p)=>{const q=Math.min(min*6e4/g.medT,cap(g));return q*E(p,g.avgMax,g.avgNeg)};
 const w={};S.forEach(g=>{w[g.s]=wil(g.cor,g.att)});
 const scen=(name,alloc)=>{const tot=kk=>S.reduce((a,g)=>a+mk(g,alloc[g.s],kk=="lo"?w[g.s][0]:kk=="hi"?w[g.s][1]:g.acc),0);return{name,alloc,lo:r1(tot("lo")),mid:r1(tot("mid")),hi:r1(tot("hi"))}};
 const actual={},eq={},eff={};S.forEach(g=>{actual[g.s]=g.t/6e4;eq[g.s]=D/S.length;eff[g.s]=0});
 const sa=Object.values(actual).reduce((a,b)=>a+b,0);S.forEach(g=>actual[g.s]=actual[g.s]/sa*D);   /* same total time for a fair comparison */
 for(let m=0;m<D;m+=5){let best=null,bg=-1;S.forEach(g=>{const gain=mk(g,eff[g.s]+5,g.acc)-mk(g,eff[g.s],g.acc);if(gain>bg){bg=gain;best=g}});if(best&&bg>0)eff[best.s]+=5;else break}
 const left=D-Object.values(eff).reduce((a,b)=>a+b,0);if(left>0){const top=S.slice().sort((a,b)=>b.acc-a.acc)[0];eff[top.s]+=left}
 return{ok:true,D,subjects:S.map(g=>({s:g.s,acc:g.acc,medT:g.medT,att:g.att,n:g.n,mpm:g.mpm})),scen:[scen("Your actual split (rescaled to paper length)",actual),scen("Equal split",eq),scen("Efficiency-first (greedy, 5-min steps)",eff)],
  how:"Model: in each subject you work at your recorded median time per attempted question and your recorded accuracy; marks = questions attempted × expected marks per attempt, capped at the number of questions. Constant speed and accuracy are assumed (real accuracy usually falls under time pressure), so treat gains as an upper-bound direction, not a forecast. Range uses the 95% band of each subject's accuracy.",kind:"estimated"}}
/* ---------- F. negative-marking risk ---------- */
function negrisk(N){
 const cm=chMap(),ss=subj(N),sc=N.d.marks,ng=Math.abs(sc.mcq[1]),mx=sc.mcq[0],be=ng/(mx+ng);
 const rows=[];for(let p=10;p<=90;p+=10)rows.push({p,ev:r1(E(p/100,mx,ng))});
 const att=N.Q.filter(x=>x.has),low=[];
 att.forEach(x=>{const P=pFor(x,cm,ss);if(P&&P.hi<be)low.push({x,P})});
 const gain=low.reduce((a,l)=>a-l.x.marks,0),q=att.filter(x=>x.guess||x.quick);
 return{scheme:{mx,ng,be},table:rows,belowBreakEven:low,skipGain:r1(gain),quick:{n:q.length,cor:q.filter(x=>x.status=="correct").length},
  how:"Break-even probability = penalty ÷ (marks + penalty) = "+ng+"/("+mx+"+"+ng+") = "+Math.round(be*100)+"%. Attempting a question has positive expected value only if your real chance of being right is above that. 'Below break-even' lists attempted questions whose chapter/subject accuracy upper band was below it. 'Skip gain' is the marks this paper would have changed had you skipped them (realised outcome, so a lucky correct guess lowers it). This is not advice to guess: it shows where attempting was likely unprofitable.",kind:"calculated"}}
/* ---------- C. three-pass planner ---------- */
function passes(N){
 const cm=chMap(),ss=subj(N),budget=dur(N)*6e4,T=[[],[],[],[]];
 N.Q.forEach(x=>{const P=pFor(x,cm,ss),t=tFor(x,cm,ss);if(!P||!t){T[3].push(x);return}const ng=negAbs(N,x),ev=E(P.mid,x.max,ng),it={x,n:x.n,ch:x.q.ch,s:x.s,P,t,ev};if(P.mid>=0.7)T[0].push(it);else if(P.mid>=0.4)T[1].push(it);else T[2].push(it)});
 let used=0,cum=0;const out=["Pass 1 · reliable (accuracy ≥ 70%)","Pass 2 · medium (40–70%)","Pass 3 · risky (< 40%)"].map((name,i)=>{const L=T[i].sort((a,b)=>b.ev/b.t-a.ev/a.t),done=[];L.forEach(it=>{if(it.ev>0&&used+it.t<=budget){used+=it.t;cum+=it.ev;done.push(it)}});return{name,total:L.length,attempt:done.length,ev:r1(done.reduce((a,b)=>a+b.ev,0)),cum:r1(cum),min:r1(used/6e4)}});
 return{passes:out,unknown:T[3].length,budgetMin:dur(N),how:"Questions are tiered only by YOUR accuracy in their chapter (or subject, labelled), not by guessed difficulty. Each pass attempts its questions in order of expected marks per minute while time remains; risky questions are attempted only if expected marks are positive. Expected marks use your own accuracy and median times, so the plan shows direction, not a promise.",kind:"estimated"}}
/* ---------- B. subject order (descriptive only unless there is real evidence) ---------- */
function order(){
 const A=IC.all(),rows=A.map(n=>{const first={};n.Q.forEach(x=>{if(x.fv!=null&&(first[x.s]==null||x.fv<first[x.s]))first[x.s]=x.fv});const seq=Object.entries(first).sort((a,b)=>a[1]-b[1]).map(e=>e[0]);const ss=subj(n);return{id:n.id,name:n.d.name,seq,mpm:Object.fromEntries(Object.values(ss).map(g=>[g.s,g.mpm])),score:n.T.score,max:n.T.max}});
 const distinct=new Set(rows.map(r=>r.seq.join(">"))).size;
 return{rows,distinct,ok:rows.length>=3&&distinct>=2,why:"A subject-order comparison needs at least 3 attempts using at least 2 different orders; otherwise order and subject strength cannot be separated. You have "+rows.length+" attempt(s) with "+distinct+" distinct order(s).",how:"Order = subject of each question's first visit, by time."}}
/* ---------- G. review time ---------- */
function review(){
 const A=IC.all(),wr=A.reduce((a,n)=>a+(n.T.wr||0),0),rw=A.reduce((a,n)=>a+(n.T.rw||0),0),n=wr+rw;
 const f30=A.map(x=>{const q=x.Q.filter(y=>y.has&&y.band=="f30");return q.length})
 return{wr,rw,n,ok:n>=6,why:n<6?"Only "+n+" answer change(s) recorded across "+A.length+" attempt(s); at least 6 are needed before judging whether reviewing helps you.":"",net:n>=6?(wr-rw):null,
  how:"Compares answers changed wrong→right with right→wrong across all your attempts. Review time is judged helpful only if wrong→right changes clearly outnumber right→wrong ones. Final-30-minute accuracy is shown separately in 03·J."}}
/* ---------- H/I. strategy memory + effectiveness ---------- */
const KINDS={skip_neg:["Skip rule for below-break-even chapters","Skip questions from chapters where your accuracy is below the break-even probability."],time_cap:["Per-question time cap","Move on after a fixed time per question (about 2.5× your median)."],three_pass:["Three-pass plan","Reliable → medium → risky, by your own chapter accuracy."],alloc:["Efficiency-first time split","Spend time on subjects where your marks per minute are highest."],review:["Reserve review time","Keep the last minutes for checking answers."]};
function metrics(n){const med=IC.median(n.Q.filter(x=>x.has&&x.t>0).map(x=>x.t))||1;return{score:n.T.score,max:n.T.max,pen:-n.T.neg,sinks:n.Q.filter(x=>x.t>2.5*med).length,mpm:n.T.mpm,acc:n.T.acc}}
function adopt(kind,N){const st=IC.store();if(st.strat.some(s=>s.kind==kind&&s.status=="active"))return false;
 st.strat.push({id:"S"+Date.now(),ts:Date.now(),kind,title:KINDS[kind][0],src:N.id,base:metrics(N),status:"active"});save();return true}
function evaluate(){
 const st=IC.store(),A=IC.all();
 return st.strat.map(s=>{const later=A.filter(n=>n.a&&n.a.ts>s.ts);const m=later.map(metrics);
  const avg=k=>m.reduce((a,x)=>a+(x[k]||0),0)/(m.length||1),b=s.base;let verdict="Not yet tested — no later attempt.",tone="";
  if(m.length){const prim=s.kind=="skip_neg"?{k:"pen",lower:true,name:"negative-penalty marks"}:s.kind=="time_cap"?{k:"sinks",lower:true,name:"time-sink questions"}:{k:"score",lower:false,name:"score"};
   const base=b[prim.k],now=avg(prim.k),ch=base?(now-base)/Math.abs(base):0,good=prim.lower?ch<=-0.3:ch>=0.05,bad=prim.lower?ch>=0.1:ch<=-0.05;
   const detail=" ("+prim.name+": "+r1(base)+" → "+r1(now)+" over "+m.length+" later attempt(s))";
   if(m.length<2)verdict="Early signal only"+detail+" — needs 2+ later attempts.";else verdict=(good?"Looks effective":bad?"Looks ineffective":"Inconclusive")+detail;
   if(m.length>=2)tone=good?"good":bad?"bad":""}
  s.verdict=verdict;s.tone=tone;if(tone=="bad")st.stratMem[s.kind]={verdict:"ineffective",ts:Date.now()};else if(tone=="good")st.stratMem[s.kind]={verdict:"effective",ts:Date.now()};
  return{...s,later:m.length}})}
function retire(id){const s=IC.store().strat.find(x=>x.id==id);if(s){s.status="retired";save()}}
return{KINDS,selection,allocation,negrisk,passes,order,review,adopt,evaluate,retire,subj,dur,metrics}
})();

/* =========================================================================================== NEXT EXAM MISSION */
IC.mission=(function(){
const D1=864e5,dstr=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const today=()=>dstr(Date.now()),add=(s,n)=>dstr(new Date(s+"T12:00:00").getTime()+n*D1);
const cur=()=>IC.store().mission;
const settings=()=>({days:+IC.pref("missionDays")>=3?+IC.pref("missionDays"):7,budget:+IC.pref("missionMin")>=30?+IC.pref("missionMin"):90});
function build(N){
 const P=IC.opp.priority().rows.filter(x=>x.score!=null&&(x.cat=="P1"||x.cat=="P2")).slice(0,4),T=[];let i=0;const id=()=>"T"+(++i);
 P.forEach(x=>{T.push({id:id(),type:"practice",title:"Targeted practice: "+x.ch,ch:x.ch,k:x.k,est:30,pri:3,why:x.catName+" · accuracy "+Math.round(x.acc)+"% · expected gain "+x.gainLo+"–"+x.gainHi+" marks per paper"});
  if(x.r.recallItems>0)T.push({id:id(),type:"recall",title:"Recall the formulas: "+x.ch,ch:x.ch,k:x.k,est:15,pri:2,why:x.r.recallItems+" formulas linked to this chapter; recall "+Math.round(x.r.recall||0)+"%"})});
 const R3=IC.opp.priority().rows.filter(x=>x.cat=="P3").slice(0,2);R3.forEach(x=>T.push({id:id(),type:"retention",title:"Retention check: "+x.ch,ch:x.ch,k:x.k,est:15,pri:2,why:"Retention protection — "+(x.r.retention!=null?"retention "+Math.round(x.r.retention)+"%":"strong earlier, may fade")}));
 let open=0;try{open=IC.err.summary().open.length}catch(e){}
 if(open)T.push({id:id(),type:"retest",title:"Retest "+Math.min(open,15)+" open mistakes",est:20,pri:3,why:open+" missed question(s) are not yet corrected"});
 IC.store().strat.filter(s=>s.status=="active").forEach(s=>T.push({id:id(),type:"strategy",title:"Rehearse: "+s.title,est:15,pri:1,why:"Adopted strategy, being tested in your next mock"}));
 let ck=0;try{ck=(P6.checklist().items||[]).length}catch(e){}
 T.push({id:id(),type:"check",title:"Read the pre-submission checklist"+(ck?" ("+ck+" items)":""),est:5,pri:1,why:"Built from your own recurring mistake categories"});
 return T}
function schedule(tasks,start,days,budget){
 const cap={};for(let d=0;d<days;d++)cap[add(start,d)]=budget;const keys=Object.keys(cap);
 tasks.sort((a,b)=>b.pri-a.pri);tasks.forEach(t=>{t.status=t.status||"pending";t.resched=t.resched||0;const k=keys.find(k=>cap[k]>=t.est);if(k){t.due=k;cap[k]-=t.est;t.deferred=false}else{t.due=keys[keys.length-1];t.deferred=true}});
 tasks.sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:b.pri-a.pri);return tasks}
function generate(N){
 const st=IC.store(),old=st.mission;if(old){old.archived=Date.now();st.missionHist.push(old)}
 const s=settings(),pr=IC.opp.priority().rows.filter(x=>x.score!=null&&(x.cat=="P1"||x.cat=="P2")).slice(0,4);
 const tasks=schedule(build(N),today(),s.days,s.budget);
 st.mission={id:"M"+Date.now(),ts:Date.now(),src:N?N.id:null,target:add(today(),s.days),budget:s.budget,days:s.days,status:"active",tasks,base:Object.fromEntries(pr.map(x=>[x.k,{ch:x.ch,acc:x.acc,att:x.att}]))};
 save();return st.mission}
function setTask(id,status){const m=cur();if(!m)return;const t=m.tasks.find(x=>x.id==id);if(t){t.status=status;t.doneTs=status=="done"?Date.now():null;save()}}
/* adaptive: unfinished tasks whose day has passed move to the next day with free time; repeated slips are flagged */
function replan(){
 const m=cur();if(!m)return 0;const t0=today(),cap={};for(let d=0;d<m.days+2;d++)cap[add(m.ts?dstr(m.ts):t0,d)]=m.budget;
 const live=m.tasks.filter(t=>t.status=="pending"||t.status=="skipped_no");let moved=0;
 m.tasks.filter(t=>t.status!="pending"&&cap[t.due]!=null).forEach(t=>{cap[t.due]-=t.est});
 live.sort((a,b)=>b.pri-a.pri).forEach(t=>{if(t.due>=t0){if(cap[t.due]!=null)cap[t.due]-=t.est;return}
  const k=Object.keys(cap).filter(k=>k>=t0).find(k=>cap[k]>=t.est)||t0;t.due=k;t.resched=(t.resched||0)+1;if(cap[k]!=null)cap[k]-=t.est;moved++});
 save();return moved}
function status(){const m=cur();if(!m)return null;const t0=today(),tk=m.tasks,done=tk.filter(t=>t.status=="done").length,over=tk.filter(t=>t.status=="pending"&&t.due<t0).length;
 return{m,done,total:tk.length,over,pct:tk.length?Math.round(done/tk.length*100):0,left:Math.round((new Date(m.target+"T12:00:00")-Date.now())/D1),slip:tk.filter(t=>t.resched>=2).length}}
/* effectiveness: the chapters this mission targeted, measured in attempts taken AFTER it was created */
function evalMission(m){
 if(!m)return null;const A=IC.all().filter(n=>n.a&&n.a.ts>m.ts),rows=[];
 Object.entries(m.base||{}).forEach(([k,b])=>{let att=0,cor=0;A.forEach(n=>n.Q.filter(x=>x.cv==k&&x.has).forEach(x=>{att++;if(x.status=="correct")cor++}));
  if(att<IC.MIN.chapter)rows.push({ch:b.ch,before:b.acc,after:null,att,v:"Not enough later questions ("+att+")"});else{const a=cor/att*100,d=a-b.acc;rows.push({ch:b.ch,before:b.acc,after:a,att,d,v:d>=10?"Improved":d<=-10?"Declined":"No clear change"})}});
 const done=m.tasks.filter(t=>t.status=="done").length,pct=m.tasks.length?done/m.tasks.length:0,ev=rows.filter(r=>r.after!=null);
 let verdict="Not testable yet — take a mock that covers these chapters.";
 if(A.length&&ev.length){const up=ev.filter(r=>r.v=="Improved").length;verdict=pct<0.5?"Inconclusive — fewer than half of the tasks were done.":up>=Math.ceil(ev.length/2)?"Looks effective":"Not effective yet"}
 return{rows,later:A.length,pct:Math.round(pct*100),verdict}}
return{cur,settings,generate,setTask,replan,status,evalMission,today,add}
})();

/* =========================================================================================== RETENTION DECAY + REVISION WINDOWS (06·G) */
IC.decay=(function(){
const DAY=864e5,B=[[0,2,"0–2 days"],[3,7,"3–7 days"],[8,14,"8–14 days"],[15,30,"15–30 days"],[31,9999,"31+ days"]];
const wil=(k,n)=>{if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[Math.max(0,(c-a)/d),Math.min(1,(c+a)/d)]};
/* every attempt that has an earlier attempt of the same item: gap = time since it was last seen, outcome = correct or not */
function pairs(){
 const by={};(S.att||[]).slice().sort((a,b)=>a.ts-b.ts).forEach(a=>{(by[a.id]=by[a.id]||[]).push(a)});
 const out=[];Object.values(by).forEach(L=>{for(let i=1;i<L.length;i++){if(L[i].sid&&L[i].sid==L[i-1].sid)continue;const g=(L[i].ts-L[i-1].ts)/DAY;if(g<0.04)continue;out.push({id:L[i].id,s:L[i].s,ch:L[i].ch,gap:g,ok:L[i].ok?1:0,ret:L[i].slot=="retention"})}});return out}
function curve(P){return B.map(([lo,hi,name])=>{const x=P.filter(p=>p.gap>=lo&&p.gap<hi+1);const k=x.reduce((a,p)=>a+p.ok,0),w=wil(k,x.length);return{name,lo,hi,n:x.length,acc:x.length?k/x.length*100:null,ciLo:w[0]*100,ciHi:w[1]*100}})}
function windowOf(c,minN){minN=minN||IC.MIN.acc||5;let best=null;c.forEach(b=>{if(b.n>=minN&&b.acc!=null&&b.acc>=80)best=b});const firstBad=c.find(b=>b.n>=minN&&b.acc!=null&&b.acc<70);return{safe:best,fade:firstBad||null}}
function build(){
 const P=pairs(),all=curve(P),ret=curve(P.filter(p=>p.ret)),bySub={};
 ["Physics","Chemistry","Mathematics"].forEach(s=>{const c=curve(P.filter(p=>p.s==s));bySub[s]={curve:c,n:c.reduce((a,b)=>a+b.n,0),win:windowOf(c)}});
 return{n:P.length,all,ret,retN:P.filter(p=>p.ret).length,win:windowOf(all),bySub,
  how:"For every time you answered an item that you had answered before (in a different session), gap = days since you last saw it; accuracy is grouped by gap. 'Personalised window' = the longest gap group (with enough answers) where you still recall ≥ 80%; 'starts fading' = the first group below 70%. Recall that was easy to repeat is counted the same as hard recall, and items are reviewed on the app's schedule, so gaps are not randomly chosen: read this as a pattern in your own data, not a clean memory experiment. Retention checks are shown separately."}}
return{build,pairs}
})();
