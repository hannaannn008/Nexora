/* js/s4-dna-ui.js - Stage 4 module 3 (B4): "K · Mock DNA" inside 06 Historical Intelligence.
   Presentation only; every number comes from S4D (s4-dna.js) and the Intelligence Core. Layout-v2 pattern: grouped headings, cards, no sideways scrolling. */
(function(){
const sec=AN_SECS.find(s=>s.id=="hist");
if(sec&&!sec.subs.some(x=>x[0]=="dna"))sec.subs.push(["dna","K · Mock DNA"]);
const S4DU={cmp:null,nm:false,note:""};window.S4DU=S4DU;
const F=S4D.fmt,dt=n=>new Date(n.a.ts).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}),lab=n=>esc((n.a.name||"Mock")+" · "+dt(n));
const how="Five traits, each a 0-100 index calculated from what the exam recorder measured. "+S4D.AX.map(a=>a.name+": "+a.how).join(" ")+" A trait with too little data is not drawn. Nothing here is a percentile, a rank or a prediction.";
const SYM={up:"▲ higher",down:"▼ lower",same:"＝ about the same"};
function tiles(f){return`<div class="s4d-tiles">${f.axes.map(x=>`<div class="g s4d-tile"><div class="s4d-th"><span aria-hidden="true">${x.sym}</span><b>${x.name}</b></div>${x.val==null?`<div class="s4d-v s4d-nv">n/a</div><div class="sub">${esc(x.why)}</div><div class="s4d-bd">${IC.badge("calculated","insufficient",x.n)}</div>`
  :`<div class="s4d-v">${F(x.val)}<small>/100</small></div><div class="sub">${esc(x.raw)}</div><div class="s4d-bd">${IC.badge("calculated",x.lvl,x.n)}</div>`}<details class="an-how"><summary>How was this calculated?</summary><div>${esc(x.how)}</div></details></div>`).join("")}</div>`}
function legend(two){return`<div class="s4d-key"><span><i class="s4d-k0"></i>● solid line = this mock</span>${two?`<span><i class="s4d-k1"></i>■ dashed line = compared mock</span>`:""}</div>`}
function radar(list){return`<div class="s4d-radar">${S4D.svg(list,{label:"Mock DNA radar. "+S4D.alt(list)})}</div>${legend(list.length>1)}<div class="sub s4d-alt">${esc(S4D.alt(list))}</div>`}
function compare(N,f,peers){const others=peers.filter(n=>n.id!=N.id);
 if(!others.length)return anCard("Compare with another mock",`<div class="sub">Needs at least 2 papers taken under the same condition (${esc(IC.CONDN[N.cond.kind]||N.cond.kind)}). You have ${peers.length} usable so far (insufficient data). Full-length, part, practice and retest papers are never compared with each other.</div>`,"Only papers with the same exam condition are compared; interrupted papers are left out when your settings exclude them.");
 let M=others.find(n=>n.id==S4DU.cmp)||others[others.length-1];S4DU.cmp=M.id;const g=S4D.fp(M),
  pick=`<label class="s4d-pick">Compare with <select class="an-in" onchange="S4DU.cmp=this.value;R()">${others.slice().reverse().map(n=>`<option value="${esc(n.id)}" ${n.id==M.id?"selected":""}>${lab(n)}</option>`).join("")}</select></label>`;
 if(!g.ok)return anCard("Compare with another mock",pick+`<div class="sub">${esc(g.why)}</div>`,how);
 const d=S4D.diff(f,g);
 return anCard("Compare with another mock",pick+radar([{fp:f,tag:"This mock"},{fp:g,tag:"Compared mock"}])
  +`<div class="wrap"><table><tr><th>Trait</th><th>This</th><th>Other</th><th>Change</th></tr>${d.map(r=>r.d==null?`<tr><td>${r.sym} ${r.name}</td><td colspan="3"><span class="sub">insufficient data in one of the two mocks</span></td></tr>`
   :`<tr><td>${r.sym} ${r.name}</td><td>${F(r.a)}</td><td>${F(r.b)}</td><td>${SYM[r.dir]}${r.dir=="same"?"":" ("+(r.d>0?"+":"−")+F(Math.abs(r.d))+")"}</td></tr>`).join("")}</table></div>`
  +`<div class="sub">"About the same" = a difference under ${S4D.C.SAME} index points, a fixed display rule. A change is not proof of improvement: different papers have different questions.</div>`,how,IC.badge("calculated"))}
function series(N,peers){if(peers.length<2)return anCard("Your mocks over time",`<div class="sub">Needs at least 2 papers under the same condition to show how your fingerprint moves (insufficient data).</div>`);
 const L=peers.slice(-8),rows=L.map(n=>{const f=S4D.fp(n);return`<tr${n.id==N.id?' class="s4d-cur"':""}><td>${lab(n)}${n.id==N.id?" <b>◀ this</b>":""}</td>${f.axes.map(x=>`<td>${x.val==null?'<span class="sub">n/a</span>':F(x.val)}</td>`).join("")}</tr>`}).join("");
 return anCard("Your mocks over time · "+esc(IC.CONDN[N.cond.kind]||N.cond.kind),`<div class="wrap"><table><tr><th>Mock</th>${S4D.AX.map(a=>`<th title="${a.name}">${a.sym}</th>`).join("")}</tr>${rows}</table></div><div class="sub">⚡ Speed · 🎯 Accuracy · 🎲 Risk · 🔋 Stamina · 🔄 Recovery. ${peers.length>8?"Showing the latest 8 of "+peers.length+". ":""}Index 0-100; n/a = not enough data in that paper.</div>`,how,IC.badge("calculated",IC.lvl(peers.length,2),peers.length))}
S4DU.save=async function(){const N=IC.norm(S.mt.find(a=>a.id==MTA)),peers=N?S4D.peers(N):[],M=peers.find(n=>n.id==S4DU.cmp&&n.id!=N.id);
 S4DU.nm=!!(document.getElementById("s4dNm")||{}).checked;const el=document.getElementById("s4dNote");const say=t=>{S4DU.note=t;if(el)el.textContent=t};
 if(!N)return say("Open a paper first.");
 try{const html=S4D.card(N,M,{name:S4DU.nm}),blob=new Blob([html],{type:"text/html"}),r=await saveBlob(S4D.cardName(N),"text/html",blob);
  say(r=="shared"?"Card ready to share.":r=="downloaded"?"Card saved: "+S4D.cardName(N):r=="cancelled"?"Card export cancelled.":"Card export failed - nothing was changed.")}
 catch(e){console.error(e);IC.logIssue("dna card: "+e.message);say("Card export failed: "+e.message)}};
function share(f){return anCard("Share the fingerprint",`<div class="sub">One small offline HTML card with the radar and the five numbers. It contains counts and percentages only: no question text, images, answers, chapters or settings.</div>
 <label class="s4d-chk"><input type="checkbox" id="s4dNm" ${S4DU.nm?"checked":""}> Include the paper's name</label>
 <button class="an-b s4d-save" onclick="S4DU.save()">⬇ Save fingerprint card</button><div class="sub" id="s4dNote" role="status" aria-live="polite">${esc(S4DU.note)}</div>`,"The card is generated on your phone from the numbers shown here. If a compared mock is selected above, it is drawn as a dashed line.")}
window.anDna=function(N){const f=S4D.fp(N),peers=S4D.peers(N),
 intro=`<div class="an-lead"><h3>Mock DNA</h3><div class="sub">Five traits of how this mock went — speed, accuracy, risk, stamina, recovery — as one shape you can compare. ${IC.badge("calculated")}</div></div>`;
 if(!f.ok)return intro+anCard("Not enough data for a fingerprint",`<div class="sub">${esc(f.why)}</div>`,how)+(f.axes.length?`<div class="an-grp"><h4>What was measured</h4></div>`+tiles(f):"");
 return intro+`<div class="an-grp"><h4>1 · This mock's fingerprint</h4><div class="sub">${esc(N.a.name||"Mock")} · ${dt(N)} · ${esc(IC.CONDN[N.cond.kind]||N.cond.kind)}</div></div>`
  +anCard("Radar",radar([{fp:f,tag:"This mock"}]),how,IC.badge("calculated",IC.lvl(f.valid,2),null))+tiles(f)
  +`<div class="an-grp"><h4>2 · Compare</h4><div class="sub">Against another mock taken under the same exam condition.</div></div>`+compare(N,f,peers)+series(N,peers)
  +`<div class="an-grp"><h4>3 · Share it</h4><div class="sub">A small offline file for a friend or teacher.</div></div>`+share(f)
  +anCard("How the fingerprint works",`<div class="sub">${esc(how)}</div>`)};
const h0=window.anHist;window.anHist=function(N,k){if(k=="dna")return window.anDna(N);return h0(N,k)};
})();
