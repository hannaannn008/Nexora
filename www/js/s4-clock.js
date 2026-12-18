/* js/s4-clock.js - Stage 4 module 5 (A5): BRAIN CLOCK (engine). When in the exam does your accuracy peak or fall, and which subject should be done while you are fresh?
   HONESTY (master rules 5-8):
     - Windows are MINUTES INTO THE EXAM (paused time excluded), assigned by when each answer was finally committed. The app does not record the clock time of day,
       so this is an exam-clock curve, not a body-clock curve.
     - A window with fewer than 8 answered questions is "n/a" and never drawn as a number. Best / worst window need >= 3 usable windows with >= 10 answers each.
     - "Accuracy drops after minute M": every candidate cut (45..150 min, needs >= 15 answers before and >= 10 after) is tried, the biggest drop is reported WITH its
       approximate 90% range (normal approximation). If the range includes zero the app says the drop is not distinguishable from chance. Because the cut-point was picked after
       looking at several, the screen says the result is exploratory.
     - One paper is a hint, not a pattern: the screen says how many papers the numbers come from.
     - The personal subject order is a rule on early-third vs late-third accuracy per subject (>= 6 answers in each, spread >= 10 points); otherwise "no reliable order yet".
   Read-only: never changes an attempt. Only papers with the same exam condition are pooled (never full + retest + practice together). */
const S4B={
 VER:"1.0.0",
 C:{MINW:8,MINBW:10,MINWIN:3,MINBEF:15,MINAFT:10,Z:1.645,CUTS:[45,60,75,90,105,120,135,150],MINSUB:6,SPREAD:10},
 pool(N,scope){if(!N)return[];if(scope==="paper")return[N];return IC.strictFilter(IC.all()).filter(n=>n.cond.kind==N.cond.kind)},
 mins:x=>x.tLastAns/6e4,
 answered:L=>{const o=[];L.forEach(N=>N.Q.forEach(x=>{if(x.has&&x.tLastAns!=null)o.push({m:x.tLastAns/6e4,ok:x.status=="correct",marks:x.marks,t:x.t,s:x.s,pid:N.id})}));return o},
 pct:(c,n)=>n?c/n*100:null,
 /* accuracy etc. per window of `w` minutes */
 curve(L,w){const A=S4B.answered(L),C=S4B.C,end=Math.max(1,...L.map(N=>N.end/6e4)),k=Math.ceil(end/w),rows=[];
  for(let i=0;i<k;i++){const a=i*w,b=(i+1)*w,xs=A.filter(x=>x.m>=a&&x.m<b),n=xs.length,c=xs.filter(x=>x.ok).length,tm=xs.filter(x=>x.t>0).map(x=>x.t);
   const span=Math.max(0,Math.min(b,end)-a),papers=L.length;
   rows.push({a,b:Math.min(b,Math.ceil(end)),n,cor:c,acc:n>=C.MINW?c/n*100:null,mpm:span>0&&papers?xs.reduce((s,x)=>s+x.marks,0)/(span*papers):null,med:tm.length>=C.MINW?IC.median(tm):null,usable:n>=C.MINBW})}
  return{rows,end,papers:L.length,total:A.length}},
 /* best / worst usable window */
 extremes(cv){const u=cv.rows.filter(r=>r.usable&&r.acc!=null);if(u.length<S4B.C.MINWIN)return{ok:false,why:"Needs "+S4B.C.MINWIN+" windows with at least "+S4B.C.MINBW+" answered questions each; you have "+u.length+" (insufficient data)."};
  const hi=u.reduce((p,r)=>r.acc>p.acc?r:p),lo=u.reduce((p,r)=>r.acc<p.acc?r:p);return{ok:true,hi,lo,gap:hi.acc-lo.acc,same:hi===lo}},
 /* biggest before/after drop over fixed candidate cut-points */
 split(L){const A=S4B.answered(L),C=S4B.C,end=Math.max(0,...L.map(N=>N.end/6e4)),out=[];
  C.CUTS.forEach(m=>{if(m>=end-10)return;const b=A.filter(x=>x.m<m),f=A.filter(x=>x.m>=m);if(b.length<C.MINBEF||f.length<C.MINAFT)return;
   const p1=b.filter(x=>x.ok).length/b.length,p2=f.filter(x=>x.ok).length/f.length,se=Math.sqrt(p1*(1-p1)/b.length+p2*(1-p2)/f.length),d=(p1-p2)*100,lo=d-C.Z*se*100,hi=d+C.Z*se*100;
   out.push({m,nb:b.length,na:f.length,before:p1*100,after:p2*100,drop:d,lo,hi})});
  if(!out.length)return{ok:false,why:"No cut-point has at least "+C.MINBEF+" answers before and "+C.MINAFT+" after it (insufficient data)."};
  const best=out.reduce((p,r)=>r.drop>p.drop?r:p);return{ok:true,best,tried:out.length,clear:best.lo>0,all:out}},
 /* subject fragility: early third vs late third */
 subjects(L){const A=S4B.answered(L),C=S4B.C,end=Math.max(1,...L.map(N=>N.end/6e4)),subs=[...new Set(A.map(x=>x.s))],rows=subs.map(s=>{const e=A.filter(x=>x.s==s&&x.m<end/3),l=A.filter(x=>x.s==s&&x.m>=2*end/3),ce=e.filter(x=>x.ok).length,cl=l.filter(x=>x.ok).length,
   ok=e.length>=C.MINSUB&&l.length>=C.MINSUB;return{s,ne:e.length,nl:l.length,ae:e.length?ce/e.length*100:null,al:l.length?cl/l.length*100:null,ok,drop:ok?ce/e.length*100-cl/l.length*100:null}});
  const v=rows.filter(r=>r.ok);if(v.length<2)return{ok:false,rows,why:"Needs at least 2 subjects with "+C.MINSUB+"+ answers in both the first and the last third (insufficient data)."};
  const sp=Math.max(...v.map(r=>r.drop))-Math.min(...v.map(r=>r.drop));if(sp<C.SPREAD)return{ok:true,rows,clear:false,spread:sp};
  return{ok:true,rows,clear:true,spread:sp,order:v.slice().sort((a,b)=>b.drop-a.drop).map(r=>r.s)}},
 run(N,scope,w){const L=S4B.pool(N,scope),cv=S4B.curve(L,w);return{L,cv,ex:S4B.extremes(cv),sp:S4B.split(L),sb:S4B.subjects(L),papers:L.length,scope,w}}
};
