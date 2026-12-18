/* js/s3-ui.js — Stage 3 screens. Wraps (never rewrites) the existing renderers:
   - Universal Command Search panel (slide-down, every screen, paper-aware inside the analysis)
   - Analysis 01 · Executive Summary: new subsections Marks leak / Black box / Parallel universe / Time machine + compact leak card
   - Revision list view (starred + added-to-revision questions) */
Object.assign(S3,{
 ui:{open:false,q:"",ctx:null,more:{},acts:[],tm:2.5},
 reg(f){S3.ui.acts.push(f);return"S3.run("+(S3.ui.acts.length-1)+")"},
 run(i){const f=S3.ui.acts[i];if(f)try{f()}catch(e){console.error(e);IC.logIssue("s3 action: "+e.message)}},
 toast(t){const el=document.getElementById("s3toast");if(!el)return;el.textContent=t;el.classList.add("on");clearTimeout(S3._tt);S3._tt=setTimeout(()=>el.classList.remove("on"),1800)},
 curAid(){return(typeof V!="undefined"&&V=="mta"&&typeof MTA!="undefined"&&S.mt.some(a=>a.id==MTA))?MTA:null},
 /* ---------- navigation helpers ---------- */
 toAttempt(aid,sec,sub,extra){MTA=aid;MTAT="ov";V="mta";AN.id=aid;AN.leg=MTAT;AN.sec=sec;AN.sub[sec]=sub;AN.drill=null;AN.rpMore=0;if(extra)extra();BN=Math.max(BN,300);S3.close();R();try{window.scrollTo(0,0)}catch(e){}},
 lastAid(){const a=S.mt.slice().sort((x,y)=>x.ts-y.ts).pop();return a?a.id:null},
 openQ(it){S3.toAttempt(it.aid,"perf","qx",()=>{MTQF="all";MTQC=it.ch&&it.ch!="—"?it.ch:"";S3.hl={aid:it.aid,n:it.n}});setTimeout(S3.flash,60);setTimeout(S3.flash,300)},
 flash(){const h=S3.hl;if(!h)return;const bs=[...document.querySelectorAll("#anBody .g")].find(g=>{const b=g.querySelector("b");return b&&b.textContent=="Q"+h.n});if(bs){bs.classList.add("s3-hl");try{bs.scrollIntoView({block:"center",behavior:"auto"})}catch(e){}S3.hl=null}},
 retry(it){S3.close();mtMkRetest("Search retry · Q"+it.n+" · "+it.ch,[[it.tid,it.n]])},
 openCh(it){const aid=S3.curAid()||S3.lastAid();if(!aid){S3.close();return go("p6graph")}S3.toAttempt(aid,"miss","pri",()=>{AN.drill=it.k})},
 /* ---------- the actions of one result ---------- */
 actions(it){const A=[],a=(l,f,keep)=>A.push({l,f,keep});
  if(it.type=="q"){const sr=!!S3.st().star[it.qid],rv=!!S3.st().rev[it.qid];a("Open",()=>S3.openQ(it));a("Retry",()=>S3.retry(it));a(sr?"★ Starred":"☆ Star",()=>{const on=S3.toggle("star",it.qid);S3.toast(on?"Starred":"Star removed");S3.render()},1);a(rv?"✓ In revision":"+ Revise",()=>{const on=S3.toggle("rev",it.qid);S3.toast(on?"Added to revision list":"Removed from revision list");S3.render()},1)}
  else if(it.type=="ch"){a("Drill-down",()=>S3.openCh(it));a("Practise",()=>{S3.close();mtPractise(it.s,it.ch)})}
  else if(it.type=="an")a("Open",()=>{const aid=S3.curAid()||S3.lastAid();if(!aid){S3.close();return alert("Take or import a mock first.")}S3.toAttempt(aid,it.sec,it.sub)});
  else if(it.type=="mock")a("Open analysis",()=>S3.toAttempt(it.aid,"sum","main"));
  else if(it.type=="mv")a("Open vault",()=>{S3.close();go("vault")});
  else if(it.type=="note")a("Open notes",()=>{S3.close();P6.st.nt={kind:"ch",q:"",target:it.key};go("p6notes")});
  else if(it.type=="fc")a("Open cards",()=>{S3.close();try{CF.lib="all";CF.sub="all";CF.tag="";CF.star=false;CF.vf="all";CF.q=S3.ui.q}catch(e){}go("cards")});
  else if(it.type=="rc")a("Recall it",()=>{S3.close();start("search",[it.q])});
  else if(it.type=="ms")a("Open mission",()=>{S3.close();go("p6now")});
  return A},
 /* ---------- search panel ---------- */
 mount(){if(document.getElementById("s3p"))return;const d=document.createElement("div");d.id="s3p";d.innerHTML=`<div id="s3bd" onclick="S3.close()"></div><div id="s3pn" role="dialog" aria-label="Search" aria-modal="true"><div class="s3row"><input id="s3q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Search anything… e.g. wrong questions chem time" oninput="S3.input(this.value)" aria-label="Search"><button id="s3mic" class="s3b" onclick="S3.voice()" aria-label="Voice search" hidden>🎤</button><button class="s3b" onclick="S3.close()" aria-label="Close search">✕</button></div><div id="s3ctx" class="s3sub"></div><div id="s3r"></div></div><div id="s3toast" role="status"></div>`;document.body.appendChild(d);
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(SR)document.getElementById("s3mic").hidden=false;
  document.addEventListener("keydown",e=>{if(e.key=="Escape"&&S3.ui.open){e.preventDefault();S3.close()}if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()=="k"){e.preventDefault();e.stopImmediatePropagation();S3.ui.open?S3.close():S3.open()}},true);
  /* back gesture: handled by NB (nav-back.js) layer; plain-browser fallback below */if(!window.NB)window.addEventListener("popstate",()=>{if(S3.ui.open)S3.close(true)});
  S3.fab()},
 fab(){if(document.getElementById("s3fab"))return;const b=document.createElement("button");b.id="s3fab";b.setAttribute("aria-label","Search everything");b.innerHTML="🔎";b.onclick=()=>S3.open();document.body.appendChild(b)},
 open(o){S3.mount();const aid=(o&&o.ctx)||S3.curAid();S3.ui.ctx=aid?{aid}:null;S3.ui.open=true;S3.ui.more={};const p=document.getElementById("s3p");p.classList.add("on");document.body.classList.add("s3-on");
  if(window.NB)S3.ui.layer=NB.openLayer(()=>S3.close(true));else try{history.pushState({s3:1},"")}catch(e){}
  const i=document.getElementById("s3q");i.value=S3.ui.q||"";S3.ctxLine();S3.render();setTimeout(()=>{try{i.focus();i.select()}catch(e){}},30)},
 close(fromPop){if(!S3.ui.open)return;S3.ui.open=false;const p=document.getElementById("s3p");if(p)p.classList.remove("on");document.body.classList.remove("s3-on");S3.recent(S3.ui.q);if(!fromPop){if(window.NB&&S3.ui.layer!=null)NB.closeLayer(S3.ui.layer);else try{if(history.state&&history.state.s3)history.back()}catch(e){}}S3.ui.layer=null;},
 ctxLine(){const el=document.getElementById("s3ctx");if(!el)return;const a=S3.ui.ctx&&S.mt.find(x=>x.id==S3.ui.ctx.aid);el.innerHTML=a?`Paper-aware: results from <b>${esc(a.name)}</b> rank first. <button class="s3lnk" onclick="S3.ui.ctx=null;S3.ctxLine();S3.render()">search everything</button>`:""},
 input(v){S3.ui.q=v;S3.ui.more={};clearTimeout(S3._it);S3._it=setTimeout(S3.render,40)},
 setQ(v){S3.ui.q=v;S3.ui.more={};const i=document.getElementById("s3q");if(i){i.value=v;i.focus()}S3.render()},
 voice(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;try{const r=new SR();r.lang="en-IN";r.interimResults=false;r.onresult=e=>{const t=e.results[0][0].transcript;S3.setQ(t)};r.onerror=()=>S3.toast("Voice search unavailable");r.start();S3.toast("Listening…")}catch(e){S3.toast("Voice search unavailable")}},
 cmds(q){const P=S3.parse(q),w=S3.norm(q).split(" ").filter(Boolean);if(!w.length)return[];let C=[];try{C=P6.cmds()}catch(e){}
  C=C.concat([{t:"Open Marks Leak Report (last paper)",k:"marks leak report where marks went lost",ic:"💧",f:()=>{const a=S3.curAid()||S3.lastAid();a?S3.toAttempt(a,"sum","leak"):alert("No mock yet.")}},{t:"Open Black Box Crash Report (last paper)",k:"black box crash report cause chain",ic:"📦",f:()=>{const a=S3.curAid()||S3.lastAid();a?S3.toAttempt(a,"sum","black"):alert("No mock yet.")}},{t:"Revision list & starred questions",k:"revision list starred saved questions revise",ic:"★",f:()=>go("s3rev")}]);
  const hit=C.filter(c=>{const t=S3.norm(c.t+" "+c.k);return P.verb?w.filter(x=>x!=P.verb).every(x=>t.includes(x)||(P.verb&&t.includes(P.verb))):w.every(x=>t.includes(x))});return(P.verb?hit:hit.slice(0,3)).slice(0,5)},
 row(it,P,maxT){const ac=S3.actions(it);let pv="",sub="";
  if(it.type=="q"){sub=`${esc(it.ch||"")} · ${esc(it.an||"")}`;if(it.t>0)pv=`<div class="s3bar" title="${IC.fmtMs(it.t)}"><i style="width:${Math.max(3,it.t/Math.max(1,maxT)*100)}%"></i></div>`}
  else if(it.type=="ch"){sub=esc(it.sub);if(it.acc!=null)pv=`<div class="s3bar acc"><i style="width:${Math.max(3,it.acc)}%"></i></div>`}
  else sub=esc(it.sub||it.sub2||"");
  const why=S3.why(it,P);
  return`<div class="s3it"><div class="s3tt">${esc(it.type=="q"?("Q"+it.n+" · "+(it.tp&&it.tp!="—"?it.tp:it.ch)):it.t)}</div><div class="s3sub">${sub}</div>${why?`<div class="s3why">${esc(why)}</div>`:""}${pv}<div class="s3ac">${ac.map(x=>`<button class="s3a" onclick="${S3.reg(x.f)}">${esc(x.l)}</button>`).join("")}</div></div>`},
 render(){const el=document.getElementById("s3r");if(!el)return;S3.ui.acts=[];const q=(S3.ui.q||"").trim();let h="";
  if(!q){const rc=S3.st().recent;h+=`<div class="s3h">Try</div><div class="s3chips">${["Wrong questions","Slowest questions","Weakest chapter","Today's mission","Negative marking","Retest wrong"].map(t=>`<button class="s3c" onclick="S3.setQ(${esc(JSON.stringify(t)).replace(/"/g,"&quot;")})">${esc(t)}</button>`).join("")}</div>`;
   if(rc.length)h+=`<div class="s3h">Recent</div><div class="s3chips">${rc.map(t=>`<button class="s3c r" onclick="S3.setQ(${esc(JSON.stringify(t)).replace(/"/g,"&quot;")})">${esc(t)}</button>`).join("")}</div>`;
   h+=`<div class="s3h">Quick actions</div>${[["Start equation recall","start recall"],["Open last report","open last report"],["Retest wrong questions","retest wrong"],["Marks leak report","marks leak"]].map(([t,q2])=>`<button class="s3c" onclick="S3.setQ('${q2}')">${t}</button>`).join("")}<div class="s3sub" style="margin-top:10px">Understands plain words: “wrong chem time”, “skipped physics”, “thermodynmics” (typos ok), “open last report”.</div>`;
   el.innerHTML=h;return}
  let r;try{r=S3.search(q,S3.ui.ctx)}catch(e){console.error(e);IC.logIssue("search: "+e.message);el.innerHTML=`<div class="s3it"><div class="s3tt">Search hit a problem</div><div class="s3sub">${esc(e.message)}. Your data is untouched.</div></div>`;return}
  const cm=S3.cmds(q);
  if(r.P.fixes.length)h+=`<div class="s3sub">Showing results for ${r.P.fixes.map(f=>"<b>"+esc(f[1])+"</b> (you typed "+esc(f[0])+")").join(", ")}</div>`;
  const chips=[...r.P.status.map(s=>s),...(r.P.subject?[r.P.subject]:[]),...r.P.metrics,...(r.P.weak?["weakest"]:[]),...r.P.free];
  if(chips.length)h+=`<div class="s3sub">Understood as: ${chips.map(c=>`<span class="s3k">${esc(c)}</span>`).join(" ")}${r.P.targets.length?" → "+r.P.targets.map(esc).join(", "):""}</div>`;
  if(cm.length)h+=`<div class="s3h">Commands</div>`+cm.map(c=>`<button class="s3it s3cmd" onclick="${S3.reg(()=>{S3.close();c.f()})}"><span>${c.ic||"›"}</span> ${esc(c.t)}</button>`).join("");
  r.groups.forEach(g=>{const n=S3.ui.more[g.type]||5,L=g.items.slice(0,n),mx=Math.max(1,...L.map(x=>x.t||0));
   h+=`<div class="s3h">${g.name} <span class="s3n">${g.count}</span></div>`+L.map(it=>S3.row(it,r.P,mx)).join("")+(g.count>n?`<button class="s3c" onclick="S3.ui.more['${g.type}']=${n+10};S3.render()">Show ${Math.min(10,g.count-n)} more</button>`:"")});
  if(!r.total&&!cm.length)h+=`<div class="s3it"><div class="s3tt">No match for “${esc(q)}”</div><div class="s3sub">Try a chapter name, “wrong questions”, “slow chem” or “open last report”. Typos are tolerated.</div><div class="s3chips">${["Wrong questions","Weakest chapter","Marks leak"].map(t=>`<button class="s3c" onclick="S3.setQ('${t}')">${t}</button>`).join("")}</div></div>`;
  else h+=`<div class="s3sub s3foot">${r.total} result(s) · ${r.ms} ms · local, rule-based ranking: text match + intent + open paper + recency + how often missed + chapter weakness.</div>`;
  el.innerHTML=h}
});
/* =================================================================================== ANALYSIS: new subsections */
(function(){
 const SEC=AN_SECS[0];SEC.subs=[["main","Summary"],["leak","Marks leak"],["black","Black box"],["par","Parallel universe"],["tm","Time machine"],["classic","Classic overview"],["coach","Coach insights"]];
 const how=t=>anHow(t),sub=t=>`<div class="sub">${t}</div>`;
 const pill=(k,n)=>IC.badge(k,IC.lvl(n==null?5:n,3),n);
 const fixBtn=(sec,sb,l)=>`<button class="btn s s3fix" onclick="AN.sec='${sec}';AN.sub['${sec}']='${sb}';AN.drill=null;R();try{scrollTo(0,0)}catch(e){}">Fix it → ${esc(l)}</button>`;
 const stack=(l1)=>{const t=Math.max(1e-9,l1.lost);return`<div class="s3stack" role="img" aria-label="Where marks went"><i class="un" style="width:${l1.un/t*100}%"></i><i class="fw" style="width:${l1.fw/t*100}%"></i><i class="ng" style="width:${l1.ng/t*100}%"></i></div><div class="s3leg"><span><i class="un"></i>Unattempted ${S3.r1(l1.un)}</span><span><i class="fw"></i>Forgone on wrong ${S3.r1(l1.fw)}</span><span><i class="ng"></i>Negative penalty ${S3.r1(l1.ng)}</span></div>`};
 const headline=L=>`You lost <b>${S3.r1(L.lost)}</b> of ${L.max} marks. <b>${S3.r1(L.l1.un)}</b> were never scored (unattempted), <b>${S3.r1(L.l1.fw)}</b> were forgone on wrong answers and <b>${S3.r1(L.l1.ng)}</b> were negative marking.`;
 const leakFull=N=>{const L=S3.leak(N);if(!(L.lost>0))return anEmpty("Full marks — there is nothing to leak in this paper.");
  return anCard("Marks Leak Report",`<div class="s3big">${headline(L)}</div>${IC.badge("measured")}${stack(L.l1)}${L.l1.ok?"":`<div class="sub" style="color:var(--no)">⚠ The three parts do not add up to the marks lost — please report this paper.</div>`}`,"Level 1 — measured: unattempted marks + marks forgone on wrong answers + negative penalty = max marks − score ("+L.l1.sum+" = "+S3.r1(L.lost)+").")
  +anCard("Why — the leaks (rule-based)",L.leaks.length?L.leaks.map(k=>`<div class="s3leak"><div class="s3lh"><b>${esc(k.name)}</b><span class="s3lm">${S3.r1(k.marks)} marks · ${Math.round(k.share)}%</span></div><div class="s3bar"><i style="width:${Math.min(100,k.share)}%"></i></div><div class="sub">${k.nq} question(s)${k.rows.length?": "+k.rows.slice(0,10).map(n=>"Q"+n).join(", ")+(k.rows.length>10?" …":""):""}</div><div>${IC.badge("inferred",k.lvl,k.nq)}</div>${fixBtn(k.fix.sec,k.fix.sub,k.fix.lab)}</div>`).join("")+`<div class="sub">Leaks add up to ${L.sumL2} of ${S3.r1(L.lost)} marks (each question counted once).</div><div class="sub"><b>Causes are rule-based inferences, not proof.</b> You can confirm or change any cause in 04·A Classification — the report then follows your confirmation.</div>`:anEmpty("No leak could be assigned."),L.how)};
 const leakCompact=N=>{const L=S3.leak(N);if(!(L.lost>0))return"";const top=L.leaks.slice(0,3);return`<div class="g an-card s3compact"><div class="t1">Marks Leak <span class="an-bd">${IC.badge("measured")}</span></div><div class="s3big">${headline(L)}</div>${stack(L.l1)}${top.length?`<div class="sub">Biggest causes (inferred): ${top.map(k=>`<b>${esc(k.name)}</b> ${S3.r1(k.marks)}`).join(" · ")}</div>`:""}<button class="btn s s3fix" onclick="AN.sub['sum']='leak';R()">Full leak report →</button></div>`};
 const black=N=>{const B=S3.blackbox(N);let h=anCard("Black Box Crash Report",`<div class="sub">An investigation of one paper: not a list of problems but how one thing led to the next, built from your recorded timeline. ${IC.badge("inferred")}</div>`,B.how);
  if(!B.ok)h+=anCard("Cause chain",`<div class="s3big">No clear chain found.</div><div class="sub">No subject or question met the thresholds for a trigger followed by a measurable consequence in this paper. That is an honest result, not a gap in the analysis.</div>`);
  B.chain.forEach(c=>{h+=anCard("Chain · "+esc(c.trigger),`<ol class="s3chain">${c.links.map(l=>`<li class="${l.kind}">${esc(l.txt)}</li>`).join("")}</ol><div class="s3big">${c.cost!=null?`<b>${c.cost}</b> marks were lost on the downstream questions (measured)`:""}${c.recoverable!=null&&c.recoverable>0?` · about <b>${c.recoverable}</b> plausibly recoverable (estimate)`:""}.</div>${IC.badge("inferred")}<div class="sub">Supported by the timeline — correlation within one paper, not proof.</div>`)});
  h+=anCard("The black box — top 3 time sinks",B.sinks.length?`<div class="wrap"><table><tr><th>Q</th><th>Subject</th><th>Time</th><th>× median</th><th>Result</th></tr>${B.sinks.map(x=>`<tr><td>${x.n}</td><td>${esc(x.s)}</td><td>${IC.fmtMs(x.t)}</td><td>${x.ratio?S3.r1(x.ratio)+"×":"—"}</td><td>${esc(x.status)} ${x.marks>0?"+":""}${x.marks}</td></tr>`).join("")}</table></div>`+IC.badge("measured"):anEmpty("No question times were recorded."),"The three questions with the largest recorded time. Measured directly from the visit log.");
  return h};
 const par=N=>{const P=S3.parallel(N);if(!P.ok)return anCard("Parallel Universe Score",`<div class="s3big">${esc(P.why)}</div>`,"Needs other attempts to learn from: this paper cannot grade itself.");
  const mx=Math.max(...P.hist),W=300,H=90,bw=W/P.hist.length;const ax=Math.max(0,Math.min(W,(P.actual-P.lo)/(P.hi-P.lo||1)*W));
  const svg=`<svg viewBox="0 0 ${W} ${H+16}" class="s3hist" role="img" aria-label="Distribution of simulated scores">${P.hist.map((v,i)=>`<rect x="${i*bw+1}" y="${H-v/mx*H}" width="${bw-2}" height="${v/mx*H}" rx="2" fill="var(--a)" opacity=".55"/>`).join("")}<line x1="${ax}" x2="${ax}" y1="0" y2="${H}" stroke="var(--no)" stroke-width="2"/><text x="${Math.min(W-2,Math.max(2,ax))}" y="${H+12}" font-size="9" fill="var(--tx)" text-anchor="${ax>W*.8?"end":ax<W*.2?"start":"middle"}">you: ${P.actual}</text></svg>`;
  return anCard("Parallel Universe Score",`<div class="s3big">Your usual level on this paper is <b>${P.p10}–${P.p90}</b> (middle ${P.p50}); the <b>${P.actual}</b> you scored was ${esc(P.verdict)}.</div>${IC.badge("estimated",IC.lvl(P.covered,5),P.covered)}${svg}<div class="sub">Your score sits at the ${P.pctile}th percentile of ${P.runs} simulated replays · mean ${P.mean} · ${P.covered} questions covered, ${P.excluded} excluded (real marks kept) · learned from ${P.papers} other paper(s).</div>`,P.how)};
 const tm=N=>{const T=S3.timemachine(N,S3.ui.tm);if(!T.ok)return anCard("Time Machine Score",`<div class="s3big">${esc(T.why)}</div>`);const tbl=S3.timemachineTable(N);
  return anCard("Time Machine Score",`<div class="s3big">With a simple rule — stop any question after ${T.k}× your median time (${IC.fmtMs(T.cap)}) — you would have scored about <b>${T.mid}</b> (range ${T.lo}–${T.hi}) instead of <b>${T.actual}</b>.</div>${IC.badge("estimated",IC.lvl(T.pick.length+T.stop.length,3),T.stop.length)}<div class="sub">Replay of what you did: ${T.measured} (${T.lostCor?"−"+T.lostCor+" correct answers you would have cut, ":""}${T.avoid?"+"+T.avoid+" penalty avoided":"no penalty avoided"}). Saved ${T.savedMin} min; ${T.usedMin} min re-invested in ${T.pick.length} unattempted question(s).</div>`,T.how)
  +anCard("Sensitivity (the rule is fixed in advance)",`<div class="s3chips">${[2,2.5,3].map(k=>`<button class="s3c ${S3.ui.tm==k?"on":""}" onclick="S3.ui.tm=${k};R()">${k}× median</button>`).join("")}</div><div class="wrap"><table><tr><th>Cap</th><th>Questions capped</th><th>Replay only</th><th>With re-invested time</th></tr>${tbl.map(r=>r.why?`<tr><td>${r.k}×</td><td colspan="3">${esc(r.why)}</td></tr>`:`<tr><td>${r.k}× (${IC.fmtMs(r.cap)})</td><td>${r.n}</td><td>${r.measured}</td><td>${r.mid} (${r.lo}–${r.hi})</td></tr>`).join("")}</table></div>`)
  +anCard("Questions to stop early",T.stop.length?`<div class="wrap"><table><tr><th>Q</th><th>Subject</th><th>Time</th><th>Result</th><th>Effect</th></tr>${T.stop.map(x=>`<tr><td>${x.n}</td><td>${esc(x.s)}</td><td>${IC.fmtMs(x.t)}</td><td>${esc(x.status)}</td><td>${x.eff>0?"+":""}${S3.r1(x.eff)}</td></tr>`).join("")}</table></div>`:anEmpty("No question exceeded the cap."))
  +anCard("Questions to attempt instead",T.pick.length?`<div class="wrap"><table><tr><th>Q</th><th>Chapter</th><th>Expected marks</th><th>Est. min</th></tr>${T.pick.map(p=>`<tr><td>${p.n}</td><td>${esc(p.ch)}${p.src=="subject"?" <span class=sub>(subject accuracy)</span>":""}</td><td>${S3.r1(p.ev)} (${S3.r1(Math.max(0,p.lo))}–${S3.r1(p.hi)})</td><td>${S3.r1(p.tm/6e4)}</td></tr>`).join("")}</table></div>`:anEmpty("No unattempted question had positive expected value with the saved time, or there is no evidence from other papers for them."))};
 const old=anSum;
 anSum=function(N,k){
  if(k=="leak")return leakFull(N);if(k=="black")return black(N);if(k=="par")return par(N);if(k=="tm")return tm(N);
  let h=old(N,k);if(k=="main"){try{const c=leakCompact(N);if(c){const i=h.indexOf('<div class="g an-hero">');h=i>=0?h.slice(0,i)+c+h.slice(i):c+h}}catch(e){IC.logIssue("leak compact: "+e.message)}}return h};
 /* search icon inside the analysis section header */
 const nav0=anNav;anNav=function(){const h=nav0();return h.replace('<div class="an-h2">','<div class="an-h2"><button class="s3-ah" onclick="S3.open({ctx:MTA})" aria-label="Search this paper">🔎 Search this paper</button>')};
 /* revision list view */
 const rv=()=>{const st=S3.st(),ids=[...new Set([...Object.keys(st.rev),...Object.keys(st.star)])];const by=new Map();IC.all().forEach(n=>n.Q.forEach(x=>{const id=S3.qid(x);if(ids.includes(id))by.set(id,{x,n})}));
  const rows=ids.map(id=>({id,r:by.get(id)})).filter(o=>o.r);
  return`<h1>Revision list</h1><div class="g"><div class="sub">Questions you starred or added from search. Retesting creates a new derived test; your original papers are never modified.</div></div>`+(rows.length?`<button class="btn" onclick="S3.retestList()">Retest these ${rows.length} question(s)</button>`+rows.map(({id,r})=>`<div class="g"><div class="t1">Q${r.x.n} · ${esc(r.x.q.ch)} <span class="sub">${esc(r.x.s)}</span></div><div class="sub">${esc(r.n.a.name)} · ${r.x.status} · ${IC.fmtMs(r.x.t)} ${st.star[id]?"· ★":""}${st.rev[id]?"· in revision":""}</div><button class="btn s" style="width:auto" onclick="S3.unlist('${id}')">Remove</button></div>`).join(""):`<div class="g"><div class="sub">Nothing yet. Search for questions, then tap ☆ Star or + Revise.</div></div>`)};
 S3.unlist=id=>{const s=S3.st();delete s.star[id];delete s.rev[id];save();R()};
 S3.retestList=()=>{const st=S3.st(),ids=new Set([...Object.keys(st.rev),...Object.keys(st.star)]),refs=[];const seen=new Set();IC.all().slice().reverse().forEach(n=>n.Q.forEach(x=>{const id=S3.qid(x);if(ids.has(id)&&!seen.has(id)){seen.add(id);refs.push([n.a.tid,x.q.n])}}));mtMkRetest("Revision list · "+day(),refs)};
 const rvReg=regViews;regViews=function(){rvReg();Object.assign(VIEWS,{s3rev:rv})};
 NAVT.forEach(n=>{if(n[0]=="ana")n[3].push("s3rev")});
 const pi=P6.items;P6.items=()=>[["🔎","Universal search","finds anything, understands intent","S3.open()"],["★","Revision list","starred & revision questions","go('s3rev')"],...pi()];
 /* hook: after every render, make sure the search button exists and is hidden during a live exam */
 const R0=R;R=function(){R0.apply(this,arguments);try{S3.mount();S3.flash()}catch(e){console.error(e)}};
 if(typeof document!="undefined"){if(document.readyState!="loading")setTimeout(()=>{try{S3.mount()}catch(e){}},0);else document.addEventListener("DOMContentLoaded",()=>{try{S3.mount()}catch(e){}})}
})();
