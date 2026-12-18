/* js/s4-ui.js - Stage 4 screens. Module 1 (B2): "K · Auto-confidence" inside 03 Time & Exam Behaviour.
   Presentation only; all numbers come from S4 (s4-engines.js) and the Intelligence Core. */
(function(){
const sec=AN_SECS.find(s=>s.id=="time");
if(sec&&!sec.subs.some(x=>x[0]=="autoconf"))sec.subs.push(["autoconf","K · Auto-confidence"]);
const r1=v=>v==null||!isFinite(v)?"—":Math.round(v*10)/10,pc=v=>v==null||!isFinite(v)?"—":Math.round(v)+"%";
const accTxt=t=>t.n<IC.MIN.acc?`<span class="sub">insufficient data (n=${t.n})</span>`:`${t.cor} of ${t.n} correct · <b>${pc(t.acc)}</b>`;
const qBtn=n=>`<button class="an-b s4-q" onclick="S4.openQ(${n})" aria-label="Open question ${n} in the viewer">Q${n}</button>`;
const how=`Every answered question gets a typical time: the median active time of answered questions in the same subject (at least ${S4.AC.MINREF} needed, otherwise the whole paper). `
 +`Hesitation signals: (1) took more than ${S4.AC.LONG}× the typical time; (2) the answer was changed; (3) the question was marked for review or its answer was cleared; (4) it was opened ${S4.AC.REVISIT}+ times. `
 +`0 signals and at most ${S4.AC.FAST}× typical time = probably sure; 0 signals but slower = unclear; 1 signal = hesitant; 2 or more = probable guess. `
 +`Active time is time with the app visible, not thinking time, so these are rule-based guesses about how sure you were, never proof. The correct/wrong counts per tier are measured; the tiers themselves are inferred.`;
function tiles(R){return`<div class="s4-tiles">${R.rows.map(t=>`<div class="g s4-tile s4-${t.k}"><div class="s4-th"><span class="s4-sym" aria-hidden="true">${t.sym}</span><b>${t.name}</b></div><div class="s4-n">${t.n}</div><div class="sub">${accTxt(t)}</div></div>`).join("")}</div>`}
function stack(R){const tot=Math.max(1,R.n);return`<div class="s4-stack" role="img" aria-label="Share of answered questions by behaviour tier">${R.rows.map(t=>t.n?`<i class="s4-${t.k}" style="width:${t.n/tot*100}%" title="${t.name}: ${t.n}"></i>`:"").join("")}</div><div class="s4-leg">${R.rows.map(t=>`<span><i class="s4-${t.k}"></i>${t.sym} ${t.short} ${t.n}</span>`).join("")}</div>`}
function overconf(R){const c=R.conf,sure=R.rows[0];
 if(sure.n<IC.MIN.acc)return anCard("Overconfidence check",`<div class="sub">Only ${sure.n} answer(s) looked sure, which is too few to judge overconfidence (insufficient data).</div>`,how,IC.badge("inferred","insufficient",sure.n));
 const head=c.length?`<div class="s3big"><b>${c.length}</b> of your ${sure.n} probably-sure answers were wrong — <b>${r1(R.confLost)}</b> marks lost.</div><div class="sub">You answered these quickly, without hesitation or changes, and still missed them. These are the likeliest <b>confident errors</b>: a wrong formula, a misread condition or a sign slip that felt fine in the moment. Reviewing them is usually worth more than reviewing questions you already knew you were unsure about.</div>`
  :`<div class="s3big">None of your ${sure.n} probably-sure answers were wrong.</div><div class="sub">In this paper, answering quickly without hesitation went with being right.</div>`;
 const rows=c.slice(0,8),tbl=rows.length?`<div class="wrap"><table><tr><th>Q</th><th>Subject · chapter</th><th>Time</th><th>Marks lost</th></tr>${rows.map(z=>`<tr><td>${qBtn(z.n)}</td><td>${esc(z.s)} · ${esc(z.ch)}</td><td>${IC.fmtMs(z.t)} <span class="sub">(${r1(z.ratio)}×)</span></td><td>${r1(z.lost)}</td></tr>`).join("")}</table></div>${c.length>rows.length?`<div class="sub">Showing the ${rows.length} costliest of ${c.length}. Every one is also in the Question panel.</div>`:""}`:"";
 return anCard("Overconfidence check",head+tbl,"Confident error = a probably-sure answer (see How the rules work) whose final answer was wrong. Marks lost = the question's marks plus its negative penalty.",IC.badge("inferred",sure.lvl,sure.n))}
function lucky(R){const g=R.rows[3],l=R.lucky;
 if(g.n<IC.MIN.acc)return anCard("Lucky-guess check",`<div class="sub">Only ${g.n} answer(s) looked like guesses, which is too few to say anything (insufficient data).</div>`,how,IC.badge("inferred","insufficient",g.n));
 const head=l.length?`<div class="s3big"><b>${l.length}</b> of your ${g.n} probable guesses were right — worth <b>${r1(R.luckyMarks)}</b> marks.</div><div class="sub">You hesitated visibly on these (long, changed, flagged or revisited) and still landed on the right answer. Do not count these marks as secure: they may not repeat on the next paper. Treat the chapters as unfinished.</div>`
  :`<div class="s3big">None of your ${g.n} probable guesses turned out correct.</div><div class="sub">Guess-like answers cost marks here rather than earning them.</div>`;
 const rows=l.slice(0,8),tbl=rows.length?`<div class="wrap"><table><tr><th>Q</th><th>Subject · chapter</th><th>Why it looks like a guess</th><th>Marks</th></tr>${rows.map(z=>`<tr><td>${qBtn(z.n)}</td><td>${esc(z.s)} · ${esc(z.ch)}</td><td>${esc(z.sig.join("; ")||"—")}</td><td>${r1(z.marks)}</td></tr>`).join("")}</table></div>${l.length>rows.length?`<div class="sub">Showing the ${rows.length} highest-value of ${l.length}.</div>`:""}`:"";
 return anCard("Lucky-guess check",head+tbl,"Lucky-guess candidate = a probable-guess answer (two or more hesitation signals) that was correct. 'Probable' because hesitation can also come from careful checking.",IC.badge("inferred",g.lvl,g.n))}
function predict(R){const p=R.pred;
 if(!p)return anCard("Does your behaviour predict being right?",`<div class="sub">Needs at least ${S4.AC.MINREF} probably-sure answers and ${S4.AC.MINREF} hesitant or guess answers in the same paper to compare them (insufficient data).</div>`,how);
 const v=p.gap>10?`Yes, in this paper: you were right more often when you answered smoothly (${pc(p.sureAcc)}) than when you hesitated (${pc(p.softAcc)}). Your sense of certainty is a fairly reliable signal.`
  :p.gap<-10?`Reversed in this paper: you were right more often when you hesitated (${pc(p.softAcc)}) than when you answered smoothly (${pc(p.sureAcc)}). Quick, smooth answers are where your mistakes hide.`
  :`Weak in this paper: smooth answers (${pc(p.sureAcc)}) and hesitant ones (${pc(p.softAcc)}) were right about equally often, so speed and hesitation did not tell right from wrong.`;
 return anCard("Does your behaviour predict being right?",`<div class="s3big">${v}</div><div class="wrap"><table><tr><th>Behaviour</th><th>Answers</th><th>Correct</th></tr><tr><td>● Probably sure</td><td>${p.sureN}</td><td>${pc(p.sureAcc)}</td></tr><tr><td>◔ / ○ Hesitant or guess</td><td>${p.softN}</td><td>${pc(p.softAcc)}</td></tr></table></div><div class="sub">Gap: ${r1(p.gap)} percentage points. A gap inside ±10 points is called weak. One paper is a small sample — treat this as an observation, not a rule about you.</div>`,"Compares accuracy of probably-sure answers with accuracy of hesitant and guess answers. The ±10-point bands are a fixed display rule, not a statistical test.",IC.badge("calculated",IC.lvl(p.sureN+p.softN),p.sureN+p.softN))}
function bySub(R){return anCard("By subject",`<div class="wrap"><table><tr><th>Subject</th><th>Answered</th><th>Accuracy</th><th>● Sure but wrong</th><th>○ Guess but right</th><th>Typical time</th></tr>${R.bySub.map(s=>`<tr><td>${esc(s.k)}</td><td>${s.n}</td><td>${s.n<IC.MIN.acc?'<span class="sub">n/a</span>':pc(s.acc)}</td><td>${s.sureWrong}</td><td>${s.guessRight}</td><td>${s.refMs?IC.fmtMs(s.refMs)+` <span class="sub">(${s.ref})</span>`:"—"}</td></tr>`).join("")}</table></div>`,"Counts are per subject from the tiers above. 'Typical time' is the reference used for that subject: its own median when at least "+S4.AC.MINREF+" answered questions have a time, otherwise the whole-paper median.",IC.badge("inferred",IC.lvl(R.n),R.n))}
function across(N){const A=S4.all(N);
 if(A.papers<2)return anCard("Across your mocks",`<div class="sub">Needs at least 2 papers taken under the same condition (${esc(A.label)}). You have ${A.papers} usable so far (insufficient data).</div>`,"Only papers with the same exam condition are combined (full-length, part test, practice and retest are never mixed).");
 return anCard("Across your mocks · "+esc(A.label),`<div class="sub">${A.papers} papers, ${A.total} answered questions combined.</div><div class="wrap"><table><tr><th>Behaviour</th><th>Answers</th><th>Correct</th><th>Evidence</th></tr>${A.rows.map(t=>`<tr><td>${t.sym} ${t.name}</td><td>${t.n}</td><td>${t.n<IC.MIN.acc?'<span class="sub">n/a</span>':pc(t.acc)}</td><td>${anLv(t.n)}</td></tr>`).join("")}</table></div>`,"Sums the same tiers over every paper taken under the same exam condition (interrupted papers are left out when your settings exclude them).",IC.badge("inferred",IC.lvl(A.total),A.total))}
window.anAutoConf=function(N){
 const R=S4.autoconf(N);
 const intro=`<div class="an-lead"><h3>Auto-confidence</h3><div class="sub">How sure you probably were on each answer, worked out from what the exam recorder already saw — no buttons to tap. ${IC.badge("inferred")}</div></div>`;
 if(!R.ok)return intro+anCard("Not enough behaviour data",`<div class="sub">${esc(R.why)}</div>`,how);
 return intro
  +`<div class="an-grp"><h4>1 · How sure you probably were</h4><div class="sub">${R.n} answered questions, sorted by what you did while answering.</div></div>`
  +tiles(R)+anCard("Share of answers",stack(R),how,IC.badge("inferred",IC.lvl(R.n),R.n))
  +`<div class="an-grp"><h4>2 · Risk checks</h4><div class="sub">The two places where feeling sure and being right come apart.</div></div>`
  +overconf(R)+lucky(R)
  +`<div class="an-grp"><h4>3 · Does it hold up?</h4><div class="sub">Whether your behaviour actually told you what was safe.</div></div>`
  +predict(R)+bySub(R)+across(N)
  +anCard("How the rules work",`<div class="sub">${esc(how)}</div>`);
};
const t0=window.anTime||anTime;
anTime=function(N,k){if(k=="autoconf")return window.anAutoConf(N);return t0(N,k)};
})();
