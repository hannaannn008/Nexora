/* js/s4-autopsy-ui.js - Stage 4 module 4 (B7): "J · Mistake autopsy" inside 04 Mistake Intelligence + an Autopsy line in the enlarged question viewer.
   Presentation only; all facts come from S4A (s4-autopsy.js) and the Intelligence Core. */
(function(){
const sec=AN_SECS.find(s=>s.id=="mist");
if(sec&&!sec.subs.some(x=>x[0]=="autopsy"))sec.subs.push(["autopsy","J · Mistake autopsy"]);
const S4AU={n:null,un:false};window.S4AU=S4AU;
const r1=v=>v==null||!isFinite(v)?"—":Math.round(v*10)/10,pc=v=>v==null?"—":Math.round(v)+"%";
const how="What happened is measured from the exam recorder. The cause of death is the app's existing rule-based classification (your confirmation beats the rule); it is always probable unless you confirmed it, and the rule that fired is named. "
 +"The Recall link matches recall items with the same subject and chapter name (same topic first); it shows your recall record for them, not proof that a formula was needed. "
 +"A similar trap is another question you missed with the same cause in the same chapter. With fewer than "+S4A.C.MINHIST+" distinct missed questions on record no pattern is claimed. Nothing here proves why you made the mistake.";
const KIND={confirmed:"confirmed",measured:"measured",inferred:"inferred"};
function cause(o){const c=o.cause;
 if(!c)return anCard("Cause of death",`<div class="sub">No rule matched this miss, so the app does not guess a cause. Classify it yourself in 04 · Mistake classification; your answer will then appear here as <b>confirmed</b>.</div>`,how,IC.badge("inferred","insufficient",null));
 return anCard("Cause of death",`<div class="s3big"><b>${esc(c.name)}</b></div><div class="sub">${esc(c.group)} · ${c.kind=="confirmed"?"confirmed by you":"probable (rule "+esc(c.rule||"—")+", rule reliability "+esc(c.rel)+")"}</div><div class="s4a-why">${esc(c.why)}</div>`,how,IC.badge(KIND[c.kind]||"inferred"))}
function recall(o){const R=o.recall;
 if(!R.ok)return anCard("Forgotten formula? · Recall link",`<div class="sub">${esc(R.why)}</div>`,how);
 const rows=R.top.map(r=>`<div class="s4a-rc"><div>${esc(r.txt||r.id)}${r.topic?` <span class="pill">same topic</span>`:""}</div><div class="sub">${r.att?`recalled correctly ${r.cor} of ${r.att} · `:"never recalled · "}${r.last?`last seen ${esc(r.last)} · retention now ${r.ret}%`:"not scheduled yet"}</div></div>`).join("");
 return anCard("Forgotten formula? · Recall link",`<div class="sub">${R.n} recall item${R.n==1?"":"s"} share this chapter (${esc(o.s)} · ${esc(o.ch)}); ${R.tried} practised, ${R.never} never recalled${R.agg!=null?` · your recall accuracy on them: <b>${pc(R.agg)}</b>`:""}. Weakest first:</div>${rows}
  <div class="sub">${o.cause&&o.cause.sub=="formula_forgotten"?"You or the rule classed this miss as a forgotten formula, so these items are the first place to look.":"The link is by chapter name only: it shows where recall is thin, not that a formula was the reason."}</div>`,how,IC.badge("inferred","low",R.n))}
function traps(o){const T=o.traps,p=o.same,c=o.cause;
 let h="",lvl={repeat:"🔁 Repeating trap",seen:"⚠ Seen once before",common:"◐ Common pattern",none:"No earlier match",insufficient:"Not enough history"}[T.level];
 if(T.level=="insufficient"||(T.level=="none"&&!c))h=`<div class="sub">${esc(T.why)}</div>`;
 else if(T.level=="none")h=`<div class="s3big">${lvl}</div><div class="sub">No other question you missed shares this cause (${esc(c.name)}) in this chapter. This is the first time on record (${T.total} distinct missed questions known).</div>`;
 else h=`<div class="s3big">${lvl}</div><div class="sub">${T.level=="common"?`You have missed ${T.subN} other questions with the same cause (${esc(c.name)}), in other chapters.`:`${T.chN} other question${T.chN==1?"":"s"} in ${esc(o.s)} · ${esc(o.ch)} also ended with the cause <b>${esc(c.name)}</b>.`}</div>`
  +(T.ch&&T.ch.length?`<div class="wrap"><table><tr><th>Paper</th><th>Q</th></tr>${T.ch.map(z=>`<tr><td>${esc(z.paper||"Mock")}</td><td>Q${z.n}</td></tr>`).join("")}</table></div>`:"");
 const rep=p.length?`<div class="sub s4a-rep">This same question in your other attempts: ${p.map(z=>`${esc(z.cond)} → ${z.st=="correct"?"✔ right":z.st=="wrong"?"✘ wrong":"○ no answer"}`).join("; ")}. ${p.filter(z=>z.st!="correct").length?"<b>Missed again.</b>":""}</div>`:"";
 return anCard("Similar-trap warning",h+rep,how,IC.badge("inferred",IC.lvl(T.total||0),T.total))}
function autopsy(N,n){const o=S4A.one(N,n);if(!o)return"";
 return`<div class="g s4a-head" id="s4aTop"><div class="s3big">Q${o.n} · ${esc(o.s)}</div><div class="sub">${esc(o.ch)}${o.tp&&o.tp!="—"?" · "+esc(o.tp):""} · ${o.st=="wrong"?"answered wrongly":"not answered"}</div><button class="an-b s4a-open" onclick="S4.openQ(${o.n})">Open question Q${o.n}</button></div>`
  +`<div class="an-grp"><h4>What happened</h4></div>`+anCard("Findings",`<ul class="s4a-ul">${o.facts.map(f=>`<li>${esc(f.txt)}</li>`).join("")}</ul>`,"Marks lost, active time, visits and answer changes are read from the exam recorder; the median is of answered questions in this paper.",IC.badge("measured"))
  +`<div class="an-grp"><h4>Why it probably happened</h4></div>`+cause(o)+(o.advice?anCard("What to do about it",`<div class="sub">${esc(o.advice)}</div>`,"A fixed suggestion for this cause, not a personalised prediction.",IC.badge("inferred")):"")
  +`<div class="an-grp"><h4>Link to Recall</h4></div>`+recall(o)
  +`<div class="an-grp"><h4>Have you fallen for this before?</h4></div>`+traps(o)}
S4AU.pick=function(n){S4AU.n=n;R();try{const e=document.getElementById("s4aTop");e&&e.scrollIntoView({block:"start"})}catch(e){}};
S4AU.step=function(d){const N=IC.norm(S.mt.find(a=>a.id==MTA));if(!N)return;const L=S4A.list(N,S4AU.un),i=L.findIndex(r=>r.n==S4AU.n),j=i+d;if(j<0||j>=L.length)return;S4AU.pick(L[j].n)};
S4AU.tog=function(v){S4AU.un=!!v;R()};
S4AU.go=function(n){try{QPc&&QPc()}catch(e){}S4AU.n=n;AN.sec="mist";AN.sub=AN.sub||{};AN.sub.mist="autopsy";V="mta";R()};
window.anAutopsy=function(N){
 const intro=`<div class="an-lead"><h3>Mistake autopsy</h3><div class="sub">Pick a missed question: what happened, the probable cause, whether Recall was thin on it, and whether you have fallen for the same trap before. ${IC.badge("inferred")}</div></div>`,
  L=S4A.list(N,S4AU.un),tg=`<label class="s4a-chk"><input type="checkbox" ${S4AU.un?"checked":""} onchange="S4AU.tog(this.checked)"> Include unattempted questions</label>`;
 if(!L.length)return intro+tg+anCard("Nothing to examine",`<div class="sub">${S4AU.un?"No missed question in this paper.":"No wrong answers in this paper. Tick “Include unattempted questions” to examine skipped ones."}</div>`,how);
 if(!L.some(r=>r.n==S4AU.n))S4AU.n=L[0].n;const i=L.findIndex(r=>r.n==S4AU.n);
 return intro+`<div class="an-grp"><h4>1 · Choose a question</h4><div class="sub">${L.length} missed, costliest first. Tap one to open its autopsy.</div></div>`+tg
  +`<div class="s4a-list">${L.map(r=>`<button class="g s4a-row ${r.n==S4AU.n?"on":""}" aria-pressed="${r.n==S4AU.n}" onclick="S4AU.pick(${r.n})"><b>Q${r.n}</b><span>${esc(r.s)} · ${esc(r.ch)}</span><small>−${r1(r.lost)} marks · ${r.cause?esc(r.cause)+(r.kind=="confirmed"?" ✔":" (probable)"):"no rule matched"}</small></button>`).join("")}</div>`
  +`<div class="an-grp"><h4>2 · Autopsy</h4><div class="s4a-step"><button class="an-b" onclick="S4AU.step(-1)" ${i==0?"disabled":""} aria-label="Previous missed question">‹ Previous</button><span class="sub">${i+1} of ${L.length}</span><button class="an-b" onclick="S4AU.step(1)" ${i==L.length-1?"disabled":""} aria-label="Next missed question">Next ›</button></div></div>`
  +autopsy(N,S4AU.n)+anCard("How the autopsy works",`<div class="sub">${esc(how)}</div>`)};
const m0=window.anMist;window.anMist=function(N,k){if(k=="autopsy")return window.anAutopsy(N);return m0(N,k)};
/* the enlarged viewer gets one extra line for missed questions */
const l0=S4.line;S4.line=function(aid,n){let h=l0?l0(aid,n):"";try{const a=S.mt.find(z=>z.id==aid),N=a&&IC.norm(a),o=N&&S4A.one(N,n);
 if(o)h+=`<div class="qv-row"><span>Autopsy</span><b>${o.cause?esc(o.cause.name)+(o.cause.kind=="confirmed"?" ✔":" (probable)"):"no rule matched"}</b></div><button class="an-b s4a-open" onclick="S4AU.go(${n})">🔬 Open autopsy</button>`}catch(e){}return h};
})();
