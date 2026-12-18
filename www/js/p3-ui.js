/* js/p3-ui.js — Part 3 screens: Strategy Laboratory (05 B–I) and Next Exam Mission (07 C–I). Wraps anStrat / anMiss. */
(function(){
const f1=v=>String(Math.round(v*10)/10),rg=(o)=>o.lo===o.hi?f1(o.mid):f1(o.lo)+"–"+f1(o.hi)+" (≈ "+f1(o.mid)+")";
const ins=(t,w)=>anCard(t,`<div class=sub>Insufficient evidence: ${esc(w)}</div>`,null,IC.badge("estimated"));
const rowsT=(rows,cols)=>rows.length?anRowsTbl(rows,cols):`<div class=sub>None.</div>`;
function selV(N){const S=IC.strat.selection(N);if(!S.pick.length&&!S.skip.length)return ins("Question-selection optimizer","no chapter or subject has enough attempted questions.");
 const k=`<div class="an-kgrid">${anKpi("Model-optimal set",rg(S.opt)+" marks",S.pick.length+" questions · "+S.usedMin+" of "+S.budgetMin+" min","estimated",S.how)}${anKpi("Same model, your actual set",rg(S.act)+" marks",S.act.n+" attempted","estimated")}${anKpi("Realised score",S.act.realized+" marks","what really happened","measured")}</div>`;
 const note=S.subjFallback?`<div class=sub style="margin-top:6px">${S.subjFallback} question(s) use subject-level accuracy because their chapter has too little data.</div>`:"";
 return anCard("Question-selection optimizer",k+note,S.how,IC.badge("estimated"))+anCard("Best picks (marks per minute)",rowsT(S.pick.slice(0,12),[["Q",i=>"Q"+i.n],["Chapter",i=>esc(i.ch||"—")+`<div class=sub>${esc(i.s)}</div>`],["Your p",i=>Math.round(i.P.mid*100)+"%"+(i.P.src=="subject"?" (subj.)":"")],["Exp. marks",i=>f1(i.ev)],["Time",i=>IC.fmtMs(i.t)]]))+(S.skip.length?anCard("Expected value ≤ 0 — not worth attempting by this model",`<div class=sub>${S.skip.length} question(s): ${S.skip.slice(0,25).map(i=>"Q"+i.n).join(", ")}</div>`):"")+(S.unk.length?`<div class=sub>${S.unk.length} question(s) have no evidence and were left out, not guessed.</div>`:"")}
function allocV(N){const A=IC.strat.allocation(N);if(!A.ok)return ins("Subject time allocation",A.why);
 return anCard("Subject time allocation",rowsT(A.subjects,[["Subject",r=>esc(r.s)],["Accuracy",r=>Math.round(r.acc*100)+"%"],["Median time / q",r=>IC.fmtMs(r.medT)],["Attempted",r=>r.att+"/"+r.n]]),A.how,IC.badge("estimated"))+A.scen.map(s=>anCard(esc(s.name),`<div class=sub>Expected marks: <b>${rg(s)}</b></div><div class=sub>${Object.entries(s.alloc).map(([k,v])=>esc(k)+" "+Math.round(v)+" min").join(" · ")}</div>`)).join("")}
function negV(N){const R=IC.strat.negrisk(N);
 return anCard("Negative-marking risk",`<div class="an-kgrid">${anKpi("Break-even chance",Math.round(R.scheme.be*100)+"%","needed for attempting to pay off","calculated",R.how)}${anKpi("Skip-gain in this paper",(R.skipGain>=0?"+":"")+R.skipGain+" marks","below-break-even attempts, realised","calculated")}${anKpi("Quick attempts",R.quick.n,R.quick.cor+" correct","measured")}</div>`,R.how,IC.badge("calculated"))+
 anCard("Expected marks per attempt at each real chance of being right",rowsT(R.table,[["Chance right",r=>r.p+"%"],["Expected marks",r=>(r.ev>0?"+":"")+r.ev]]))+
 (R.belowBreakEven.length?anCard("Attempted below break-even (by your own accuracy)",rowsT(R.belowBreakEven,[["Q",l=>"Q"+l.x.n],["Chapter",l=>esc(l.x.q.ch||"—")],["Your accuracy",l=>Math.round(l.P.mid*100)+"%"],["Marks",l=>l.x.marks]])):`<div class=sub style="margin-top:6px">No attempted question was clearly below break-even by your own accuracy.</div>`)+adoptBtn("skip_neg")}
function passV(N){const P=IC.strat.passes(N);return anCard("Three-pass plan from your own accuracy",rowsT(P.passes,[["Pass",r=>esc(r.name)],["Attempt",r=>r.attempt+"/"+r.total],["Exp. marks",r=>f1(r.ev)],["Cumulative",r=>f1(r.cum)],["Minutes used",r=>f1(r.min)]]),P.how,IC.badge("estimated"))+(P.unknown?`<div class=sub style="margin:6px 0">${P.unknown} question(s) have no evidence and are not placed.</div>`:"")+anM(N,["passes"])+adoptBtn("three_pass")}
function orderV(){const O=IC.strat.order();return anCard("Subject order — what your attempts show",rowsT(O.rows,[["Paper",r=>esc(r.name||"")],["Order",r=>esc(r.seq.join(" → ")||"—")],["Score",r=>r.score+"/"+r.max]]),O.how,IC.badge("measured"))+(O.ok?`<div class=sub>Enough attempts exist, but order and subject strength stay entangled; compare marks per minute by subject in 03.</div>`:`<div class=sub style="margin-top:6px">${esc(O.why)} No order is recommended.</div>`)}
function revV(N){const R=IC.strat.review();return anM(N,["changes","final30"])+anCard("Review-time optimizer",R.ok?`<div class=sub>${R.wr} changes went wrong→right and ${R.rw} right→wrong (net ${R.net>0?"+":""}${R.net}). ${R.net>0?"Review time appears to help you.":"Review time does not clearly help yet."}</div>`:`<div class=sub>Insufficient evidence: ${esc(R.why)}</div>`,R.how,IC.badge("calculated"))+adoptBtn("review")}
function cmpV(N){const S=IC.strat.selection(N),A=IC.strat.allocation(N),rows=[{n:"What you actually scored",v:N.T.score+" marks",k:"measured"}];
 if(S.pick.length)rows.push({n:"Model: your actual question set",v:rg(S.act)+" marks",k:"estimated"},{n:"Model: optimal question selection",v:rg(S.opt)+" marks",k:"estimated"});
 if(A.ok)A.scen.forEach(s=>rows.push({n:"Model: "+s.name,v:rg(s)+" marks",k:"estimated"}));
 return anCard("Strategy comparison",rowsT(rows,[["Strategy",r=>esc(r.n)],["Marks",r=>esc(r.v)],["Type",r=>r.k]]),"All 'Model' rows come from the same assumptions (your own accuracy and median times) so they are comparable with each other. They are not directly comparable with the realised score, which includes luck and pressure.",IC.badge("estimated"))}
function adoptBtn(kind){const mem=IC.store().stratMem[kind],on=IC.store().strat.some(s=>s.kind==kind&&s.status=="active");
 return `<div class="g an-card"><div class=t1>${esc(IC.strat.KINDS[kind][0])}</div><div class=sub>${esc(IC.strat.KINDS[kind][1])}</div>${mem&&mem.verdict=="ineffective"?`<div class=sub style="color:var(--no)">Earlier test: this strategy did not help you. Adopt again only if you want to retest it.</div>`:""}${on?`<div class=sub>✔ Adopted — it will be evaluated on your next mocks.</div>`:`<button class="an-b" onclick="p3Adopt('${kind}')">Adopt and test this strategy</button>`}</div>`}
function effV(){const L=IC.strat.evaluate();return anCard("Strategy effectiveness",L.length?L.map(s=>`<div class="an-find"><b>${esc(s.title)}</b> <span class=sub>${s.status}</span><div>${esc(s.verdict)}</div>${s.status=="active"?`<button class="an-b" onclick="p3Retire('${s.id}')">Retire</button>`:""}</div>`).join(""):`<div class=sub>No strategy adopted yet. Adopt one from sections C, E, F or G; each is judged on measured results of later attempts. Conclusive verdicts need 2+ later attempts.</div>`,"Baseline = the paper you adopted it on. Metric per strategy: penalty marks (skip rule), time-sink questions (time cap), otherwise score. Heuristic thresholds: lower-is-better metrics must fall ≥30%; score must rise ≥5%.",IC.badge("calculated"))+["alloc","time_cap"].map(adoptBtn).join("")}
window.p3Adopt=k=>{if(window.__p3N&&IC.strat.adopt(k,window.__p3N)){AN.msg="Strategy adopted. It will be evaluated on later mocks.";R()}};
window.p3Retire=id=>{IC.strat.retire(id);R()};
const _s=window.anStrat;
window.anStrat=function(N,k){window.__p3N=N;
 if(k=="select")return selV(N);if(k=="alloc")return allocV(N);if(k=="negrisk")return negV(N);if(k=="pass3")return passV(N);
 if(k=="order")return orderV();if(k=="review")return revV(N);if(k=="cmp")return cmpV(N);if(k=="eff")return effV();return _s(N,k)};
/* ---------- Mission ---------- */
const ico={practice:"✎",recall:"🧠",retention:"📅",retest:"↻",strategy:"♟",check:"☑"};
window.p3Gen=()=>{if(window.__p3N){IC.mission.generate(window.__p3N);AN.msg="Mission created from your current priorities.";R()}};
window.p3Task=(id,s)=>{IC.mission.setTask(id,s);R()};
window.p3Replan=()=>{const n=IC.mission.replan();AN.msg=n?n+" overdue task(s) moved forward.":"Nothing overdue to move.";R()};
window.p3Set=(k,v)=>{IC.setPref(k,+v);R()};
window.p3Practise=k=>{const r=IC.perf.chapters().find(x=>x.k==k);if(r){AN.pl=[r];anPractise(0)}};
const opt=(arr,cur,key)=>`<select class="an-in" style="width:auto" onchange="p3Set('${key}',this.value)">${arr.map(v=>`<option value="${v}" ${v==cur?"selected":""}>${v}</option>`).join("")}</select>`;
function bar(){const st=IC.mission.settings(),s=IC.mission.status();
 return anCard("Next Exam Mission",`<div class=sub>Days until your next mock: ${opt([3,5,7,10,14],st.days,"missionDays")} · Study minutes per day: ${opt([45,60,90,120,150],st.budget,"missionMin")}</div><div style="margin-top:8px"><button class="btn" style="width:auto" onclick="p3Gen()">${s?"↻ Rebuild mission (old one is archived)":"Create mission from my priorities"}</button>${s&&s.over?` <button class="btn s" style="width:auto" onclick="p3Replan()">Move ${s.over} overdue task(s)</button>`:""}</div>`+(s?`<div class=sub style="margin-top:6px">${s.done}/${s.total} done (${s.pct}%) · ${s.left} day(s) left${s.slip?` · ${s.slip} task(s) slipped twice or more`:""}</div>`:`<div class=sub style="margin-top:6px">Tasks come from your ranked priorities, open mistakes, adopted strategies and checklist. Nothing is invented: with thin evidence the mission is short.</div>`),"Tasks are scheduled by priority within your daily minutes; anything that does not fit is shown as deferred.",IC.badge("estimated"))}
const taskH=t=>`<div class="an-find" style="${t.status=="done"?"opacity:.55":""}"><div><b>${ico[t.type]||"•"} ${esc(t.title)}</b> <span class=sub>${t.est} min · ${t.due}${t.deferred?" · deferred (no free time)":""}${t.resched?" · moved "+t.resched+"×":""}</span></div><div class=sub>${esc(t.why)}</div><div>${t.status=="done"?`<button class="an-b" onclick="p3Task('${t.id}','pending')">Undo</button>`:`<button class="an-b" onclick="p3Task('${t.id}','done')">Done</button>`}${t.type=="practice"&&t.k?` <button class="an-b" onclick="p3Practise('${esc(t.k).replace(/'/g,"\\'")}')">Practise</button>`:""}${t.type=="recall"?` <button class="an-b" onclick="go('train')">Open recall</button>`:""}${t.type=="retest"?` <button class="an-b" onclick="go('vault')">Open Vault</button>`:""}</div></div>`;
function dailyV(){const m=IC.mission.cur(),t0=IC.mission.today();let h=bar();if(!m)return h;
 const td=m.tasks.filter(t=>t.due<=t0&&t.status=="pending"),up=m.tasks.filter(t=>t.due>t0&&t.status=="pending");
 return h+anCard("Today"+(td.length?" · "+td.reduce((a,t)=>a+t.est,0)+" min":""),td.length?td.map(taskH).join(""):`<div class=sub>Nothing due today.${up.length?" Next: "+esc(up[0].title)+" on "+up[0].due+".":""}</div>`)}
function schedV(){const m=IC.mission.cur();let h=bar();if(!m)return h;const by={};m.tasks.forEach(t=>(by[t.due]=by[t.due]||[]).push(t));
 return h+Object.keys(by).sort().map(d=>anCard(d+(d==IC.mission.today()?" · today":"")+" · "+by[d].reduce((a,t)=>a+t.est,0)+" min",by[d].map(taskH).join(""))).join("")+`<div class=sub>Target mock date: ${m.target}.</div>`}
function recallV(){const m=IC.mission.cur();let h=bar();if(!m)return h;const L=m.tasks.filter(t=>t.type=="recall"||t.type=="retention");
 return h+anCard("Formula and concept recall for the mission",L.length?L.map(taskH).join(""):`<div class=sub>No recall task: the priority chapters have no linked formulas or retention concerns yet.</div>`)}
function checkV(){let c={items:[]};try{c=P6.checklist()}catch(e){}const m=IC.mission.cur();
 return anCard("Pre-submission checklist (from your own recurring mistakes)",c.items.length?c.items.map(i=>`<div class="an-find"><b>${esc(i.cat)}</b> <span class=sub>${i.n} miss(es)</span><div>${esc(i.line)}</div></div>`).join(""):`<div class=sub>Not enough classified mistakes yet.</div>`,null,IC.badge("inferred"))+(m?anCard("Mission tasks",m.tasks.filter(t=>t.type=="check"||t.type=="strategy").map(taskH).join("")||`<div class=sub>None.</div>`):"")}
function prevV(){const cur=IC.mission.cur(),H=IC.store().missionHist.slice().reverse(),L=[cur].concat(H).filter(Boolean);
 if(!L.length)return anCard("Mission effectiveness",`<div class=sub>No mission yet. Create one in section C.</div>`);
 return L.slice(0,5).map((m,i)=>{const e=IC.mission.evalMission(m);return anCard((i?"Archived mission · ":"Current mission · ")+anD(m.ts),`<div class=sub>${m.tasks.filter(t=>t.status=="done").length}/${m.tasks.length} tasks done · later attempts: ${e.later}</div><div class=sub><b>${esc(e.verdict)}</b></div>`+(e.rows.length?anRowsTbl(e.rows,[["Chapter",r=>esc(r.ch)],["Before",r=>Math.round(r.before)+"%"],["After",r=>r.after==null?"—":Math.round(r.after)+"%"],["Result",r=>esc(r.v)]]):""),"Judged only from attempts taken after the mission was created, on the chapters it targeted (≥"+IC.MIN.chapter+" later questions needed per chapter).",IC.badge("calculated"))}).join("")}
function nextV(N){const S=IC.strat.selection(N),E=IC.strat.evaluate(),mem=IC.store().stratMem;
 const bad=Object.keys(mem).filter(k=>mem[k].verdict=="ineffective").map(k=>IC.strat.KINDS[k]&&IC.strat.KINDS[k][0]).filter(Boolean);
 return anCard("Strategy for your next mock",`<ul style="margin:6px 0 0 18px"><li>Follow the Mission tasks for the P1/P2 chapters (sections A–C).</li><li>${S.skip.length?"Be selective: "+S.skip.length+" question(s) in this paper had expected value ≤ 0 by your own accuracy (05·D).":"Selection model found no clearly unprofitable attempts."}</li><li>${E.filter(s=>s.status=="active").length?"Test your adopted strategy: "+E.filter(s=>s.status=="active").map(s=>esc(s.title)).join(", ")+".":"Adopt one strategy to test (05·I) so its effect can be measured."}</li></ul>`+(bad.length?`<div class=sub style="margin-top:6px">Already tested and not helpful for you: ${esc(bad.join(", "))} — not suggested again without new evidence.</div>`:""),"Built from the engines in 02, 05 and 07; no advice is shown without a measured basis.",IC.badge("inferred"))}
const _m=window.anMiss;
window.anMiss=function(N,k){window.__p3N=N;
 if(k=="daily")return dailyV();if(k=="sched")return schedV();if(k=="recall")return recallV();if(k=="check")return checkV();
 if(k=="prevm")return prevV();if(k=="next")return nextV(N);return _m(N,k)};
})();
/* ---------- 06·J Recommendation effectiveness: Generated → Accepted → In progress → Tested → verdict ---------- */
(function(){
const STG=["Generated","Accepted","In progress","Tested","Effective / Not effective / Inconclusive"];
function rows(){
 const R=[],st=IC.store();
 [IC.mission.cur()].concat(st.missionHist.slice().reverse()).filter(Boolean).forEach(m=>{const e=IC.mission.evalMission(m),done=m.tasks.filter(t=>t.status=="done").length,tested=e.rows.some(r=>r.after!=null);
  const stage=tested?3:done?2:1;let v=tested?(/effective/i.test(e.verdict)&&!/not/i.test(e.verdict)?"Effective":/Not effective/i.test(e.verdict)?"Not effective yet":"Inconclusive"):"—";
  R.push({what:"Mission · "+anD(m.ts),stage,v,note:done+"/"+m.tasks.length+" tasks done; "+e.later+" later attempt(s). "+e.verdict})});
 IC.strat.evaluate().forEach(s=>{const stage=s.later>0?3:2;const v=s.tone=="good"?"Effective":s.tone=="bad"?"Not effective":s.later>=2?"Inconclusive":"—";R.push({what:"Strategy · "+s.title,stage,v,note:s.verdict})});
 return R}
const _h=window.anHist;
window.anHist=function(N,k){if(k!="recEff")return _h(N,k);const L=rows();
 return anCard("Recommendation effectiveness",L.length?anRowsTbl(L,[["Recommendation",r=>esc(r.what)],["Stage",r=>STG[r.stage]?.split(" / ")[0]||""],["Verdict",r=>esc(r.v)],["Evidence",r=>esc(r.note)]]):`<div class=sub>No recommendation has been accepted yet. Create a mission (07) or adopt a strategy (05·I); each is tracked here from Generated to a measured verdict.</div>`,"Stages: "+STG.join(" → ")+". A verdict needs later attempts that cover the targeted chapters (missions) or 2+ later attempts (strategies). Nothing is called effective without measured evidence.",IC.badge("calculated"))};
})();
/* ---------- 06·G Retention decay tracker + personalised revision windows ---------- */
(function(){
const _h=window.anHist;
const tbl=c=>anRowsTbl(c,[["Days since last seen",b=>esc(b.name)],["Answers",b=>b.n],["Recalled",b=>b.acc==null?"—":Math.round(b.acc)+"%"],["95% band",b=>b.n>=3?Math.round(b.ciLo)+"–"+Math.round(b.ciHi)+"%":"—"]]);
window.anHist=function(N,k){let h=_h(N,k);if(k!="ret")return h;
 h=h.replace(/<div class="g an-pend">[\s\S]*?<\/div><\/div>/,"");
 const D=IC.decay.build();if(D.n<8)return h+anCard("Retention decay tracker",`<div class=sub>Insufficient evidence: only ${D.n} repeat answer(s) with a known gap. Keep doing your daily recall sessions; the curve appears automatically.</div>`,D.how,IC.badge("calculated"));
 const w=D.win,sub=Object.entries(D.bySub).filter(([s,v])=>v.n>=10);
 let msg=w.safe?`You still recall about ${Math.round(w.safe.acc)}% of items after <b>${esc(w.safe.name)}</b>`+(w.fade?`; accuracy starts fading at <b>${esc(w.fade.name)}</b> (${Math.round(w.fade.acc)}%).`:"."):"No gap group has enough answers at ≥ 80% recall yet.";
 return h+anCard("Retention decay tracker — recall by days since last seen",tbl(D.all)+`<div class=sub style="margin-top:8px">${msg}</div>`,D.how,IC.badge("calculated"))+
  anCard("Your personalised revision window",w.safe?`<div class=sub>Revise an item again within about <b>${w.safe.hi} days</b> of last seeing it to stay above 80% recall. ${w.fade?"Beyond "+w.fade.lo+" days your recall drops below 70%.":""}</div>`:`<div class=sub>Not enough evidence for a window yet.</div>`,"Window from the table above; an estimate from your own answers, not a fixed rule.",IC.badge("estimated"))+
  (sub.length?sub.map(([s,v])=>anCard(esc(s),tbl(v.curve))).join(""):"")+
  (D.retN>=8?anCard("Retention-check answers only",tbl(D.ret),"Answers from the dedicated retention checks (n="+D.retN+").",IC.badge("calculated")):`<div class=sub style="margin-top:6px">Dedicated retention checks: ${D.retN} answer(s) so far (8+ needed to show them separately).</div>`)};
})();
