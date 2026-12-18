/* js/ic-core.js — Nexora Intelligence Core (IC): the single local analysis foundation.
   Everything here is deterministic and offline. No AI is required for any function in this file.
   Contract:
     IC.norm(attempt)      -> normalised attempt (wraps the existing mtAnalyze(); source records are never modified)
     IC.ins({...})         -> an Insight object with evidence kind, rule id, evidence count, confidence, algorithm version
     IC.validate(N)        -> report-quality checks (spec §18); never mutates data
     IC.store()            -> persistent IC state (S.ic), always shaped, backward compatible
   Evidence kinds (spec §0.11): measured | calculated | inferred | estimated | confirmed                           */
const IC={
 VER:"1.0.0",ALGO:"ic-1.0",
 KINDS:{measured:"Measured",calculated:"Calculated",inferred:"Inferred (rule-based)",estimated:"Estimate",confirmed:"You confirmed"},
 /* minimum evidence thresholds; below these the app says "insufficient data" instead of making a claim */
 MIN:{acc:5,time:5,trend:3,pair:3,strong:10,chapter:3,ci:30},
 cache:new Map(),
 _log:[],
 /* ---------- persistent state ---------- */
 store(){const o=S.ic&&typeof S.ic=="object"&&!Array.isArray(S.ic)?S.ic:(S.ic={});
  const d={v:1,notes:{},rec:[],mission:null,missionHist:[],strat:[],stratMem:{},conf:{},dna:{},sess:[],shift:{},log:[],prefs:{pauseOn:true,strict:false,exclInt:false,examDay:false},qlink:{},fc:{},cmd:[],ms:[],snaps:{}};
  for(const k in d){if(o[k]==null||typeof o[k]!=typeof d[k]||Array.isArray(o[k])!=Array.isArray(d[k]))o[k]=d[k]}
  o.prefs={...d.prefs,...o.prefs};return o},
 pref(k){return IC.store().prefs[k]},
 setPref(k,v){IC.store().prefs[k]=v;IC.bust();save()},
 bust(){IC.cache.clear()},
 logIssue(w){const l=IC.store().log;l.push({ts:Date.now(),w:String(w).slice(0,300)});if(l.length>60)l.splice(0,l.length-60);try{console.warn("[IC]",w)}catch(e){}},
 /* union-merge two IC stores (used by backup merge); the current device wins on conflicts */
 merge(cur,inc){cur=cur||{};inc=inc||{};const u=(a,b,k)=>{const m=new Map();[...(b||[]),...(a||[])].forEach(x=>m.set(k(x),x));return[...m.values()]},o={...inc,...cur};
  o.notes={...inc.notes,...cur.notes};o.dna={...inc.dna,...cur.dna};o.shift={...inc.shift,...cur.shift};o.qlink={...inc.qlink,...cur.qlink};o.conf={...inc.conf,...cur.conf};o.stratMem={...inc.stratMem,...cur.stratMem};o.fc={...inc.fc,...cur.fc};o.prefs={...inc.prefs,...cur.prefs};
  o.rec=u(cur.rec,inc.rec,x=>x.id);o.strat=u(cur.strat,inc.strat,x=>x.id);o.sess=u(cur.sess,inc.sess,x=>x.id);o.ms=u(cur.ms,inc.ms,x=>x.id);o.missionHist=u(cur.missionHist,inc.missionHist,x=>x.id);return o},
 /* ---------- statistics helpers (transparent, no hidden weights) ---------- */
 sum:a=>a.reduce((s,x)=>s+x,0),
 mean:a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,
 median(a){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2},
 sd(a){if(a.length<2)return null;const m=IC.mean(a);return Math.sqrt(IC.sum(a.map(x=>(x-m)*(x-m)))/(a.length-1))},
 pct:(a,b)=>b>0?a/b*100:null,
 r1:x=>x==null||!isFinite(x)?null:Math.round(x*10)/10,
 r0:x=>x==null||!isFinite(x)?null:Math.round(x),
 rolling(a,w){w=w||3;return a.map((_,i)=>{const s=a.slice(Math.max(0,i-w+1),i+1);return IC.mean(s)})},
 /* least-squares slope per index step, plus r² so weak trends are not over-read */
 slope(ys){const n=ys.length;if(n<2)return null;const xs=ys.map((_,i)=>i),mx=IC.mean(xs),my=IC.mean(ys);let sxy=0,sxx=0,syy=0;ys.forEach((y,i)=>{sxy+=(i-mx)*(y-my);sxx+=(i-mx)*(i-mx);syy+=(y-my)*(y-my)});if(!sxx)return null;const b=sxy/sxx,r2=syy?sxy*sxy/(sxx*syy):0;return{slope:b,r2,n}},
 quant(a,q){if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),p=(s.length-1)*q,i=Math.floor(p),f=p-i;return s[i]+(s[Math.min(s.length-1,i+1)]-s[i])*f},
 /* Wilson interval: shown ONLY when n >= IC.MIN.ci (statistically justified) */
 wilson(k,n){if(n<IC.MIN.ci)return null;const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[Math.max(0,(c-a)/d),Math.min(1,(c+a)/d)]},
 /* evidence strength label from a sample size */
 lvl(n,min){min=min||IC.MIN.acc;return n<min?"insufficient":n<min*2?"low":n<min*6?"moderate":"good"},
 lvlTxt:{insufficient:"insufficient data",low:"low confidence",moderate:"moderate confidence",good:"good confidence"},
 hash(s){let h=5381;s=String(s);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)},
 fmtMs(ms){if(ms==null||!isFinite(ms))return"—";const s=Math.round(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")},
 min1:ms=>ms==null?"—":(ms/6e4).toFixed(1),
 /* ---------- Insight factory (spec §3) ---------- */
 ins(o){const kind=IC.KINDS[o.kind]?o.kind:"calculated",n=o.n==null?0:o.n,lv=o.lvl||IC.lvl(n,o.min);
  return{id:o.id||(o.rule+":"+IC.hash(JSON.stringify([o.rule,o.refs||[],o.key||""]))),cat:o.cat||"general",rule:o.rule,txt:o.txt,refs:o.refs||[],n,kind,lvl:lv,
   action:o.action||null,sev:o.sev||"tip",how:o.how||"",created:o.created||Date.now(),algo:IC.ALGO,data:o.data||null}},
 badge(kind,lv,n){return`<span class="pill ic-k ic-${kind}" title="${esc(IC.KINDS[kind]||kind)}">${IC.kindIcon(kind)} ${esc(IC.KINDS[kind]||kind)}</span>${lv?`<span class="pill ic-l" title="Evidence strength">${esc(IC.lvlTxt[lv]||lv)}${n!=null?" · n="+n:""}</span>`:""}`},
 kindIcon:k=>({measured:"●",calculated:"∑",inferred:"≈",estimated:"~",confirmed:"✔"}[k]||"•"),
 /* ---------- exam condition (spec §17: never compare unlike conditions as if equal) ---------- */
 cond(a,d){const pz=a.pauses||[],pt=a.pt||pz.reduce((s,p)=>s+(p.d||0),0),pcN=a.pc!=null?a.pc:pz.length,derived=!!(d&&d.derived),full=d&&!derived&&d.questions.length>=60;
  let kind=a.mode=="practice"?"practice":derived?"retest":full?"full":"part";const interrupted=pcN>0;
  return{kind,interrupted,pauses:pz,pauseCount:pcN,pauseMs:pt,paperType:d&&(d.builtin||d.testType==="real_pyq")?"real_pyq":d&&d.testType==="custom"?"custom":"unclassified",strictOK:!interrupted&&a.mode!="practice",label:interrupted?"Interrupted / Paused mock":a.mode=="practice"?"Practice (pause allowed)":derived?"Retest":full?"Full-length timed mock":"Part test"}},
 CONDN:{full:"Full-length timed mocks",part:"Part tests",practice:"Practice sessions (untimed/pausable)",retest:"Retests"},
 /* ---------- normaliser ---------- */
 key(a){return[a.id,a.ts,a.score,a.used,S.mt.length,S.mtl.length,Object.keys(S.mtm).length,Object.keys(S.mv).length,IC.ALGO,(a.pauses||[]).length].join("|")},
 norm(a){if(!a)return null;const k=IC.key(a),c=IC.cache.get(a.id);if(c&&c.k==k)return c.v;const A=mtAnalyze(a);if(!A)return null;
  const d=A.d,cond=IC.cond(a,d),Qs=A.Q,end=Math.max(1,a.used||1);
  /* first visit time and pass boundary from the recorded visit log (measured) */
  const log=a.log||[],seen=new Map(),firstVisit={};let boundary=null;
  log.forEach(([t,n],i)=>{if(!seen.has(n)){seen.set(n,i);firstVisit[n]=t}else if(boundary==null&&i-seen.get(n)>1){boundary=t}});
  const prior=n=>mtQHist(A.d.root,n).filter(h=>h.ts<a.ts);
  Qs.forEach((x,i)=>{
   const hv=x.hist;x.fv=firstVisit[x.n]!=null?firstVisit[x.n]:null;
   const ans=hv.filter(h=>h.v!=null);x.tFirstAns=ans.length?ans[0].t:null;x.tLastAns=ans.length?ans[ans.length-1].t:null;
   x.band=x.tLastAns==null?null:x.tLastAns<end/3?0:x.tLastAns<2*end/3?1:2;                       /* early / middle / late by time of last committed answer */
   x.firstPassAns=ans.length&&boundary!=null?ans[0].t<=boundary:ans.length?true:null;
   const atB=boundary==null?null:hv.filter(h=>h.t<=boundary).slice(-1)[0];x.ansAtBoundary=atB?atB.v!=null:false;
   x.recovered=boundary!=null&&!x.ansAtBoundary&&x.has&&x.status=="correct";
   const pr=prior(x.q.on);x.prior=pr.length;x.priorLast=pr.length?pr[pr.length-1].status:null;x.familiar=pr.length>0;
   x.cv=(x.q.ch&&x.q.ch!="—")?x.s+"|"+x.q.ch:x.s+"|(no chapter)";x.pos=i;
   x.abandoned=x.status=="unattempted"&&x.vis&&x.t>=15000;
   x.cat6=IC.err.classify(x,{med:A.med,alloc:a.alloc,used:a.used,end,slowThr:A.slowThr});
   x.dfTrust=!!(mtm(x.q.root+":"+x.q.on).df||x.q.diff)&&true;
  });
  const N={id:a.id,a,A,d,Q:Qs,T:A.T,cond,boundary,end,root:d.root,scheme:JSON.stringify(d.marks),nq:d.questions.length,key:k};
  N.issues=IC.validate(N);IC.cache.set(a.id,{k,v:N});return N},
 /* all normalised attempts, oldest first */
 all(){return S.mt.slice().sort((x,y)=>x.ts-y.ts).map(IC.norm).filter(Boolean)},
 /* attempts usable for a trend under the user's exam-condition rules */
 strictFilter(L){return IC.pref("exclInt")?L.filter(n=>!n.cond.interrupted):L},
 /* ---------- report quality validator (spec §18) ---------- */
 validate(N){const out=[],a=N.a,d=N.d,T=N.T,Q=N.Q,add=(id,msg,sev)=>out.push({id,msg,sev:sev||"warn"});
  try{
   const sumS=Object.values(N.A.sub);
   if(sumS.reduce((s,x)=>s+x.n,0)!=Q.length)add("subject-count","Subject question counts do not add up to the paper total.","error");
   if(Math.round(sumS.reduce((s,x)=>s+x.score,0)*100)/100!=Math.round(T.score*100)/100)add("subject-score","Subject marks do not add up to the overall score (recorded "+a.score+", recomputed "+sumS.reduce((s,x)=>s+x.score,0)+").","error");
   if(T.cor+T.inc+T.un!=Q.length)add("count-reconcile","Correct + wrong + unattempted ("+(T.cor+T.inc+T.un)+") ≠ questions ("+Q.length+").","error");
   const rec=Q.reduce((s,x)=>s+x.marks,0);if(Math.abs(rec-a.score)>1e-9)add("scoring","Stored score "+a.score+" differs from re-scoring the saved answers with this paper's marking scheme ("+rec+"). The stored value is shown; check the paper's marking scheme.","error");
   const negRe=Q.reduce((s,x)=>s+x.neg,0);if(negRe>0)add("neg-sign","Negative marks have a wrong sign.","error");
   if(!(T.max>0))add("denominator","Maximum marks is zero — percentages are suppressed.","error");
   if(a.used>a.alloc+1500)add("time-over","Recorded time used exceeds the allotted time (pause time must be excluded).","warn");
   if(a.pt&&a.pt<0)add("pause-neg","Negative paused duration.","error");
   const ids=Q.map(x=>x.q.root+":"+x.q.on);if(new Set(ids).size!=ids.length)add("dup-q","The same paper question appears more than once in this attempt; per-question statistics may double count it.","warn");
   const noAns=Q.filter(x=>x.q.noans).length;if(noAns)add("no-key",noAns+" question(s) have no answer key and are excluded from scoring and accuracy.","info");
   const noCh=Q.filter(x=>!x.q.ch||x.q.ch=="—").length;if(noCh)add("no-chapter",noCh+" question(s) have no chapter metadata; chapter analysis excludes or groups them as “(no chapter)”.","info");
   const noTime=Q.filter(x=>x.vis&&!x.t).length;if(noTime>Q.length*.5)add("timing","More than half of the visited questions have no recorded time; timing analyses are unreliable.","warn");
   if(a.mode=="practice")add("practice","Practice attempt: pause allowed, so timing is not comparable to a real exam.","info");
   if(N.cond.interrupted)add("interrupted","This mock was interrupted by "+N.cond.pauseCount+" pause(s). It is labelled and can be excluded from strict exam-condition trends.","info");
  }catch(e){add("validator-crash","Validator failed: "+e.message,"error")}
  out.filter(o=>o.sev=="error").forEach(o=>IC.logIssue(N.id+": "+o.id+" — "+o.msg));return out},
 issuesHtml(N){const I=N.issues.filter(o=>o.sev!="info");if(!I.length)return"";return`<div class="g ic-warn" role="status"><div class=t1>⚠ Report check</div>${I.map(o=>`<div class=sub>${o.sev=="error"?"⛔":"⚠"} ${esc(o.msg)}</div>`).join("")}<div class=sub>Original data is untouched. Details are in the local issue log.</div></div>`}
};
/* mtm / mtQHist / mtAnalyze are defined by earlier scripts; ic-core is loaded after mock-arena.js */
