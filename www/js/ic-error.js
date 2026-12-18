/* js/ic-error.js — structured error taxonomy + Mistake Intelligence (spec §6).
   Everything the app infers from timing/answer patterns is labelled PROBABLE; only the student's own confirmation is "confirmed".
   The legacy Mistake Vault (S.mv, MCATS) is preserved untouched; finer classification lives in S.ic.conf and is mapped back to the old category when one exists. */
IC.err={
 TAX:{
  knowledge:{n:"Knowledge errors",subs:{concept_gap:"Concept gap",def_forgotten:"Definition forgotten",formula_forgotten:"Formula forgotten",condition_forgotten:"Condition forgotten",exception_forgotten:"Exception forgotten",fact_forgotten:"Fact / property forgotten"}},
  application:{n:"Application errors",subs:{wrong_method:"Wrong method selected",wrong_equation:"Incorrect equation selection",misapplication:"Concept misapplication",wrong_assumption:"Wrong assumption",incomplete_approach:"Incomplete solution approach"}},
  execution:{n:"Execution errors",subs:{calculation:"Calculation",sign:"Sign",unit:"Unit",algebra:"Algebra",arithmetic:"Arithmetic",substitution:"Substitution",answer_entry:"Answer entry",silly:"Silly slip (unspecified)"}},
  reading:{n:"Reading errors",subs:{misinterpretation:"Misinterpretation",missed_condition:"Missed condition",misread_value:"Misread numerical value",option_confusion:"Option confusion",incomplete_read:"Incomplete question reading"}},
  decision:{n:"Decision errors",subs:{premature_attempt:"Premature attempt",unnecessary_change:"Unnecessary answer change",poor_skip:"Poor skipping decision",over_investment:"Over-investment in one question",unproductive_revisit:"Unproductive revisiting"}},
  time:{n:"Time errors",subs:{time_sink:"Time sink",late_access:"Late access to questions",insufficient_review:"Insufficient review",poor_allocation:"Poor subject allocation",incomplete_final_pass:"Incomplete final pass",time_pressure:"Time pressure"}}},
 /* legacy Mistake-Vault categories -> new taxonomy (so one confirmation updates both systems consistently) */
 FROM_OLD:{formula:["knowledge","formula_forgotten"],concept:["knowledge","concept_gap"],exception:["knowledge","exception_forgotten"],silly:["execution","silly"],calc:["execution","calculation"],reagent:["application","wrong_method"],confused:["application","misapplication"],time:["time","time_pressure"]},
 TO_OLD:{formula_forgotten:"formula",concept_gap:"concept",exception_forgotten:"exception",silly:"silly",calculation:"calc",wrong_method:"reagent",misapplication:"confused",time_pressure:"time",time_sink:"time"},
 subName(c,s){const t=IC.err.TAX[c];return t?(t.subs[s]||t.n):"Unclassified"},
 /* rule-based, deterministic, always "probable". rel = reliability of the RULE (low/medium/high), not a statistical probability. */
 classify(x,ctx){if(x.status=="correct"||x.q.noans)return null;ctx=ctx||{};const med=ctx.med||0,R=(rule,cat,sub,rel,why,kind)=>({rule,cat,sub,rel,why,kind:kind||"inferred"});
  if(x.status=="unattempted"){
   if(!x.vis){return(ctx.alloc&&ctx.used>=ctx.alloc*.97)?R("E1a","time","late_access","medium","The question was never opened and the exam clock ran out."):R("E1b","time","incomplete_final_pass","medium","The question was never opened although you submitted with time left.")}
   if(x.t<15000)return R("E2","decision","poor_skip","low","Left after under 15 s without an answer.");
   if(x.t>=Math.max(2*med,100000))return R("E3","decision","over_investment","medium","You spent "+IC.fmtMs(x.t)+" (≥ 2× your median) and still did not commit an answer.");
   return R("E4","decision","poor_skip","low","Visited, no answer committed.")}
  const a=parseFloat(x.ans),c=parseFloat(x.q.a);
  if(x.ty=="num"&&isFinite(a)&&isFinite(c)&&c!==0){
   if(a===-c)return R("E5","execution","sign","medium","Your value is exactly the negative of the key.");
   const r=Math.abs(a/c);if([10,100,1000,1e6,.1,.01,.001,1e-6].some(k=>Math.abs(r/k-1)<.001))return R("E6","execution","unit","medium","Your value is a power-of-ten multiple of the key.");
   if(Math.abs(a-c)/Math.abs(c)<=.1)return R("E7","execution","calculation","medium","Within 10% of the key — the method was probably right.")}
  if(x.flip=="rw")return R("E8","decision","unnecessary_change","high","Your first saved answer was correct and you changed it (recorded answer history).","measured");
  if(x.t<15000)return R("E9","decision","premature_attempt","low","Answered wrongly in under 15 s — possibly unread or guessed (timing alone cannot prove it).");
  if(x.slow)return R("E10","time","time_sink","medium","Spent "+IC.fmtMs(x.t)+" (≥ "+IC.fmtMs(ctx.slowThr||0)+") without scoring.");
  if(ctx.end&&x.fv!=null&&x.fv>ctx.end*.85)return R("E11","time","late_access","medium","First opened in the last 15% of the exam.");
  if(x.v>=4&&x.changes>=2)return R("E12","decision","unproductive_revisit","low",x.v+" visits and "+x.changes+" answer changes ended wrong.");
  return null},
 /* confirmed classification (student) */
 conf(id){return IC.store().conf[id]||null},
 confirm(id,cat,sub,qref){const c=IC.store().conf;c[id]={cat,sub,ts:Date.now(),by:"student"};const old=IC.err.TO_OLD[sub];
  if(!S.mv[id]&&qref){const ps=mtPseudo(qref.root,qref.on);if(ps)vaultFail(ps,"",1)}                /* make sure the Vault has it (existing behaviour) */
  if(S.mv[id]&&old)S.mv[id].cat=old;IC.bust();save()},
 clear(id){delete IC.store().conf[id];IC.bust();save()},
 /* the class used for statistics: confirmed beats probable */
 effective(id,x){const c=IC.err.conf(id);if(c)return{cat:c.cat,sub:c.sub,kind:"confirmed",rel:"high",why:"Confirmed by you."};const p=x&&x.cat6;return p?{cat:p.cat,sub:p.sub,kind:p.kind,rel:p.rel,why:p.why,rule:p.rule}:null},
 /* one record per paper question that was ever missed, built from every attempt (derived, never stored) */
 records(){const k="rec|"+IC.all().map(n=>n.key).join(";")+"|"+Object.keys(IC.store().conf).length,c=IC.cache.get("__rec");if(c&&c.k==k)return c.v;
  const by=new Map();IC.all().forEach(N=>N.Q.forEach(x=>{if(x.q.noans)return;const id="MT:"+x.q.root+":"+x.q.on,h=by.get(id)||{id,s:x.s,ch:x.q.ch||"—",tp:x.q.tp||"—",root:x.q.root,on:x.q.on,ty:x.ty,seq:[]};h.seq.push({aid:N.id,ts:N.a.ts,status:x.status,t:x.t,cond:N.cond.kind,cat6:x.cat6,mk:x.marks,max:x.max,fam:x.familiar});by.set(id,h)}));
  const out=[];by.forEach(h=>{const bad=h.seq.filter(z=>z.status!="correct");if(!bad.length)return;const first=bad[0],lastBad=bad[bad.length-1],last=h.seq[h.seq.length-1];
   const iFirst=h.seq.indexOf(first),after=h.seq.slice(iFirst+1),fixAt=after.find(z=>z.status=="correct");
   let status="open",reopened=0,seenFix=false;h.seq.forEach((z,i)=>{if(i<=iFirst)return;if(z.status=="correct")seenFix=true;else if(seenFix){reopened++;seenFix=false}});
   if(last.status=="correct")status=h.seq.slice(-2).every(z=>z.status=="correct")?"stable":"corrected";else status=reopened?"reopened":"open";
   const retests=h.seq.filter(z=>z.cond=="retest"),eff=IC.err.effective(h.id,{cat6:lastBad.cat6}),cf=IC.err.conf(h.id),wrongN=bad.length;
   out.push({...h,wrongN,attN:h.seq.length,firstTs:first.ts,lastTs:lastBad.ts,status,reopened,
    daysToFix:fixAt?Math.max(0,Math.round((fixAt.ts-first.ts)/864e5)):null,
    retestN:retests.length,retestLast:retests.length?retests[retests.length-1].status:null,
    cat6:eff,confirmed:!!cf,recurring:wrongN>=2,lost:IC.sum(bad.map(z=>z.max-z.mk)),mem:S.mem[h.id]||null,vault:S.mv[h.id]||null,note:(IC.store().notes[h.id]||"")})});
  out.sort((a,b)=>b.wrongN-a.wrongN||b.lastTs-a.lastTs);IC.cache.set("__rec",{k,v:out});return out},
 /* aggregate indices (spec §6 "Add:") */
 summary(){const R=IC.err.records(),evt=R.reduce((s,r)=>s+r.wrongN,0),rep=R.reduce((s,r)=>s+Math.max(0,r.wrongN-1),0),
   everWrongThenRetested=R.filter(r=>r.seq.length>1&&r.seq.slice(1).some(z=>true)),
   corrected=R.filter(r=>r.status=="corrected"||r.status=="stable"),opened=R.filter(r=>r.seq.length>1),
   ttc=R.map(r=>r.daysToFix).filter(v=>v!=null);
  /* clusters: same chapter AND same effective category */
  const cl={};R.forEach(r=>{if(!r.cat6)return;const k=r.s+"|"+r.ch+"|"+r.cat6.cat+"/"+r.cat6.sub;(cl[k]=cl[k]||{k,s:r.s,ch:r.ch,cat:r.cat6.cat,sub:r.cat6.sub,ids:[],lost:0}).ids.push(r.id);cl[k].lost+=r.lost});
  /* similar-question failure: different questions, same topic, both missed */
  const tp={};R.forEach(r=>{if(r.tp=="—")return;const k=r.s+"|"+r.ch+"|"+r.tp;(tp[k]=tp[k]||{k,s:r.s,ch:r.ch,tp:r.tp,ids:[]}).ids.push(r.id)});
  return{n:R.length,events:evt,repeatEvents:rep,
   mri:evt?rep/evt:null,                                                                       /* Mistake Recurrence Index */
   csr:opened.length?corrected.length/opened.length:null,csrN:opened.length,                    /* Correction Success Rate (only questions attempted ≥ 2×) */
   ttcMedian:IC.median(ttc),ttcN:ttc.length,
   reopened:R.filter(r=>r.reopened>0),open:R.filter(r=>r.status=="open"||r.status=="reopened"),
   clusters:Object.values(cl).filter(c=>c.ids.length>=2).sort((a,b)=>b.ids.length-a.ids.length||b.lost-a.lost),
   similar:Object.values(tp).filter(t=>t.ids.length>=2).sort((a,b)=>b.ids.length-a.ids.length)}},
 /* root-cause view across exams: which effective categories lose the most marks */
 rootCause(N){const R=IC.err.records(),m={};R.forEach(r=>{if(!r.cat6)return;const k=r.cat6.cat;const o=m[k]=m[k]||{cat:k,n:0,lost:0,conf:0,subs:{}};o.n++;o.lost+=r.lost;if(r.confirmed)o.conf++;const s=r.cat6.sub;o.subs[s]=(o.subs[s]||0)+1});
  const un=R.filter(r=>!r.cat6).length;return{cats:Object.values(m).sort((a,b)=>b.lost-a.lost),unclassified:un,total:R.length}}
};
