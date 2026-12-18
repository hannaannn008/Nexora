/* js/s4-engines.js - Stage 4 engines. Module 1 (B2): AUTO-CONFIDENCE FROM BEHAVIOUR.
   Idea (from the idea list): the student never taps a confidence button. The app infers how sure the student probably was
   from what the exam recorder already measured: active time on the question, answer changes, mark-for-review, cleared answers
   and revisits.  fast + unchanged = probably sure;  long + changed = probable guess.
   HONESTY (master rules 5, 6, 8): every tier is INFERRED (rule-based) and called "probable". Timing is active time with the app
   visible, not thinking time. Nothing here is proof of guessing or of confidence. Small samples -> "insufficient data".
   Read-only: this file never modifies any stored attempt. */
const S4={
 VER:"1.0.0",
 /* every threshold is printed on screen ("How was this calculated?") - there are no hidden weights */
 AC:{FAST:1.0,LONG:1.5,REVISIT:3,MINANS:10,MINREF:5},
 TIERS:[
  {k:"sure",   sym:"●", name:"Probably sure",   short:"Sure",    why:"answered at or below your typical time, never changed, not flagged"},
  {k:"steady", sym:"◐", name:"Unclear",         short:"Unclear", why:"somewhat slower than typical, but no other hesitation signal"},
  {k:"hesitant",sym:"◔",name:"Hesitant",        short:"Hesitant",why:"exactly one hesitation signal (long, changed, flagged or revisited)"},
  {k:"guess",  sym:"○", name:"Probable guess",  short:"Guess",   why:"two or more hesitation signals (for example long and changed)"}
 ],
 tier(k){return S4.TIERS.find(t=>t.k==k)},
 /* reference time for one question: median active time of ANSWERED questions in the same subject (>=5), else of the whole paper (>=5) */
 _refs(N){const C=S4.AC,ans=N.Q.filter(x=>x.has&&x.t>0),all=IC.median(ans.map(x=>x.t)),by={};
  N.Q.map(x=>x.s).filter((s,i,a)=>a.indexOf(s)==i).forEach(s=>{const l=ans.filter(x=>x.s==s).map(x=>x.t);by[s]=l.length>=C.MINREF?{ms:IC.median(l),src:"subject",n:l.length}:(ans.length>=C.MINREF?{ms:all,src:"paper",n:ans.length}:null)});return by},
 /* one question -> {tier, signals[], ratio} or null when it was not answered or has no recorded time */
 one(x,ref){const C=S4.AC;if(!x.has)return null;if(!(x.t>0)||!ref||!(ref.ms>0))return{tier:null,why:"no recorded time",signals:[],ratio:null};
  const r=x.t/ref.ms,sig=[];
  if(r>C.LONG)sig.push({k:"long",txt:"took "+(Math.round(r*10)/10)+"× the typical time"});
  if(x.changes>=1)sig.push({k:"changed",txt:"answer changed "+x.changes+"×"});
  const everMarked=x.marked||(x.ev||[]).some(e=>e[1]=="m"),cleared=(x.hist||[]).some(h=>h.v==null);
  if(everMarked||cleared)sig.push({k:"flag",txt:everMarked&&cleared?"marked for review and cleared once":everMarked?"marked for review":"answer was cleared once"});
  if(x.v>=C.REVISIT)sig.push({k:"revisit",txt:"opened "+x.v+" times"});
  const n=sig.length,tier=n>=2?"guess":n==1?"hesitant":r<=C.FAST?"sure":"steady";
  return{tier,signals:sig,ratio:r,refSrc:ref.src}},
 /* whole paper. Cached on the normalised attempt (N is itself cached by the IC and rebuilt when data changes). */
 autoconf(N){if(N._s4)return N._s4;const C=S4.AC,out={ok:false,why:"",rows:[],tot:{}};
  try{
   const ans=N.Q.filter(x=>x.has),timed=ans.filter(x=>x.t>0);
   if(ans.length<C.MINANS){out.why="Only "+ans.length+" answered question(s) in this paper. Auto-confidence needs at least "+C.MINANS+" answered questions, so no conclusion is drawn (insufficient data).";return N._s4=out}
   if(timed.length<ans.length*.6){out.why="Active time was recorded for only "+timed.length+" of "+ans.length+" answered questions, so behaviour cannot be read reliably (insufficient data).";return N._s4=out}
   if(timed.length<C.MINREF){out.why="Fewer than "+C.MINREF+" answered questions have a recorded time (insufficient data).";return N._s4=out}
   const refs=S4._refs(N),per=[];
   N.Q.forEach(x=>{const o=S4.one(x,refs[x.s]);if(o&&o.tier)per.push({x,o})});
   const rows=S4.TIERS.map(t=>{const l=per.filter(p=>p.o.tier==t.k),cor=l.filter(p=>p.x.status=="correct").length,wr=l.length-cor;
    return{...t,n:l.length,cor,wr,acc:l.length?cor/l.length*100:null,marks:IC.sum(l.map(p=>p.x.marks)),lost:IC.sum(l.filter(p=>p.x.status=="wrong").map(p=>p.x.max-p.x.marks)),q:l.map(p=>p.x.n),lvl:IC.lvl(l.length)}});
   const conf=per.filter(p=>p.o.tier=="sure"&&p.x.status=="wrong").map(p=>({n:p.x.n,s:p.x.s,ch:p.x.q.ch||"—",t:p.x.t,ratio:p.o.ratio,lost:p.x.max-p.x.marks,marks:p.x.marks})).sort((a,b)=>b.lost-a.lost||a.n-b.n),
    lucky=per.filter(p=>p.o.tier=="guess"&&p.x.status=="correct").map(p=>({n:p.x.n,s:p.x.s,ch:p.x.q.ch||"—",t:p.x.t,ratio:p.o.ratio,marks:p.x.marks,sig:p.o.signals.map(z=>z.txt)})).sort((a,b)=>b.marks-a.marks||a.n-b.n);
   const sure=rows[0],soft=per.filter(p=>p.o.tier=="hesitant"||p.o.tier=="guess"),softCor=soft.filter(p=>p.x.status=="correct").length;
   const pred=sure.n>=C.MINREF&&soft.length>=C.MINREF?{sureAcc:sure.acc,softAcc:softCor/soft.length*100,sureN:sure.n,softN:soft.length,gap:sure.acc-softCor/soft.length*100}:null;
   const bySub=N.Q.map(x=>x.s).filter((s,i,a)=>a.indexOf(s)==i).map(s=>{const l=per.filter(p=>p.x.s==s);return{k:s,n:l.length,sure:l.filter(p=>p.o.tier=="sure").length,sureWrong:l.filter(p=>p.o.tier=="sure"&&p.x.status=="wrong").length,guess:l.filter(p=>p.o.tier=="guess").length,guessRight:l.filter(p=>p.o.tier=="guess"&&p.x.status=="correct").length,acc:l.length?l.filter(p=>p.x.status=="correct").length/l.length*100:null,ref:refs[s]?refs[s].src:null,refMs:refs[s]?refs[s].ms:null}});
   Object.assign(out,{ok:true,rows,conf,lucky,pred,bySub,n:per.length,answered:ans.length,confLost:IC.sum(conf.map(c=>c.lost)),luckyMarks:IC.sum(lucky.map(c=>c.marks)),per:Object.fromEntries(per.map(p=>[p.x.n,p.o]))});
  }catch(e){out.ok=false;out.why="Auto-confidence could not be computed: "+e.message;IC.logIssue("autoconf: "+e.message)}
  return N._s4=out},
 /* the same tiers summed over every paper taken under the same exam condition as this one (never mixes full / part / practice / retest) */
 all(N){const same=IC.strictFilter(IC.all()).filter(n=>n.cond.kind==N.cond.kind),acc=S4.TIERS.map(t=>({...t,n:0,cor:0})),papers=[];
  same.forEach(n=>{const r=S4.autoconf(n);if(!r.ok)return;papers.push(n.a.name);r.rows.forEach((t,i)=>{acc[i].n+=t.n;acc[i].cor+=t.cor})});
  acc.forEach(t=>{t.acc=t.n?t.cor/t.n*100:null;t.lvl=IC.lvl(t.n)});
  return{kind:N.cond.kind,label:IC.CONDN[N.cond.kind]||N.cond.kind,papers:papers.length,rows:acc,total:IC.sum(acc.map(t=>t.n))}},
 /* open one question in the existing enlarged viewer (qp-ui.js). The viewer's own filter is reset so Next/Previous walks the whole paper. */
 /* one extra line in the enlarged question viewer: the behaviour signal for that question (inferred) */
 line(aid,n){try{const a=S.mt.find(z=>z.id==aid),N=a&&IC.norm(a),R=N&&S4.autoconf(N),o=R&&R.ok&&R.per[n];if(!o)return"";const t=S4.tier(o.tier);
  return`<div class="qv-row"><span>Behaviour signal</span><b>${t.sym} ${t.name}${o.signals.length?" · "+esc(o.signals.map(z=>z.txt).join("; ")):o.ratio!=null?" · "+(Math.round(o.ratio*10)/10)+"× typical time":""}</b></div><div class="sub" style="font-size:11.5px">Inferred from timing and answer changes (probable, not proof).</div>`}catch(e){return""}},
 openQ(n){try{QP.f="all";QP.s="all";QPo(n)}catch(e){console.error(e)}}
};
