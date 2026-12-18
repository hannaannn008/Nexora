/* js/ic-time.js — time intelligence & decision replay (spec §5).
   Only instrumentation that exists is used: per-question ACTIVE time (app visible), visit log, answer history, background time and pauses.
   The app cannot observe thinking, reading or navigating separately, so it never claims to. */
IC.time={
 metrics(N){const Q=N.Q,vis=Q.filter(x=>x.vis),cor=Q.filter(x=>x.status=="correct"),wr=Q.filter(x=>x.status=="wrong"),ab=Q.filter(x=>x.abandoned),gt=IC.grp(Q,x=>x.s),gc=IC.grp(Q,x=>x.cv),gy=IC.grp(Q,x=>x.ty=="num"?"Numerical":x.ty=="multi"?"Multi-correct":"MCQ");
  const posMk=IC.sum(Q.filter(x=>x.marks>0).map(x=>x.marks)),posT=IC.sum(Q.filter(x=>x.marks>0).map(x=>x.t)),fa=Q.map(x=>x.fa).filter(v=>v!=null&&v>0);
  /* subject switching with intervals (from the visit log; exam-clock ms) */
  const bySub={};Q.forEach(x=>bySub[x.n]=x.s);let prev=null;const sw=[];N.A.segs.forEach(s=>{const sj=bySub[s.n];if(prev&&sj&&sj!=prev)sw.push({t:s.t0,from:prev,to:sj});if(sj)prev=sj});
  const iv=sw.map((s,i)=>i?s.t-sw[i-1].t:null).filter(v=>v!=null);
  const bnd=N.boundary,firstDone=bnd!=null?Q.filter(x=>x.ansAtBoundary).length:Q.filter(x=>x.has).length,unAtB=bnd!=null?Q.filter(x=>!x.ansAtBoundary).length:Q.filter(x=>!x.has).length,rec=bnd!=null?Q.filter(x=>!x.ansAtBoundary&&x.has).length:0;
  /* accuracy in 30-minute windows (by time the final answer was committed): time-pressure over the exam */
  const win=[];for(let t=0;t<N.end;t+=30*6e4){const l=Q.filter(x=>x.has&&x.tLastAns!=null&&x.tLastAns>=t&&x.tLastAns<t+30*6e4);win.push({from:t,to:Math.min(N.end,t+30*6e4),n:l.length,acc:l.length?l.filter(x=>x.status=="correct").length/l.length*100:null,marks:IC.sum(l.map(x=>x.marks))})}
  const sinks=Q.filter(x=>x.slow&&x.status!="correct").sort((a,b)=>b.t-a.t).map(x=>({n:x.n,s:x.s,ch:x.q.ch,t:x.t,status:x.status,v:x.v,share:N.a.used?x.t/N.a.used*100:null})),
   tei=(f)=>Object.values(IC.grp(Q,f)).map(g=>({k:g.k,n:g.att,acc:g.acc,min:g.t/6e4,marks:g.score,tei:g.t>0?g.score/(g.t/6e4):null,show:g.att>=3&&g.t>0}));
  return{
   medSubj:Object.values(gt).map(g=>({k:g.k,med:g.medT,n:g.ts.length})),medChap:Object.values(gc).map(g=>({k:g.k,med:g.medT,n:g.ts.length})).sort((a,b)=>(b.med||0)-(a.med||0)),medType:Object.values(gy).map(g=>({k:g.k,med:g.medT,n:g.ts.length})),
   perCorrect:cor.length?IC.sum(cor.map(x=>x.t))/cor.length:null,perCorrectN:cor.length,perMark:posMk?posT/posMk:null,perMarkN:Q.filter(x=>x.marks>0).length,
   firstAnsDelay:IC.median(fa),firstAnsN:fa.length,
   revisit:{visited:vis.length,revisited:vis.filter(x=>x.v>1).length,mean:vis.length?IC.mean(vis.map(x=>x.v)):null,top:vis.filter(x=>x.v>1).sort((a,b)=>b.v-a.v).slice(0,6).map(x=>({n:x.n,v:x.v,status:x.status,t:x.t,ch:x.q.ch}))},
   onWrong:{n:wr.length,total:IC.sum(wr.map(x=>x.t)),avg:wr.length?IC.mean(wr.map(x=>x.t)):null},onCorrect:{n:cor.length,total:IC.sum(cor.map(x=>x.t)),avg:cor.length?IC.mean(cor.map(x=>x.t)):null},onAband:{n:ab.length,total:IC.sum(ab.map(x=>x.t)),avg:ab.length?IC.mean(ab.map(x=>x.t)):null},
   switches:sw,switchIntervalMedian:IC.median(iv),switchN:sw.length,
   firstPass:{boundary:bnd,done:firstDone,total:Q.length,rate:IC.pct(firstDone,Q.length),detected:bnd!=null},
   secondPass:{unAtBoundary:unAtB,recovered:rec,rate:bnd!=null?IC.pct(rec,unAtB):null,detected:bnd!=null},
   windows:win,sinks,
   tei:{subject:tei(x=>x.s),type:tei(x=>x.ty=="num"?"Numerical":x.ty=="multi"?"Multi-correct":"MCQ"),chapter:tei(x=>x.cv.replace("|"," · "))},
   acct:{active:N.a.active||0,bg:N.a.bg||0,pausedMs:N.cond.pauseMs,used:N.a.used,alloc:N.a.alloc,unused:Math.max(0,N.a.alloc-N.a.used)}}},
 /* accuracy-vs-time curve using absolute solving-time bands (same bands the classic Time tab uses) */
 curve(N){return[[0,30,"< 30 s"],[30,60,"30–60 s"],[60,120,"1–2 min"],[120,180,"2–3 min"],[180,300,"3–5 min"],[300,1e9,"> 5 min"]].map(([lo,hi,l])=>{const q=N.Q.filter(x=>x.has&&x.t>=lo*1e3&&x.t<hi*1e3);return{l,n:q.length,acc:q.length?q.filter(x=>x.status=="correct").length/q.length*100:null,marks:IC.sum(q.map(x=>x.marks))}})},
 /* ---------- Decision Replay: chronological, evidence-only timeline ---------- */
 replay(N,f){f=f||{};const ev=[],Q=Object.fromEntries(N.Q.map(x=>[x.n,x])),segs=N.A.segs;let prevSub=null,prevN=null;
  N.a.log.forEach(([t,n],i)=>{const x=Q[n];if(!x)return;const sg=segs.find(s=>s.t0==t&&s.n==n),dur=sg?sg.t1-sg.t0:null;
   if(prevSub&&x.s!=prevSub)ev.push({t,n,s:x.s,k:"switch",txt:"Switched subject: "+prevSub+" → "+x.s});
   ev.push({t,n,s:x.s,k:"visit",txt:"Opened Q"+n+(prevN==null?" (start)":""),dur,visitNo:N.a.log.slice(0,i+1).filter(z=>z[1]==n).length});prevSub=x.s;prevN=n});
  N.Q.forEach(x=>{let first=true,last=null;x.hist.forEach(h=>{if(h.v==null)ev.push({t:h.t,n:x.n,s:x.s,k:"clear",txt:"Cleared the answer to Q"+x.n});else if(first){ev.push({t:h.t,n:x.n,s:x.s,k:"answer",txt:"Answered Q"+x.n+" with "+mtAnsText(x.q,h.v),ok:mtCorrect(x.q,h.v)});first=false}else ev.push({t:h.t,n:x.n,s:x.s,k:"change",txt:"Changed Q"+x.n+": "+mtAnsText(x.q,last)+" → "+mtAnsText(x.q,h.v),from:mtCorrect(x.q,last),ok:mtCorrect(x.q,h.v)});if(h.v!=null)last=h.v});
   x.ev.forEach(e=>{if(e[1]=="m")ev.push({t:e[0],n:x.n,s:x.s,k:"mark",txt:"Marked Q"+x.n+" for review"})})});
  (N.a.pauses||[]).forEach(p=>{ev.push({t:p.at==null?0:p.at,n:null,s:null,k:"pause",txt:"Paused for "+IC.fmtMs(p.d)+" (wall-clock "+new Date(p.s).toLocaleTimeString()+")",dur:p.d})});
  let L=ev.sort((a,b)=>a.t-b.t||({visit:0,switch:-1}[a.k]||1)-({visit:0,switch:-1}[b.k]||1));
  if(f.s)L=L.filter(e=>e.s==f.s||e.k=="pause");if(f.n)L=L.filter(e=>e.n==f.n||e.k=="pause");if(f.k&&f.k!="all")L=L.filter(e=>e.k==f.k);return L},
 /* patterns, each tied to an explicit rule and the questions that triggered it */
 patterns(N){const out=[],Q=N.Q,P=(rule,kind,txt,refs)=>out.push({rule,kind,txt,refs:refs.map(String),n:refs.length});
  const loops=Q.filter(x=>x.v>=4&&x.status!="correct"&&x.changes==0);if(loops.length)P("R-LOOP","unproductive","Revisited ≥4 times with no answer change and ended not-correct (probable unproductive revisiting): "+loops.slice(0,6).map(x=>"Q"+x.n).join(", "),loops.map(x=>x.n));
  const fix=Q.filter(x=>x.flip=="wr");if(fix.length)P("R-FIX","productive","Revisits that turned a wrong answer into a correct one: "+fix.map(x=>"Q"+x.n).join(", "),fix.map(x=>x.n));
  const rw=Q.filter(x=>x.flip=="rw");if(rw.length)P("R-RW","unproductive","Changed a correct answer to a wrong one: "+rw.map(x=>"Q"+x.n).join(", "),rw.map(x=>x.n));
  const segs=N.A.segs;let run=0,best=0,bn=[];segs.forEach(s=>{if(s.t1-s.t0<10000){run++;if(run>best){best=run;bn=segs.slice(segs.indexOf(s)-run+1,segs.indexOf(s)+1).map(z=>z.n)}}else run=0});if(best>=5)P("R-SCAN","neutral","A run of "+best+" consecutive visits under 10 s (scanning the paper). Not good or bad by itself.",bn);
  const sink=Q.filter(x=>x.slow&&x.status!="correct");if(sink.length)P("R-SINK","unproductive","Slow questions with no marks: "+sink.slice(0,5).map(x=>"Q"+x.n+" ("+IC.fmtMs(x.t)+")").join(", "),sink.map(x=>x.n));
  const ret=Q.filter(x=>x.recovered);if(ret.length)P("R-RET","productive","Questions skipped in the first pass and answered correctly later: "+ret.map(x=>"Q"+x.n).join(", "),ret.map(x=>x.n));return out}
};
