/* js/s3-engines.js — Stage 3 engines: Universal Command Search, Marks Leak, Black Box, Parallel Universe, Time Machine.
   Pure local calculation over IC.all() / IC.opp / S. Nothing here modifies source records. No AI, no network.
   Every output carries kind (measured / calculated / inferred / estimated), n and a "how" text. */
const S3={
 VER:"3.0.0",
 /* ---------- persistent (small) state: recent searches, starred questions, revision list ---------- */
 st(){const o=IC.store();if(!o.s3||typeof o.s3!="object"||Array.isArray(o.s3))o.s3={};const s=o.s3;if(!Array.isArray(s.recent))s.recent=[];if(!s.star||typeof s.star!="object")s.star={};if(!s.rev||typeof s.rev!="object")s.rev={};return s},
 recent(q){q=(q||"").trim();if(q.length<2)return;const s=S3.st();s.recent=[q,...s.recent.filter(x=>x!=q)].slice(0,8);save()},
 toggle(map,key){const s=S3.st()[map];if(s[key])delete s[key];else s[key]=Date.now();save();return !!s[key]},
 r1:x=>x==null||!isFinite(x)?null:Math.round(x*10)/10,
 /* seeded PRNG so simulations are repeatable */
 rng(seed){let a=parseInt(IC.hash(seed),36)>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
 gauss(r){let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)},
 gamma(k,r){if(k<1){return S3.gamma(k+1,r)*Math.pow(r(),1/k)}const d=k-1/3,c=1/Math.sqrt(9*d);for(;;){let x,v;do{x=S3.gauss(r);v=1+c*x}while(v<=0);v=v*v*v;const u=r();if(u<1-.0331*x*x*x*x||Math.log(u)<.5*x*x+d*(1-v+Math.log(v)))return d*v}},
 beta(a,b,r){const x=S3.gamma(a,r),y=S3.gamma(b,r);return x/(x+y)},
 wil(k,n){if(!n)return[0,1];const z=1.96,p=k/n,d=1+z*z/n,c=p+z*z/(2*n),a=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));return[Math.max(0,(c-a)/d),Math.min(1,(c+a)/d)]},
 qid:x=>x.q.root+":"+x.q.on,
 /* ---------- leave-this-paper-out success probability ---------- */
 skill(N){const cc={},ss={},used=[];
  IC.all().forEach(o=>{if(o.id==N.id||o.cond.kind=="retest")return;used.push(o.id);o.Q.forEach(x=>{if(!x.has||x.q.noans)return;const ck=x.cv,sk=x.s;(cc[ck]=cc[ck]||{k:0,n:0}).n++;(ss[sk]=ss[sk]||{k:0,n:0}).n++;if(x.status=="correct"){cc[ck].k++;ss[sk].k++}})});
  const get=x=>{const c=cc[x.cv];if(c&&c.n>=3)return{k:c.k,n:c.n,src:"chapter",key:x.cv};const s=ss[x.s];if(s&&s.n>=3)return{k:s.k,n:s.n,src:"subject",key:"S|"+x.s};return null};
  return{get,papers:used.length,how:"Success probability for each question comes from your OTHER attempts only (this paper is left out; retests are ignored because they repeat questions you already saw). Chapter accuracy is used if you attempted ≥3 questions of that chapter elsewhere, otherwise subject accuracy (labelled), otherwise the question is excluded."}},
 /* ======================================================================== MARKS LEAK REPORT */
 LEAKFIX:{repeat:{t:"Repeated mistakes",sec:"mist",sub:"rep",lab:"Recurrence"},concept:{t:"Concept gaps",sec:"miss",sub:"pri",lab:"Priorities"},formula:{t:"Formula / recall gaps",sec:"miss",sub:"recall",lab:"Recall plan"},application:{t:"Application errors",sec:"perf",sub:"appk",lab:"Recall vs application"},execution:{t:"Silly / execution errors",sec:"miss",sub:"check",lab:"Checklist"},selection:{t:"Poor question selection",sec:"strat",sub:"select",lab:"Optimizer"},unsolved:{t:"Unsolved but solvable",sec:"strat",sub:"select",lab:"Optimizer"},time:{t:"Time pressure / not reached",sec:"strat",sub:"alloc",lab:"Time allocation"},neg:{t:"Negative marking",sec:"strat",sub:"negrisk",lab:"Risk simulator"}},
 leak(N){const T=N.T,max=T.max,score=T.score,lost=Math.round((max-score)*100)/100;
  const un=T.loseUn,fw=T.loseWrong,ng=-T.neg;
  const l1={lost,un,fw,ng,sum:un+fw+ng,ok:Math.abs(un+fw+ng-lost)<1e-6};
  let opp=null;try{opp=IC.opp.attempt(N)}catch(e){IC.logIssue("leak: "+e.message)}
  const leaks=[];if(opp)opp.buckets.forEach(b=>{if(b.theo<=0&&b.n==0)return;const m=S3.LEAKFIX[b.k];leaks.push({k:b.k,name:m.t,marks:S3.r1(b.theo),share:lost>0?b.theo/lost*100:0,nq:b.n,fix:m,lvl:IC.lvl(b.n,3),rows:b.rows.map(r=>r.n)})});
  leaks.sort((a,b)=>b.marks-a.marks);
  return{l1,leaks,lost,max,score,sumL2:S3.r1(leaks.reduce((s,x)=>s+x.marks,0)),kind:"inferred",
   how:"Level 1 (measured): marks never scored = unattempted marks + marks forgone on wrong answers + negative penalty; these three add up to max − score. Level 2 (rule-based, inferred): each missed question is placed in exactly one leak by the existing opportunity engine (repeat > classified cause > unattempted logic); the negative-marking leak holds the penalty marks. The causes are rules, not proof — you can confirm or change a cause in 04·A Classification."}},
 /* ======================================================================== BLACK BOX CRASH REPORT */
 blackbox(N){const A=N.A,a=N.a,Q=N.Q,end=Math.max(1,a.used),subs=Object.values(A.sub).filter(s=>s.n>0),ns=subs.length||1,even=a.alloc/ns;
  const med=A.med||0,chain=[],sinks=Q.filter(x=>x.t>0).sort((x,y)=>y.t-x.t).slice(0,3).map(x=>({n:x.n,s:x.s,ch:x.q.ch,t:x.t,status:x.status,marks:x.marks,ratio:med?x.t/med:null}));
  /* first-visit order of subjects from the recorded visit log */
  const first={};(a.log||[]).forEach(([t,n])=>{const q=N.d.questions.find(z=>z.n==n);if(q&&first[q.s]==null)first[q.s]=t});
  const order=Object.keys(first).sort((x,y)=>first[x]-first[y]);
  let opp=null;try{opp=IC.opp.attempt(N)}catch(e){}
  const oppBy=new Map((opp?opp.rows:[]).map(r=>[r.n,r]));
    subs.forEach(s=>{const over=s.t-even,othersT=subs.filter(z=>z.k!=s.k),oth=othersT.length?IC.sum(othersT.map(z=>z.score))/Math.max(1,IC.sum(othersT.map(z=>z.t))/6e4):0;
   if(over>=Math.max(8*6e4,even*.2)&&s.mpm<oth){/* TRIGGER met */
    const idx=order.indexOf(s.k),later=idx<0?[]:order.slice(idx+1).map(k=>A.sub[k]).filter(Boolean);
    const links=[{kind:"trigger",txt:`${s.k} took ${IC.min1(s.t)} min (${IC.min1(over)} min over an even split of ${IC.min1(even)} min) and earned ${S3.r1(s.mpm)} marks/min versus ${S3.r1(oth)} elsewhere.`,ev:{timeMin:IC.min1(s.t),evenMin:IC.min1(even),mpm:S3.r1(s.mpm),mpmOthers:S3.r1(oth)}}];
    let cost=0,rec=0,any=false;
    later.forEach(L=>{const short=even-L.t;if(short<5*6e4)return;const qs=Q.filter(x=>x.s==L.k),nr=qs.filter(x=>!x.vis),rush=qs.filter(x=>x.has&&x.t>0&&x.t<20000),rushW=rush.filter(x=>x.status!="correct");
     if(!nr.length&&rushW.length<2)return;any=true;
     const bad=[...nr,...rushW.filter(x=>!nr.includes(x))],ms=IC.sum(bad.map(x=>x.max-Math.max(0,x.marks)+(x.marks<0?-x.marks:0)));let rc=0;bad.forEach(x=>{const r=oppBy.get(x.n);if(r&&r.rec)rc+=r.rec.mid});
     cost+=ms;rec+=rc;
     links.push({kind:"squeeze",txt:`Only ${IC.min1(L.t)} min went to ${L.k} (${IC.min1(short)} min below an even split).`,ev:{timeMin:IC.min1(L.t),shortMin:IC.min1(short)}});
     if(nr.length)links.push({kind:"unreached",txt:`${nr.length} ${L.k} question(s) were never opened: ${nr.slice(0,8).map(x=>"Q"+x.n).join(", ")}.`,ev:{n:nr.length}});
     if(rush.length)links.push({kind:"rush",txt:`${rush.length} quick attempt(s) under 20 s in ${L.k}; ${rushW.length} of them wrong.`,ev:{n:rush.length,wrong:rushW.length}});
     /* accuracy before vs after the trigger subject (needs >=5 attempted on both sides) */
     const bef=order.slice(0,idx+1).flatMap(k=>Q.filter(x=>x.s==k&&x.has)),aft=Q.filter(x=>x.s==L.k&&x.has);
     if(bef.length>=5&&aft.length>=5){const ab=bef.filter(x=>x.status=="correct").length/bef.length*100,aa=aft.filter(x=>x.status=="correct").length/aft.length*100;if(ab-aa>=15)links.push({kind:"acc",txt:`Accuracy fell from ${Math.round(ab)}% (up to ${s.k}) to ${Math.round(aa)}% in ${L.k}.`,ev:{before:Math.round(ab),after:Math.round(aa),nb:bef.length,na:aft.length}})}
    });
    if(any)chain.push({trigger:s.k,links,cost:S3.r1(cost),recoverable:S3.r1(rec)})}
  });
  /* late-exam collapse (independent chain) */
  const bands=[0,1,2].map(b=>Q.filter(x=>x.band===b&&x.has));
  if(bands[0].length+bands[1].length>=5&&bands[2].length>=5){const e=bands[0].concat(bands[1]),la=bands[2],ae=e.filter(x=>x.status=="correct").length/e.length*100,al=la.filter(x=>x.status=="correct").length/la.length*100;
   if(ae-al>=15){const lm=IC.sum(la.filter(x=>x.status!="correct").map(x=>x.max-Math.max(0,x.marks)+(x.marks<0?-x.marks:0)));chain.push({trigger:"Late-exam fade",links:[{kind:"trigger",txt:`Accuracy in the last third of your time was ${Math.round(al)}% versus ${Math.round(ae)}% earlier.`,ev:{late:Math.round(al),early:Math.round(ae),nl:la.length,ne:e.length}}],cost:S3.r1(lm),recoverable:null})}}
  return{chain,sinks,even,kind:"inferred",ok:chain.length>0,
   how:"Trigger: a subject that used ≥20% (and ≥8 min) more than an even split of the allotted time AND earned fewer marks per minute than your other subjects. Consequences are only shown for subjects visited AFTER the trigger and only if their time shortfall is ≥5 min and at least one question was never opened or ≥2 quick (<20 s) attempts were wrong. Cost = marks lost on those downstream questions (measured); recoverable = the part the opportunity engine thinks was plausibly winnable (estimate). A late-exam fade is shown when last-third accuracy is ≥15 points below earlier accuracy (≥5 answers each). Wording is 'supported by the timeline': this is correlation inside one paper, not proof of cause."}},
 /* ======================================================================== PARALLEL UNIVERSE */
 parallel(N,runs){runs=runs||1000;const sk=S3.skill(N);
  if(sk.papers<1)return{ok:false,why:"Insufficient evidence — there is no other (non-retest) attempt to learn your usual accuracy from.",kind:"estimated"};
  const rows=[],groups={};let fixed=0,excl=0,cov=0;
  N.Q.forEach(x=>{if(!x.has||x.q.noans)return;const g=sk.get(x);const pen=N.d.marks[x.ty=="num"?"num":"mcq"][1];if(!g){excl++;fixed+=x.marks;return}cov++;const key=g.src+"|"+g.key;(groups[key]=groups[key]||{k:g.k,n:g.n,src:g.src,key})&&rows.push({key,max:x.max,pen})});
  if(cov<5)return{ok:false,why:`Insufficient evidence — only ${cov} attempted question(s) could be covered by your other attempts (need ≥5).`,kind:"estimated"};
  const r=S3.rng(N.id+"|pu|"+runs),sc=new Array(runs),keys=Object.keys(groups);
  for(let i=0;i<runs;i++){const p={};keys.forEach(k=>{const g=groups[k];p[k]=S3.beta(g.k+1,g.n-g.k+1,r)});let s=fixed;rows.forEach(q=>{s+=r()<p[q.key]?q.max:q.pen});sc[i]=s}
  sc.sort((a,b)=>a-b);const q=f=>sc[Math.min(runs-1,Math.floor(f*runs))],mean=IC.mean(sc),actual=N.T.score;
  const below=sc.filter(v=>v<actual).length,eq=sc.filter(v=>v==actual).length,pctile=(below+eq/2)/runs*100;
  const lo=Math.min(...sc),hi=Math.max(...sc),B=16,w=(hi-lo)/B||1,hist=new Array(B).fill(0);sc.forEach(v=>hist[Math.min(B-1,Math.floor((v-lo)/w))]++);
  const verdict=pctile<25?"below your usual level (an unlucky or weaker-than-usual day)":pctile>75?"above your usual level (a lucky or stronger-than-usual day)":"an ordinary day for your level";
  return{ok:true,runs,mean:S3.r1(mean),p10:S3.r1(q(.1)),p50:S3.r1(q(.5)),p90:S3.r1(q(.9)),actual,pctile:Math.round(pctile),verdict,hist,lo,hi,w,covered:cov,excluded:excl,papers:sk.papers,kind:"estimated",
   how:`${runs} seeded replays (same seed → same result). In each replay, the success probability of every chapter (or subject, where chapter data is thin) is drawn from a Beta distribution built from your OTHER attempts (${sk.papers} paper(s)), then every attempted question is re-drawn right/wrong; right = full marks, wrong = the scheme's penalty. Only outcomes of questions you actually attempted vary; no extra attempts are invented. ${excl} attempted question(s) had no usable evidence and keep their real marks. ${sk.how}`}},
 /* ======================================================================== TIME MACHINE */
 timemachine(N,k){k=k||2.5;const A=N.A,med=A.med||0,sk=S3.skill(N);
  if(!med)return{ok:false,why:"Insufficient evidence — no recorded question times.",kind:"estimated"};
  const cap=k*med,stop=[],pool=[];let lostCor=0,avoid=0,saved=0;
  N.Q.forEach(x=>{if(x.q.noans)return;if(x.t>cap){const sv=x.t-cap;saved+=sv;if(x.status=="correct"){lostCor+=x.marks;stop.push({n:x.n,s:x.s,t:x.t,status:x.status,eff:-x.marks,sv})}else if(x.status=="wrong"){avoid+=-x.marks;stop.push({n:x.n,s:x.s,t:x.t,status:x.status,eff:-x.marks,sv})}else stop.push({n:x.n,s:x.s,t:x.t,status:x.status,eff:0,sv})}});
  const stopSet=new Set(stop.map(x=>x.n));
  const sm={};N.Q.filter(x=>x.has&&x.t>0).forEach(x=>(sm[x.s]=sm[x.s]||[]).push(x.t));
  N.Q.forEach(x=>{if(x.status!="unattempted"||x.q.noans||stopSet.has(x.n))return;const g=sk.get(x);if(!g)return;const pen=Math.abs(N.d.marks[x.ty=="num"?"num":"mcq"][1]),w=S3.wil(g.k,g.n),E=p=>p*x.max-(1-p)*pen,tm=IC.median(sm[x.s]||[])||med,mid=E(g.k/g.n);if(mid<=0)return;pool.push({n:x.n,s:x.s,ch:x.q.ch,ev:mid,lo:E(w[0]),hi:E(w[1]),tm,src:g.src,rate:mid/(tm/6e4)})});
  pool.sort((a,b)=>b.rate-a.rate);let bud=saved;const pick=[];pool.forEach(p=>{if(p.tm<=bud){bud-=p.tm;pick.push(p)}});
  const measured=N.T.score-lostCor+avoid,estLo=IC.sum(pick.map(p=>Math.max(0,p.lo))),estMid=IC.sum(pick.map(p=>p.ev)),estHi=IC.sum(pick.map(p=>p.hi));
  return{ok:true,k,cap,stop,pick,measured:S3.r1(measured),lo:S3.r1(measured+estLo),mid:S3.r1(measured+estMid),hi:S3.r1(measured+estHi),actual:N.T.score,savedMin:S3.r1(saved/6e4),usedMin:S3.r1((saved-bud)/6e4),lostCor:S3.r1(lostCor),avoid:S3.r1(avoid),kind:"estimated",papers:sk.papers,
   how:`Rule fixed in advance: stop any question after ${k} × your median question time (${IC.fmtMs(med)} → cap ${IC.fmtMs(cap)}). Replay of the real paper: capped questions that were CORRECT lose their marks (conservative), capped WRONG answers avoid their penalty, capped unattempted ones just save time. The saved minutes are re-invested only in unattempted, uncapped questions with positive expected marks per minute, using accuracy from your OTHER attempts (${sk.papers} paper(s); chapter, else subject) and your median time for that subject, while the saved time lasts. 'Measured' = the replay of what you actually did; 'estimated' = expected marks of the extra questions (Wilson 95% band). A range, not a promise.`}},
 timemachineTable(N){return[2,2.5,3].map(k=>{const r=S3.timemachine(N,k);return r.ok?{k,cap:r.cap,n:r.stop.length,lo:r.lo,mid:r.mid,hi:r.hi,measured:r.measured}:{k,why:r.why}})},
 /* ======================================================================== UNIVERSAL SEARCH: language layer */
 SYN:{wrong:["wrong","incorrect","mistake","mistakes","error","errors","failed","missed"],right:["right","correct"],skipped:["skipped","unattempted","unanswered","left","skip","blank"],marked:["marked","flagged","flag","review"],changed:["changed","flipped","change","switched"],slow:["slow","long","slowest","longest","time-consuming","timeconsuming"],time:["time","minutes","minute","seconds","second","speed","mins","min","sec"],chemistry:["chem","chemistry"],physics:["phy","physics","phys"],mathematics:["maths","math","mathematics"],negative:["negative","penalty","neg"],accuracy:["accuracy","acc","accurate"],marks:["marks","score","points"],retention:["retention","retain","forgetting","decay"],recall:["recall"],questions:["question","questions","qs","q"],chapters:["chapter","chapters","topic","topics"],notes:["note","notes"],flashcards:["flashcard","flashcards","card","cards"],formulas:["formula","formulas","equation","equations"],mocks:["mock","mocks","paper","papers","test","tests","attempt","attempts","exam"],analysis:["analysis","section","report","reports"],weak:["weak","weakest","worst","lowest"],mission:["mission","missions","plan","strategy","strategies","recommendation","recommendations"],replay:["replay","replays","theater","theatre","scrub","film","danger","zone","zones","clip","clips"]},
 STOP:new Set("see show me my the of in a an and for to all find open list get give what which where is are with on at please can i today todays now".split(" ")),
 _syn:null,
 synMap(){if(S3._syn)return S3._syn;const m={};for(const c in S3.SYN)S3.SYN[c].forEach(w=>m[w]=c);return S3._syn=m},
 norm:s=>String(s||"").toLowerCase().replace(/[’']s\b/g,"").replace(/[^a-z0-9\u0370-\u03ff.+\- ]+/g," ").replace(/\s+/g," ").trim(),
 ed(a,b,mx){if(Math.abs(a.length-b.length)>mx)return mx+1;const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];let lo=i;for(let j=1;j<=n;j++){const v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]==b[j-1]?0:1));c[j]=v;if(v<lo)lo=v}if(lo>mx)return mx+1;p=c}return p[n]},
 /* vocabulary built from the user's own data + app keywords (cached by data signature) */
 vocab(){const sig=S.mt.length+"|"+S.mt.map(a=>a.id).join(",").length+"|"+Object.keys(S.mv||{}).length;if(S3._v&&S3._v.sig==sig)return S3._v.set;const set=new Set(),add=t=>String(t||"").toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>=4).forEach(w=>set.add(w));
  try{IC.all().forEach(n=>n.Q.forEach(x=>{add(x.q.ch);add(x.q.tp)}))}catch(e){}try{for(const s in SYL)(SYL[s]||[]).forEach(c=>{add(c[0]);(c[1]||[]).forEach(add)})}catch(e){}
  for(const c in S3.SYN)S3.SYN[c].forEach(add);["thermodynamics","chemistry","physics","mathematics","kinematics","equilibrium","electrochemistry","calculus","integration","rotational","optics","magnetism","organic","inorganic","probability","vectors","matrices","trigonometry"].forEach(w=>set.add(w));
  S3._v={sig,set};return set},
 /* fix a typo against the vocabulary: returns {w, fixed} */
 fuzz(w){const V=S3.vocab();if(w.length<4||V.has(w)||/\d/.test(w)||S3.synMap()[w])return{w,fixed:false};const mx=w.length>=8?2:1;let best=null,bd=mx+1;V.forEach(v=>{if(v[0]!=w[0]&&Math.abs(v.length-w.length)>0&&v.length<6)return;const d=S3.ed(w,v,mx);if(d<bd){bd=d;best=v}});return best&&bd<=mx?{w:best,fixed:true,from:w}:{w,fixed:false}},
 /* ---------- intent parser ---------- */
 parse(q){const raw=S3.norm(q),tok=raw.split(" ").filter(Boolean),M=S3.synMap(),P={raw,status:[],subject:null,metrics:[],targets:[],free:[],fixes:[],verb:null,weak:false};
  if(!tok.length)return P;
  const VERBS={start:1,open:1,retest:1,go:1,run:1,begin:1,launch:1};if(VERBS[tok[0]]&&tok.length>=1&&tok.length<=4)P.verb=tok[0];
  tok.forEach(w0=>{if(S3.STOP.has(w0)&&!M[w0])return;let w=w0;const m=M[w];
   if(m){if(["wrong","right","skipped","marked","changed"].includes(m)){const map={wrong:"wrong",right:"correct",skipped:"unattempted",marked:"marked",changed:"changed"};if(!P.status.includes(map[m]))P.status.push(map[m]);return}
    if(["chemistry","physics","mathematics"].includes(m)){P.subject=m[0].toUpperCase()+m.slice(1);return}
    if(m=="slow"){P.metrics.push("slow","time");return}
    if(["time","negative","accuracy","marks","retention","recall"].includes(m)){if(!P.metrics.includes(m))P.metrics.push(m);if(m=="recall"&&!P.targets.includes("recall"))P.targets.push("recall");return}
    if(m=="weak"){P.weak=true;return}
    if(["questions","chapters","notes","flashcards","formulas","mocks","analysis","mission"].includes(m)){const t=m=="formulas"?"flashcards":m;if(!P.targets.includes(t))P.targets.push(t);return}}
   const f=S3.fuzz(w);if(f.fixed)P.fixes.push([f.from,f.w]);P.free.push(f.w)});
  if(P.targets.includes("questions")&&!P.free.length&&!P.status.length&&!P.metrics.length&&!P.subject&&!P.weak)P.all=true;
  return P},
 /* ======================================================================== INDEX */
 _ix:null,
 sig(){return[S.mt.length,S.mt.map(a=>a.ts+":"+a.score+":"+Object.keys(a.qs||{}).length).join(",").length,Object.keys(S.mv||{}).length,Object.keys(IC.store().notes||{}).length,(S.cards||[]).length,Object.keys(S3.st().star).length,Object.keys(S3.st().rev).length,(IC.store().mission&&IC.store().mission.tasks||[]).length].join("|")},
 index(){const sig=S3.sig();if(S3._ix&&S3._ix.sig==sig)return S3._ix;const T0=Date.now(),I=[],att=IC.all();
  const miss={};att.forEach(n=>n.Q.forEach(x=>{if(x.status=="wrong")miss[S3.qid(x)]=(miss[S3.qid(x)]||0)+1}));
  const chm={};try{IC.perf.chapters().forEach(r=>chm[r.k]=r)}catch(e){}
  const maxTs=Math.max(1,...att.map(n=>n.a.ts)),minTs=Math.min(...att.map(n=>n.a.ts),maxTs);
  att.forEach(n=>{const rec=maxTs==minTs?1:(n.a.ts-minTs)/(maxTs-minTs);
   I.push({type:"mock",id:"m"+n.id,aid:n.id,t:n.a.name,sub:anD(n.a.ts)+" · "+n.T.score+"/"+n.T.max+" · "+n.cond.label,text:S3.norm(n.a.name+" "+anD(n.a.ts)+" mock paper attempt exam "+n.cond.label),ts:n.a.ts,rec,score:n.T.score,max:n.T.max});
   n.Q.forEach(x=>{const ch=chm[x.cv],weak=ch&&ch.acc!=null?(100-ch.acc)/100:.5,id=S3.qid(x);
    I.push({type:"q",id:"q"+n.id+":"+x.n,aid:n.id,an:n.a.name,n:x.n,qid:id,s:x.s,ch:x.q.ch,tp:x.q.tp,status:x.status,t:x.t,marks:x.marks,max:x.max,changes:x.changes,marked:x.marked,slow:x.slow,vis:x.vis,flip:x.flip,neg:x.neg,rec,weak,missed:miss[id]||0,root:x.q.root,on:x.q.on,tid:n.a.tid,
     text:S3.norm("q"+x.n+" question "+x.s+" "+x.q.ch+" "+x.q.tp+" "+x.status+(x.status=="unattempted"?" skipped unanswered":"")+(x.marked?" marked flagged":"")+(x.changes?" changed":"")+(x.slow?" slow":""))})})});
  /* chapters */
  let pri={};try{IC.opp.priority().rows.forEach(r=>pri[r.k]=r)}catch(e){}
  Object.values(chm).forEach(r=>{const p=pri[r.k];I.push({type:"ch",id:"c"+r.k,k:r.k,s:r.s,ch:r.ch,t:r.ch,sub:r.s+" · "+(r.acc!=null?Math.round(r.acc)+"% accuracy":"no accuracy yet")+" · "+r.att+" attempted"+(p&&p.catName?" · "+p.catName.split(" · ")[0]:""),acc:r.acc,att:r.att,ret:r.retention,cat:p&&p.cat,weak:r.acc!=null?(100-r.acc)/100:.5,text:S3.norm(r.ch+" "+r.s+" chapter topic accuracy"+(r.retention!=null?" retention":""))})});
  /* analysis sections */
  const AL={theater:"replay theater film play back exam timeline scrub danger zone zones worst ten minutes clip clips share video replays",autoconf:"auto confidence behaviour sure guess overconfidence confident wrong lucky guess hesitant",leak:"marks leak report where marks went lost negative unattempted forgone",black:"black box crash report cause chain time sink investigation",par:"parallel universe luck skill simulation score range",tm:"time machine score time cap what if faster",negrisk:"negative marking risk break even simulator penalty",alloc:"time allocation minutes per question",select:"question selection optimizer which questions to attempt",pri:"priorities chapter priority ranking",rep:"repeated mistakes recurrence",flip:"answer changes right to wrong flipped",un:"unattempted skipped questions",sink:"time sinks slowest questions",replay:"decision replay timeline",cls:"mistake classification causes silly concept",dna:"mock dna fingerprint radar stamina traits compare mocks",autopsy:"mistake autopsy cause of death forgotten formula similar trap",clock:"brain clock energy curve best worst window accuracy drops"};
  AN_SECS.forEach(sec=>sec.subs.forEach(([k,nm])=>I.push({type:"an",id:"a"+sec.id+k,sec:sec.id,sub:k,t:sec.no+" · "+nm.replace(/^[A-Z] · /,""),sub2:sec.t,sub:k,text:S3.norm(sec.t+" "+nm+" "+sec.short+" analysis section "+(AL[k]||""))})));
  S3.EXTRA_AN.forEach(e=>I.push({type:"an",id:"a"+e.sec+e.sub,sec:e.sec,sub:e.sub,t:e.t,sub2:"Executive Summary",text:S3.norm(e.t+" analysis section "+e.kw)}));
  /* vault, notes, cards, recall, missions */
  Object.entries(S.mv||{}).forEach(([id,v])=>{const sn=v.snap||{};I.push({type:"mv",id:"v"+id,vid:id,t:S3.strip(sn.q||id).slice(0,110),s:sn.s,ch:sn.ch,sub:(sn.s||"")+" · "+(sn.ch||"")+" · failed "+(v.fails||1)+"×",fails:v.fails||1,rep:v.oc||0,weak:Math.min(1,(v.fails||1)/5),text:S3.norm((sn.q?S3.strip(sn.q):"")+" "+(sn.ch||"")+" "+(sn.tp||"")+" "+(v.cat||"")+" "+(v.note||"")+" mistake vault wrong")})});
  Object.entries(IC.store().notes||{}).forEach(([k,txt])=>{if(!txt)return;I.push({type:"note",id:"n"+k,key:k,t:String(txt).slice(0,90),sub:"Note · "+k.replace(/^ch:/,"chapter: "),text:S3.norm(txt+" "+k+" note")})});
  let cards=[];try{cards=cardsAll()}catch(e){}cards.forEach(c=>I.push({type:"fc",id:"f"+(c.id||c.q),t:S3.strip(c.q).slice(0,100),s:c.s,ch:c.ch,sub:c.s+" · "+c.ch+" → "+S3.strip(c.a).slice(0,40),text:S3.norm(S3.strip(c.q)+" "+S3.strip(c.a)+" "+c.ch+" "+(c.tags||[]).join(" ")+" flashcard formula")}));
  Q.forEach(x=>{if(x.gen)return;I.push({type:"rc",id:"r"+x.id,q:x,t:S3.strip(x.q).slice(0,110)||x.id,s:x.s,ch:x.ch,sub:x.s+" · "+x.ch+" · "+(x.tp||""),text:S3.norm(x.id+" "+(x.ch||"")+" "+(x.tp||"")+" "+S3.strip(x.q)+" "+(x.sum||"")+" recall formula")})});
  const ms=IC.store().mission;if(ms&&ms.tasks)ms.tasks.forEach(t=>I.push({type:"ms",id:"t"+t.id,t:t.title,sub:"Mission task · "+(t.status||"open"),text:S3.norm((t.title||"")+" mission task plan strategy")}));
  (IC.store().rec||[]).forEach(r=>I.push({type:"ms",id:"rc"+r.id,t:r.title||r.txt||"Recommendation",sub:"Recommendation",text:S3.norm((r.title||"")+" "+(r.txt||"")+" recommendation strategy")}));
  S3._ix={sig,items:I,ms:Date.now()-T0};return S3._ix},
 strip:t=>String(t==null?"":t).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim(),
 EXTRA_AN:[{sec:"sum",sub:"leak",t:"Marks Leak Report",kw:"marks leak lost where did my marks go negative unattempted"},{sec:"sum",sub:"black",t:"Black Box Crash Report",kw:"black box crash cause chain time sink"},{sec:"sum",sub:"par",t:"Parallel Universe Score",kw:"parallel universe luck skill simulation lucky unlucky"},{sec:"sum",sub:"tm",t:"Time Machine Score",kw:"time machine cap time management faster what if"}],
 TYPES:{q:"Questions",ch:"Chapters",an:"Analysis",mock:"Mocks",note:"Notes",mv:"Mistakes",fc:"Flashcards",rc:"Recall",ms:"Plan"},
 TORDER:["q","ch","an","mock","mv","note","fc","rc","ms"],
 /* ======================================================================== SEARCH */
 search(q,ctx){const T0=performance.now(),P=S3.parse(q),ix=S3.index(),out={P,groups:[],total:0,ms:0,empty:!P.raw};if(!P.raw)return out;
  const ctxAid=ctx&&ctx.aid;let types=P.targets.length?P.targets.slice():null;
  const hasFilter=P.status.length||P.metrics.length||P.subject||P.weak;
  if(!types){if(P.status.length||P.metrics.some(m=>["time","slow"].includes(m)))types=["questions"];else if(P.weak||P.metrics.some(m=>["accuracy","retention"].includes(m)))types=["chapters"];}
  const tmap={questions:["q"],chapters:["ch"],notes:["note"],flashcards:["fc","rc"],mocks:["mock"],analysis:["an"],mission:["ms"],recall:["rc","fc"]};
  let allow=null;if(types){allow=new Set();types.forEach(t=>(tmap[t]||[]).forEach(x=>allow.add(x)));if(P.status.includes("wrong")&&!P.targets.length)allow.add("mv")}
  if(P.metrics.includes("negative")&&!allow)allow=new Set(["an","q"]);
  const words=P.free,cands=[];
  const wm=(w,t)=>{if(t.indexOf(" "+w)>=0||t.startsWith(w)){const re=t.indexOf(" "+w+" ")>=0||t.startsWith(w+" ")||t.endsWith(" "+w);return re?3:2}return t.indexOf(w)>=0?1:0};
  for(const it of ix.items){if(allow&&!allow.has(it.type))continue;
   if(it.type=="q"){
    if(P.status.length){let ok=false;for(const s of P.status){if(s=="wrong"&&it.status=="wrong"||s=="correct"&&it.status=="correct"||s=="unattempted"&&it.status=="unattempted"||s=="marked"&&it.marked||s=="changed"&&it.changes>0)ok=true}if(!ok)continue}
    if(P.metrics.includes("slow")&&!it.slow)continue;
    if(P.metrics.includes("time")&&!(it.t>0))continue;
    if(P.metrics.includes("negative")&&!(it.neg<0))continue}
   if(P.subject&&it.s&&it.s!=P.subject)continue;if(P.subject&&!it.s&&it.type!="mock"&&it.type!="an"&&it.type!="ms"&&it.type!="note")continue;
   let tx=0,ok=true;for(const w of words){const v=wm(w,it.text);if(!v){ok=false;break}tx+=v}if(!ok)continue;
   if(!words.length&&!hasFilter&&!P.all&&!P.targets.length&&!P.verb)continue;
   if(P.verb&&!words.length&&!hasFilter&&it.type!="ms"&&!P.targets.length)continue;
   const norm=words.length?tx/(3*words.length):0;let rank=norm*10+(hasFilter?5:0);
   if(it.aid&&ctxAid&&it.aid==ctxAid)rank+=50;
   if(it.rec!=null)rank+=it.rec*5;
   if(it.type=="q")rank+=Math.min(5,it.missed*1.5)+(it.weak||0)*5;
   if(it.type=="ch"&&P.weak){if(it.acc==null||it.att<3)continue;rank+=(it.weak||0)*30}
   if(it.type=="ch"||it.type=="mv")rank+=(it.weak||0)*5;
   if(it.type=="an"&&ctxAid)rank+=3;
   cands.push({it,rank,tx})}
  /* intent-specific ordering */
  const qs=cands.filter(c=>c.it.type=="q");
  if(P.status.includes("wrong")&&qs.length){const wc={};qs.forEach(c=>{const k=c.it.s+"|"+c.it.ch;wc[k]=(wc[k]||0)+1});const mx=Math.max(...Object.values(wc));qs.forEach(c=>{c.rank+=wc[c.it.s+"|"+c.it.ch]/mx*20})}
  const tmax=Math.max(1,...qs.map(c=>c.it.t));
  if(P.metrics.includes("time")||P.metrics.includes("slow"))qs.forEach(c=>{c.rank=(ctxAid&&c.it.aid==ctxAid?1e5:0)+c.it.t});
  const by={};cands.forEach(c=>(by[c.it.type]=by[c.it.type]||[]).push(c));
  S3.TORDER.forEach(t=>{const L=by[t];if(!L||!L.length)return;L.sort((a,b)=>b.rank-a.rank||(b.it.rec||0)-(a.it.rec||0));out.groups.push({type:t,name:S3.TYPES[t],items:L.map(c=>({...c.it,rank:Math.round(c.rank*10)/10,tmax})),count:L.length});out.total+=L.length});
  /* the group holding the best-ranked item goes first, except the open paper's questions always lead */
  out.groups.sort((a,b)=>(b.items[0].rank-a.items[0].rank)||(S3.TORDER.indexOf(a.type)-S3.TORDER.indexOf(b.type)));
  out.ms=Math.round(performance.now()-T0);return out},
 /* "why this result" chip text */
 why(it,P){const a=[];if(it.type=="q"){a.push(it.status);if(it.s)a.push(it.s);if(it.t>0)a.push(IC.fmtMs(it.t));if(it.changes)a.push("changed "+it.changes+"×");if(it.marked)a.push("marked");if(it.missed>1)a.push("missed "+it.missed+"×")}else if(it.type=="ch"){if(it.acc!=null)a.push(Math.round(it.acc)+"%");if(it.cat)a.push(it.cat)}else if(it.type=="mv"){a.push("failed "+it.fails+"×");if(it.rep)a.push("repeat "+it.rep)}return a.join(" · ")}
};
