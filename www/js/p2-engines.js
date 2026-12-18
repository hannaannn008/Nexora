/* js/p2-engines.js — Part 2 engines (spec §7, §8, error recurrence).
   Pure calculations over IC.all() / IC.perf.chapters() / IC.err.records(). Nothing here is stored except an optional
   user setting (target accuracy). No invented data: where evidence is too thin the result says "insufficient evidence".
   Every output carries kind (calculated / estimated), n and a "how" text. */
IC.opp=(function(){
const MINCH=()=>IC.MIN.chapter||3;
const wil=(k,n)=>{if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[Math.max(0,(c-a)/d),Math.min(1,(c+a)/d)]};
const r1=v=>Math.round(v*10)/10;
const CAT={concept:"Conceptual gaps",formula:"Formula / recall gaps",application:"Application errors",execution:"Calculation / execution / reading errors",selection:"Poor question selection",unsolved:"Unattempted but potentially solvable",time:"Time-allocation issues",neg:"Negative marking",repeat:"Repeated mistakes"};
const ORDER=["repeat","concept","formula","application","execution","selection","unsolved","time","neg"];
const target=()=>{const t=+IC.pref("p2target");return t>=40&&t<=95?t:75};
const chMap=()=>Object.fromEntries(IC.perf.chapters().map(r=>[r.k,r]));
/* chapter success probability with a Wilson band; null when the chapter has too few attempted questions */
function prob(r){if(!r||r.att<MINCH()||r.acc==null)return null;const k=Math.round(r.acc*r.att/100),w=wil(k,r.att);return{lo:w[0],mid:k/r.att,hi:w[1],n:r.att}}
/* earlier misses of the same question before attempt `aid` */
function earlierMiss(aid,qid,recs){const rec=recs.find(x=>x.id==qid);if(!rec)return false;const i=rec.seq.findIndex(s=>s.aid==aid);const before=i<0?rec.seq:rec.seq.slice(0,i);return before.some(s=>s.status!="correct"&&s.status!="unattempted")}
function causeOf(x){const c=x.cat6||{};if(c.cat=="knowledge")return/formula|recall|memor/i.test(c.sub||"")?"formula":"concept";if(c.cat=="application")return"application";if(c.cat=="execution"||c.cat=="reading")return"execution";if(c.cat=="decision")return"selection";if(c.cat=="time")return"time";return null}
/* ---------- A. per-attempt opportunity analysis (each question counted ONCE) ---------- */
function attempt(N){
 const cm=chMap(),recs=IC.err.records()||[],rows=[];
 N.Q.forEach(x=>{if(x.status=="correct")return;
  const un=x.status=="unattempted",pen=x.marks<0?-x.marks:0,forgone=x.max-Math.max(x.marks,0),lost=forgone+pen,
   P=prob(cm[x.cv]),negAbs=Math.abs(N.d.marks[x.ty=="num"?"num":"mcq"][1]);
  let cat,why;
  if(!un&&earlierMiss(N.id,"MT:"+x.q.root+":"+x.q.on,recs)){cat="repeat";why="Missed in an earlier attempt too"}
  else if(un){if(!x.vis){cat="time";why="Never reached"}else{cat=(P&&P.mid>=0.5)?"unsolved":"selection";why=P&&P.mid>=0.5?"Opened but not answered; you usually score "+Math.round(P.mid*100)+"% in this chapter":"Opened but skipped; chapter evidence is weak or low"}}
  else{cat=causeOf(x);why=cat?((x.cat6&&x.cat6.why)||"Rule-based classification"):"Cause not classified"; if(!cat){cat="application";why="Cause not classified (counted as application until you confirm it)"}}
  let rec=null,ev=null;
  if(P){const E=p=>p*x.max-(1-p)*negAbs,evs=[E(P.lo),E(P.mid),E(P.hi)];ev=evs[1];
   if(evs[1]>0){rec={lo:Math.max(0,evs[0]-x.marks),mid:Math.max(0,evs[1]-x.marks),hi:Math.max(0,evs[2]-x.marks),via:"solve"}}
   else if(pen>0){rec={lo:evs[2]<=0?pen:0,mid:pen,hi:pen,via:"skip"}}}
  rows.push({q:x,n:x.n,ch:x.q.ch,s:x.s,cat,why,lost,forgone,pen,rec,ev,P,lvl:P?IC.lvl(P.n,MINCH()):"insufficient"})});
 const B={};ORDER.forEach(k=>B[k]={k,name:CAT[k],n:0,theo:0,lo:0,mid:0,hi:0,unest:0,rows:[]});
 let totalPen=0;
 rows.forEach(r=>{const b=B[r.cat];b.n++;b.rows.push(r);b.theo+=r.forgone;totalPen+=r.pen;
  if(r.rec){b.lo+=r.rec.lo;b.mid+=r.rec.mid;b.hi+=r.rec.hi}else b.unest++});
 /* penalty marks are theoretical losses of the negative-marking bucket; recoverable penalty is credited to the question's bucket via "skip" */
 B.neg.theo=totalPen;B.neg.n=rows.filter(r=>r.pen>0).length;
 const buckets=ORDER.map(k=>B[k]).filter(b=>b.n>0||b.theo>0);
 const tot={theo:r1(rows.reduce((a,r)=>a+r.lost,0)),lo:r1(buckets.reduce((a,b)=>a+b.lo,0)),mid:r1(buckets.reduce((a,b)=>a+b.mid,0)),hi:r1(buckets.reduce((a,b)=>a+b.hi,0)),unest:rows.filter(r=>!r.rec).length,nq:rows.length};
 return{rows,buckets,tot,how:"Each missed or unattempted question is placed in exactly one bucket (repeat > classified cause > unattempted logic). Theoretical = marks not scored. Plausibly recoverable = expected marks if you performed at your own accuracy in that chapter (Wilson 95% band over "+MINCH()+"+ attempted questions) minus what you actually got; if attempting has negative expected value, the avoidable penalty is credited instead. Questions in chapters without enough evidence are listed as 'not estimated'. Validated improvement is shown separately, only from later attempts.",kind:"estimated"}}
/* ---------- B. chapter priority ranking ---------- */
const HRS={ww:4,sw2:3,pt:2.5,sp:2,sw:1.5,mx:2.5,ss:1,nk:3};
function priority(){
 const N=IC.all(),avgMax={},qpp={};N.forEach(n=>n.Q.forEach(x=>{(avgMax[x.cv]=avgMax[x.cv]||[]).push(x.max)}));
 let found=[];try{found=(window.P6&&P6.foundations?P6.foundations():[]).map(f=>f.r.ch)}catch(e){}
 const T=target(),rows=[];
 IC.perf.chapters().forEach(r=>{
  const base={r,k:r.k,s:r.s,ch:r.ch,att:r.att,attempts:r.attempts,acc:r.acc,matrix:r.matrix};
  if(r.att<MINCH()||r.acc==null){rows.push({...base,cat:"needs",catName:"Insufficient evidence — needs diagnostic test",score:null,why:"Only "+r.att+" attempted question(s); at least "+MINCH()+" are needed."});return}
  /* recency-weighted accuracy so an old bad paper does not keep a chapter on top forever */
  const sq=r.seqAcc||[],accEff=sq.length>=2?0.6*sq[sq.length-1]+0.4*(sq.slice(0,-1).reduce((a,b)=>a+b,0)/(sq.length-1)):r.acc;
  const mx=(avgMax[r.k]||[4]),aM=mx.reduce((a,b)=>a+b,0)/mx.length,perPaper=r.n/Math.max(1,r.attempts);
  const gainMid=Math.max(0,(T-accEff)/100*perPaper*aM);
  const k=Math.round(r.acc*r.att/100),w=wil(k,r.att),gLo=Math.max(0,(T-w[1]*100)/100*perPaper*aM),gHi=Math.max(0,(T-w[0]*100)/100*perPaper*aM);
  const recur=1+(r.recurRate||0)/100;                     /* 1 .. 2 */
  const conf={insufficient:0.3,low:0.5,moderate:0.75,good:1}[IC.lvl(r.att,MINCH())];
  let urg=1;if(r.retention!=null&&r.retention<60)urg+=0.5;if(r.trend!=null&&r.trend<0)urg+=0.25;
  const fnd=found.includes(r.ch)?1.25:1;                  /* weak prerequisite for other weak chapters */
  const hrs=HRS[r.matrix.id]||3;
  const score=gainMid*recur*conf*urg*fnd/hrs;
  let cat="P4";
  rows.push({...base,accEff,gainMid:r1(gainMid),gainLo:r1(gLo),gainHi:r1(gHi),recur,conf,urg,fnd,hrs,score,cat,perPaper,evidence:IC.lvl(r.att,MINCH()),
   val:validation(r)});
 });
 const ok=rows.filter(x=>x.score!=null).sort((a,b)=>b.score-a.score),top=Math.max(1,Math.ceil(ok.length*0.2));
 ok.forEach((x,i)=>{x.rank=i+1;
  if(x.accEff<60&&i<top&&x.gainMid>0)x.cat="P1";
  else if(x.accEff<70&&x.gainMid>0)x.cat="P2";
  else if((x.r.retention!=null&&x.r.retention<60)||x.matrix.id=="sw")x.cat="P3";
  else x.cat="P4";
  x.catName={P1:"P1 · Immediate repair",P2:"P2 · High-value improvement",P3:"P3 · Retention protection",P4:"P4 · Long-term development"}[x.cat]});
 return{rows:ok.concat(rows.filter(x=>x.score==null)),target:T,
  how:"Priority = (ExpectedGain × Recurrence × Confidence × Urgency × PrerequisiteBoost) ÷ EstimatedHours. ExpectedGain = (target accuracy "+T+"% − recency-weighted accuracy) × questions per paper × average marks. Recurrence = 1 + recurring-error rate (1–2). Confidence = evidence level (0.3–1). Urgency = 1, +0.5 if retention < 60%, +0.25 if accuracy trend is falling. Prerequisite boost = 1.25 if it is a weak foundation for other weak chapters. EstimatedHours are ASSUMED defaults by mastery state (1–4 h), not measured. This is a ranking heuristic, not a prediction; it is validated only by later attempts."}}
function validation(r){const s=r.seqAcc||[];if(s.length<2)return{st:"none",txt:"Not yet validated — needs at least 2 attempts with this chapter."};const d=s[s.length-1]-s[0];return d>=10?{st:"up",d,txt:"Validated improvement: "+Math.round(s[0])+"% → "+Math.round(s[s.length-1])+"% across "+s.length+" attempts."}:d<=-10?{st:"down",d,txt:"Not improved: "+Math.round(s[0])+"% → "+Math.round(s[s.length-1])+"%."}:{st:"flat",d,txt:"No clear change yet ("+Math.round(s[0])+"% → "+Math.round(s[s.length-1])+"%)."}}
/* ---------- C. chapter drill-down ---------- */
function chapter(key){
 const r=chMap()[key];if(!r)return null;
 const per=IC.all().map(n=>{const qs=n.Q.filter(x=>x.cv==key);if(!qs.length)return null;const a=qs.filter(x=>x.has),c=a.filter(x=>x.status=="correct").length;return{id:n.id,name:(n.d&&n.d.name)||"Paper",ts:n.a&&n.a.ts,n:qs.length,att:a.length,cor:c,acc:a.length?c/a.length*100:null,score:qs.reduce((s,x)=>s+x.marks,0),max:qs.reduce((s,x)=>s+x.max,0),t:qs.reduce((s,x)=>s+x.t,0)}}).filter(Boolean);
 const pr=priority().rows.find(x=>x.k==key)||null,rc=recurrence().byChapter.find(x=>x.k==key)||null;
 const topics={};IC.all().forEach(n=>n.Q.filter(x=>x.cv==key).forEach(x=>{const t=x.q.tp||"—",g=topics[t]=topics[t]||{t,n:0,att:0,cor:0};g.n++;if(x.has){g.att++;if(x.status=="correct")g.cor++}}));
 return{r,per,pr,rc,topics:Object.values(topics).sort((a,b)=>(a.att?a.cor/a.att:2)-(b.att?b.cor/b.att:2))}}
/* ---------- D. error recurrence tracking ---------- */
function recurrence(){
 const recs=IC.err.records()||[],byC={},byCat={},topics={};let events=0,rep=0;
 recs.forEach(rec=>{let missed=0;rec.seq.forEach((s,i)=>{if(s.status=="correct"||s.status=="unattempted")return;events++;const isRep=missed>0;if(isRep)rep++;missed++;
   const k=rec.s+"|"+rec.ch,g=byC[k]=byC[k]||{k,s:rec.s,ch:rec.ch,q:new Set(),rq:new Set(),events:0,repeat:0};g.q.add(rec.id);g.events++;if(isRep){g.repeat++;g.rq.add(rec.id)}
   const c=(s.cat6&&s.cat6.cat)||"unclassified",cg=byCat[c]=byCat[c]||{c,events:0,repeat:0};cg.events++;if(isRep)cg.repeat++;
   const tk=k+"|"+(rec.tp||"—"),tg=topics[tk]=topics[tk]||{k:tk,s:rec.s,ch:rec.ch,tp:rec.tp||"—",q:new Set(),events:0};tg.q.add(rec.id);tg.events++})});
 const byChapter=Object.values(byC).map(g=>({k:g.k,s:g.s,ch:g.ch,qMissed:g.q.size,qRepeated:g.rq.size,events:g.events,repeat:g.repeat,mri:g.events?g.repeat/g.events:null})).sort((a,b)=>b.repeat-a.repeat||b.events-a.events);
 const topicRec=Object.values(topics).filter(t=>t.q.size>=2).map(t=>({s:t.s,ch:t.ch,tp:t.tp,questions:t.q.size,events:t.events})).sort((a,b)=>b.events-a.events);
 return{events,repeat:rep,mri:events?rep/events:null,byChapter,byCat:Object.values(byCat).sort((a,b)=>b.events-a.events),topicRec,n:recs.length,
  how:"A repeat is any miss of a question you had already missed in an earlier attempt. Topic recurrence = different questions of the same topic missed at least twice. Categories come from the rule-based classifier unless you confirmed the cause."}}
return{CAT,ORDER,target,attempt,priority,chapter,recurrence,validation}
})();
