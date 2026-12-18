/* js/p2-ui.js — Part 2 screens: opportunity loss (04·G), recurrence (04·C), priorities (07·A), mark recovery (07·B),
   chapter drill-down. Wraps the existing section renderers; every other subsection is untouched. */
(function(){
const rng=(lo,mid,hi)=>lo===hi?anFmt1(mid):anFmt1(lo)+" – "+anFmt1(hi)+" (best estimate "+anFmt1(mid)+")";
const anFmt1=v=>String(Math.round(v*10)/10);
const catPill=c=>({P1:"no",P2:"a",P3:"a",P4:"",needs:""}[c]||"");
function oppView(N){
 const O=IC.opp.attempt(N);if(!O.rows.length)return anCard("Opportunity loss","<div class=sub>Nothing was lost in this attempt.</div>");
 const t=O.tot,cap=t.unest?`<div class=sub style="margin-top:6px">${t.unest} of ${t.nq} missed question(s) sit in chapters with too little evidence, so they are <b>not estimated</b> (they are still part of the theoretical loss).</div>`:"";
 const k=`<div class="an-kgrid">${anKpi("Theoretical loss",t.theo+" marks","not scored: wrong + penalty + unattempted","calculated","Max marks minus marks scored, split into the buckets below.")}${anKpi("Plausibly recoverable",t.hi>0||t.mid>0?rng(t.lo,t.mid,t.hi)+" marks":"not estimated","at your own chapter accuracy","estimated",O.how)}${anKpi("Validated improvement","—","needs a later attempt","measured","Shown only from measured later attempts (see 06·F and 07·A).")}</div>`;
 const rows=O.buckets.map(b=>`<div class="g an-find"><div class=t1>${esc(b.name)} <span class=sub>· ${b.n} question(s)</span></div><div class=sub>Theoretical <b>${anFmt1(b.theo)}</b> marks · Recoverable <b>${b.n&&b.unest<b.n?rng(b.lo,b.mid,b.hi):"not estimated"}</b>${b.unest&&b.unest<b.n?` · ${b.unest} not estimated`:""}</div><details class="an-how"><summary>Questions</summary><div>${b.rows.map(r=>`Q${r.n} ${esc(r.ch||"")} — ${esc(r.why)}${r.rec?` · recoverable ≈ ${anFmt1(r.rec.mid)} (${r.rec.via=="skip"?"avoid penalty by skipping":"solve at usual accuracy"})`:" · not estimated"} ${anLv(r.P?r.P.n:0,IC.MIN.chapter)}`).join("<br>")}</div></details></div>`).join("");
 return anCard("Opportunity loss — theoretical vs plausible vs validated",k+cap,O.how,IC.badge("estimated"))+rows+`<div class=sub style="margin:8px 0">Not every lost mark is recoverable. Recoverable marks assume you perform at your own recorded accuracy; this is an estimate, not a promise.</div>`}
function repView(){
 const X=IC.opp.recurrence();if(!X.n)return"";
 const ch=X.byChapter.slice(0,10);
 return anCard("Recurrence by chapter",`<div class="sub">${X.repeat} of ${X.events} misses were repeats (${X.mri==null?"—":Math.round(X.mri*100)+"%"}).</div>`+anRowsTbl(ch,[["Chapter",r=>esc(r.ch)+`<div class=sub>${esc(r.s)}</div>`],["Questions missed",r=>r.qMissed],["Missed again",r=>r.qRepeated],["Repeat rate",r=>r.mri==null?"—":Math.round(r.mri*100)+"%"]]),X.how,IC.badge("calculated"))+
 (X.byCat.length?anCard("Recurrence by cause",anRowsTbl(X.byCat,[["Cause",r=>esc(anCatName(r.c))],["Misses",r=>r.events],["Repeats",r=>r.repeat]]),"Cause = rule-based classification unless confirmed by you.",IC.badge("inferred")):"")+
 (X.topicRec.length?anCard("Topics missed in different questions",anRowsTbl(X.topicRec.slice(0,10),[["Topic",r=>esc(r.tp)+`<div class=sub>${esc(r.ch)} · ${esc(r.s)}</div>`],["Questions",r=>r.questions],["Misses",r=>r.events]]),"Same topic, at least two different questions missed.",IC.badge("calculated")):"")}
function drillView(k){
 const D=IC.opp.chapter(k);if(!D)return anEmpty("Chapter not found.");
 const r=D.r,p=D.pr;
 const back=`<button class="btn s" style="width:auto" onclick="AN.drill=null;R()">← Back to priorities</button>`;
 const head=anCard(esc(r.ch)+" <span class=sub>"+esc(r.s)+"</span>",`<div class="an-kgrid">${anKpi("Accuracy",anPct(r.acc),"n="+r.att+" attempted","measured")}${anKpi("Recall",anPct(r.recall),r.recallItems+" formulas","measured")}${anKpi("Retention",anPct(r.retention),r.retN?"n="+r.retN:"not tested","measured")}${anKpi("Median time",r.medT?IC.fmtMs(r.medT):"—","per question","measured")}</div><div class=sub style="margin-top:6px"><b>${esc(r.matrix.txt)}</b> — ${esc(r.matrix.why||"")}</div>`+(p&&p.score!=null?`<div class=sub style="margin-top:6px"><span class="pill ${catPill(p.cat)}">${esc(p.catName)}</span> rank ${p.rank} · expected gain ${anFmt1(p.gainLo)}–${anFmt1(p.gainHi)} marks per paper at ${IC.opp.target()}% target · ~${p.hrs} h (assumed)</div><div class=sub style="margin-top:6px">${esc(p.val.txt)}</div>`:`<div class=sub style="margin-top:6px">${p?esc(p.why):""}</div>`),null,IC.badge("calculated"));
 const per=anCard("Chapter timeline",anRowsTbl(D.per,[["Paper",x=>esc(x.name)+(x.ts?`<div class=sub>${anD(x.ts)}</div>`:"")],["Attempted",x=>x.att+"/"+x.n],["Accuracy",x=>anPct(x.acc)],["Marks",x=>x.score+"/"+x.max],["Time",x=>IC.fmtMs(x.t)]]));
 const tp=anCard("Topics (weakest first)",anRowsTbl(D.topics,[["Topic",x=>esc(x.t)],["Attempted",x=>x.att+"/"+x.n],["Accuracy",x=>x.att?Math.round(x.cor/x.att*100)+"%":"—"]]));
 const rc=D.rc?anCard("Mistake recurrence here",`<div class=sub>${D.rc.qMissed} question(s) missed, ${D.rc.qRepeated} missed again; repeat rate ${D.rc.mri==null?"—":Math.round(D.rc.mri*100)+"%"}.</div>`,null,IC.badge("calculated")):"";
 const nx=anCard("Next action",`<div class=sub>${esc(r.next&&r.next.txt||"Not enough evidence for a specific action.")}</div><button class="btn s" style="width:auto;margin-top:6px" onclick="go('p6graph')">Open prerequisite graph</button>`,null,IC.badge("inferred"));
 return back+head+per+tp+rc+nx}
window.anDrill=k=>{AN.drill=k;R();try{window.scrollTo(0,0)}catch(e){}};
function priView(){
 if(AN.drill)return drillView(AN.drill);
 const P=IC.opp.priority(),ok=P.rows.filter(x=>x.score!=null),need=P.rows.filter(x=>x.score==null);
 const tgt=`<div class=sub style="margin:6px 0">Target accuracy for the gain estimate: <select class="an-in" style="width:auto" onchange="IC.setPref('p2target',+this.value);R()">${[60,65,70,75,80,85,90].map(v=>`<option value="${v}" ${v==P.target?"selected":""}>${v}%</option>`).join("")}</select></div>`;
 const list=ok.length?ok.slice(0,15).map(x=>`<div class="g an-find" onclick="anDrill('${esc(x.k).replace(/'/g,"\\'")}')" style="cursor:pointer"><div class=t1>#${x.rank} ${esc(x.ch)} <span class=sub>${esc(x.s)}</span> <span class="pill ${catPill(x.cat)}">${esc(x.catName)}</span></div><div class=sub>Gain ≈ ${anFmt1(x.gainLo)}–${anFmt1(x.gainHi)} marks/paper · accuracy ${anPct(x.acc)} (recent ${anPct(x.accEff)}) · recurrence ×${(Math.round(x.recur*100)/100)} · ~${x.hrs} h assumed</div><div class=sub>${IC.badge("estimated",x.evidence,x.att)} ${esc(x.val.txt)}</div><div class=sub style="color:var(--cy)">Tap for chapter drill-down ›</div></div>`).join(""):`<div class=sub>No chapter has enough attempted questions yet.</div>`;
 const nd=need.length?anCard("Insufficient evidence — needs a diagnostic test",`<div class=sub>${need.length} chapter(s) have fewer than ${IC.MIN.chapter} attempted questions, so they are not ranked.</div><details class="an-how"><summary>Show chapters</summary><div>${need.slice(0,40).map(x=>esc(x.ch)+" ("+esc(x.s)+", "+x.att+" attempted)").join("<br>")}</div></details>`):"";
 return anCard("Priority ranking",tgt+list,P.how,IC.badge("estimated"))+nd}
function markView(N){
 const O=IC.opp.attempt(N),rows=O.rows.filter(r=>r.rec&&r.rec.mid>0).sort((a,b)=>b.rec.mid-a.rec.mid).slice(0,12);
 return anCard("Mark-recovery opportunities in this paper",rows.length?anRowsTbl(rows,[["Q",r=>"Q"+r.n],["Chapter",r=>esc(r.ch||"—")+`<div class=sub>${esc(r.s)}</div>`],["Bucket",r=>esc(IC.opp.CAT[r.cat])],["Recoverable",r=>anFmt1(r.rec.lo)+"–"+anFmt1(r.rec.hi)],["How",r=>r.rec.via=="skip"?"skip to avoid penalty":"solve at usual accuracy"]]):`<div class=sub>No question has a positive, evidence-backed recovery estimate.</div>`,O.how,IC.badge("estimated"))+(O.tot.unest?`<div class=sub style="margin-top:6px">${O.tot.unest} question(s) are not estimated for lack of chapter evidence.</div>`:"")}
const _m=window.anMist,_n=window.anMiss;
window.anMist=function(N,k){if(k=="opp")return oppView(N);if(k=="rep"){let h="";try{h=_m(N,k)}catch(e){}let x="";try{x=repView()}catch(e){x=""}return h+x}return _m(N,k)};
window.anMiss=function(N,k){if(k=="pri")return priView();if(k=="mark")return markView(N);return _n(N,k)};
})();
