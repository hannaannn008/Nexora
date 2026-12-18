/* js/s4-autopsy.js - Stage 4 module 4 (B7): MISTAKE AUTOPSY (engine). Tap a missed question -> cause of death, forgotten-formula link to Recall, similar-trap warning.
   HONESTY (master rules 5, 6, 8):
     - "What happened" facts are MEASURED (marks lost, active time, visits, answer changes, first-saved-answer-was-right).
     - "Cause of death" is the app's EXISTING rule-based classification (IC.err.effective: confirmed by you beats the probable rule). It is always "probable"
       unless you confirmed it, and it says which rule fired. No new classifier is invented here (one central engine, master rule 9).
     - The Recall link is by SAME SUBJECT + SAME CHAPTER NAME (topic match ranks first). That is an association, not proof that a formula was needed.
       The recall numbers shown for those items (times recalled, correct, last seen, retention) are measured from your recall history as it stands today.
     - The similar-trap warning counts OTHER questions you also missed with the same cause in the same chapter. Fewer than 5 distinct missed questions in total
       -> "insufficient history", no warning is claimed.
   Read-only: never modifies attempts, vault, recall history or confirmations. */
const S4A={
 VER:"1.0.0",
 C:{RECALL:3,PEERS:5,MINHIST:5},
 ADV:{formula_forgotten:"Re-learn the formula in Recall, then redo this question without looking.",concept_gap:"Re-read the concept, then redo this question and one similar one.",exception_forgotten:"Write the exception next to the rule in your notes, then redo this question.",
  sign:"Add a last-step sign check to your routine (units and direction of every vector).",unit:"Write units on every line of the working and convert before you substitute.",calculation:"The method was probably right: redo it slowly and check the arithmetic once at the end.",
  unnecessary_change:"Your first saved answer was right. Next time change an answer only when you can name the specific error.",premature_attempt:"Read the full question and every option once before committing.",
  time_sink:"Set a skip limit for one question and come back in the second pass.",late_access:"Do a quick first pass so no question is opened for the first time in the last 15%.",
  poor_skip:"Give a skipped question at least a quick read before leaving it.",over_investment:"Decide at the half-way point of your typical time whether to move on.",unproductive_revisit:"If two visits did not help, mark it and move on."},
 nz:t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(),
 strip:t=>String(t||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim(),
 /* every missed question of the paper, costliest first. un=true also lists unattempted ones. */
 list(N,un){return N.Q.filter(x=>!x.q.noans&&(x.status=="wrong"||(un&&x.status=="unattempted"))).map(x=>{const e=IC.err.effective(anQid(x),x);return{n:x.n,s:x.s,ch:x.q.ch||"—",st:x.status,lost:x.max-x.marks,cause:e?IC.err.subName(e.cat,e.sub):null,kind:e?e.kind:null}}).sort((a,b)=>b.lost-a.lost||a.n-b.n)},
 /* the other attempts of the same paper question (listed with their exam condition, never averaged across conditions) */
 same(N,x){const id=anQid(x),out=[];IC.all().forEach(M=>{if(M.id==N.id)return;const y=M.Q.find(z=>anQid(z)==id);if(y&&!y.q.noans)out.push({name:M.a.name,ts:M.a.ts,cond:IC.CONDN[M.cond.kind]||M.cond.kind,st:y.status})});return out},
 recall(x){const s=S4A.nz(x.s),c=S4A.nz(x.q.ch),tp=S4A.nz(x.q.tp);
  if(!c||c=="—")return{ok:false,why:"This question has no chapter name, so it cannot be linked to Recall."};
  const bank=Q.filter(q=>S4A.nz(q.s)==s&&S4A.nz(q.ch)==c);
  if(!bank.length)return{ok:false,why:"No recall item has the same subject and chapter name ("+x.s+" · "+(x.q.ch||"—")+"), so there is nothing to link."};
  const rows=bank.map(q=>{const m=mem(q.id);return{id:q.id,txt:S4A.strip(q.q).slice(0,100),topic:S4A.nz(q.tp)==tp&&tp!=="",att:m.att||0,cor:m.cor||0,acc:m.att?m.cor/m.att*100:null,last:m.last||null,ret:m.last?Math.round(ret(q.id)*100):null}});
  rows.sort((a,b)=>(b.topic-a.topic)||((a.acc==null?101:a.acc)-(b.acc==null?101:b.acc))||a.id.localeCompare(b.id));
  const tried=rows.filter(r=>r.att>0),agg=tried.length?tried.reduce((t,r)=>t+r.cor,0)/tried.reduce((t,r)=>t+r.att,0)*100:null;
  return{ok:true,n:bank.length,tried:tried.length,never:bank.length-tried.length,agg,topicN:rows.filter(r=>r.topic).length,top:rows.slice(0,S4A.C.RECALL)}},
 traps(N,x,cause){const id=anQid(x),seen=new Map();
  IC.all().forEach(M=>M.Q.forEach(y=>{if(y.status=="correct"||y.q.noans)return;const i2=anQid(y);if(i2==id)return;const e=IC.err.effective(i2,y);
   const o={id:i2,sub:e?e.sub:null,cv:y.cv,n:y.n,paper:M.a.name,ts:M.a.ts,ch:y.q.ch||"—"};const p=seen.get(i2);if(!p||M.a.ts>p.ts)seen.set(i2,o)}));
  const all=[...seen.values()],total=all.length+1;
  if(total<S4A.C.MINHIST)return{level:"insufficient",total,why:"Only "+total+" distinct missed question(s) are on record, so a repeat pattern cannot be judged (insufficient data)."};
  if(!cause)return{level:"none",total,why:"No cause is on record for this miss, so similar traps cannot be matched."};
  const sub=all.filter(o=>o.sub==cause.sub),ch=sub.filter(o=>o.cv==x.cv);
  const level=ch.length>=2?"repeat":ch.length==1?"seen":sub.length>=S4A.C.PEERS?"common":"none";
  return{level,total,subN:sub.length,ch:ch.slice(0,5),chN:ch.length}},
 one(N,n){N._s4a=N._s4a||{};if(N._s4a[n])return N._s4a[n];const x=N.Q.find(z=>z.n==n);if(!x||x.status=="correct"||x.q.noans)return null;
  const o={n,s:x.s,ch:x.q.ch||"—",tp:x.q.tp||"—",st:x.status,lost:x.max-x.marks,facts:[],cause:null,same:[],recall:null,traps:null,advice:null};
  try{
   const med=N.A&&N.A.med;o.facts.push({k:"lost",txt:"Marks lost: "+(Math.round((x.max-x.marks)*100)/100)+(x.status=="wrong"?" (the question's marks plus its negative penalty)":" (unattempted)")});
   o.facts.push({k:"time",txt:"Active time: "+IC.fmtMs(x.t)+(med>0&&x.t>0?" ("+(Math.round(x.t/med*10)/10)+"× your median)":"")});
   o.facts.push({k:"visits",txt:"Opened "+x.v+" time"+(x.v==1?"":"s")+(x.changes?" · answer changed "+x.changes+"×":"")+(x.marked?" · marked for review":"")});
   if(x.flip=="rw")o.facts.push({k:"flip",txt:"Your first saved answer was RIGHT; you changed it to a wrong one (recorded answer history)."});
   const e=IC.err.effective(anQid(x),x);
   if(e)o.cause={cat:e.cat,sub:e.sub,name:IC.err.subName(e.cat,e.sub),group:(IC.err.TAX[e.cat]||{}).n||e.cat,kind:e.kind,rel:e.rel,why:e.why,rule:e.rule||null};
   o.advice=o.cause&&(S4A.ADV[o.cause.sub])||null;o.same=S4A.same(N,x);o.recall=S4A.recall(x);o.traps=S4A.traps(N,x,o.cause);
  }catch(err){IC.logIssue("autopsy: "+err.message);o.err=err.message}
  return N._s4a[n]=o}
};
