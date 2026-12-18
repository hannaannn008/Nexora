/* synthetic-attempt generator for tests (runs inside the app page). Deterministic per seed. */
window.FX=(function(){
 function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 function make(o){o=o||{};const r=rng(o.seed||1),tid=o.tid||BUILTIN_MOCKS[0].id,d=mtGet(tid),skill=o.skill||{Physics:.55,Chemistry:.65,Mathematics:.5},ord=d.subjects.flatMap(s=>d.questions.filter(q=>q.s==s).sort((a,b)=>a.n-b.n));
  const alloc=d.duration*6e4,qs={},log=[];let clk=0,score=0,cor=0,inc=0,un=0,act=0;const skipP=o.skip==null?.12:o.skip,pace=o.pace||1,rev=o.revisit==null?.25:o.revisit,pend=[];
  const mk=(n)=>qs[n]||(qs[n]={vis:1,ans:null,mk:0,t:0,v:0,hist:[],vs:[],cv:0,fa:null,ar:0,ev:[]});
  const visit=(q,dur,commit)=>{const x=mk(q.n);x.v++;x.t+=dur;x.vs.push(dur);log.push([clk,q.n]);x.ev.push([clk,"v",0]);clk+=dur;act+=dur;if(commit)commit(x,clk)};
  const ansFor=(q,ok)=>q.ty=="num"?(ok?q.a:q.a+(r()<.5?7:-q.a*2)):(ok?+q.a:((+q.a)%4)+1);
  ord.forEach(q=>{if(clk>=alloc*(o.fill||.97))return;const p=(skill[q.s]||.5)*(o.famBoost&&o.fam&&o.fam.has(q.n)?1.35:1),base=(q.ty=="num"?170:105)*1000*pace,dur=Math.max(8000,base*(.35+r()*1.5));
   if(r()<skipP){visit(q,Math.min(dur,25000)*(.4+r()*.5),null);if(r()<rev)pend.push(q);return}
   const ok=r()<Math.min(.97,p),a1=ansFor(q,ok);
   visit(q,dur,(x,t)=>{x.ans=a1;x.fa=x.t;x.hist.push({t,v:a1});if(r()<.2){x.mk=1;x.ev.push([t,"m",0])}})});
  /* second pass over skipped questions */
  pend.forEach(q=>{if(clk>=alloc*.98)return;const x=mk(q.n),ok=r()<(skill[q.s]||.5)*.9,dur=60000*(.5+r()*1.5);visit(q,dur,(x,t)=>{if(r()<.7){const a=ansFor(q,ok);x.ans=a;x.fa=x.t;x.hist.push({t,v:a})}})});
  /* some answer changes (second visit) */
  ord.filter(q=>qs[q.n]&&qs[q.n].ans!=null&&r()<(o.change==null?.08:o.change)).forEach(q=>{if(clk>=alloc*.99)return;const x=qs[q.n],was=mtCorrect(q,x.ans),ok=r()<.5,a=ansFor(q,ok);visit(q,20000,(x,t)=>{x.ans=a;x.ar=1;x.hist.push({t,v:a})})});
  ord.forEach(q=>{const x=qs[q.n];if(!x)return;x.cv=0;const c=x.ans!=null?mtCorrect(q,x.ans):null;score+=mtMarks(d,q,c);if(c==null)un++;else c?cor++:inc++});
  const used=Math.min(alloc,Math.round(clk)),ts=o.ts||(Date.now()-(o.daysAgo||0)*864e5),id=o.id||("A"+ts+"x"+(o.seed||1));
  const att={id,tid,name:d.name,ts,start:ts-used,mode:o.mode||"exam",alloc,used,auto:false,active:act,bg:o.bg||0,qs,log,score,max:mtMax(d),cor,inc,un,att:cor+inc};
  if(o.pauses){att.pauses=o.pauses;att.pc=o.pauses.length;att.pt=o.pauses.reduce((s,p)=>s+p.d,0)}return att}
 function seedAttempts(list){S.mt=list.map(make);S.mt.sort((a,b)=>a.ts-b.ts);IC.bust();save();return S.mt.length}
 return{make,seedAttempts,rng}})();
