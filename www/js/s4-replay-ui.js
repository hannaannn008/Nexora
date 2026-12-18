/* js/s4-replay-ui.js - Stage 4 module 2 (B1): the Replay Theater screen = subsection "L · Replay theater" inside 03 Time & Exam Behaviour.
   Presentation only; every number comes from S4R (s4-replay.js) and the Intelligence Core. Follows the Layout-v2 pattern (grouped headings,
   cards, sticky context bar, no sideways scrolling). Playback updates the existing DOM in place (no full re-render per frame). */
(function(){
const sec=AN_SECS.find(s=>s.id=="time");
if(sec&&!sec.subs.some(x=>x[0]=="theater"))sec.subs.push(["theater","L · Replay theater"]);
const X0=64,XW=928;
const r1=v=>v==null||!isFinite(v)?"—":Math.round(v*10)/10,F=S4R.fmt,$=id=>document.getElementById(id);
const S4T={aid:null,t:0,playing:false,speed:120,timer:0,last:0,stopAt:null,R:null,N:null,core:null,ev:[],ci:-2,clip:"all",ch:false,cs:"",ce:""};
window.S4T=S4T;
const SYM=(c)=>c.a&&c.mk?"▣":c.a?"●":c.mk?"◐":c.v?"○":"·";
const OUT={correct:"✔ right",wrong:"✘ wrong",unattempted:"○ no answer"};
const how=`The film replays what the exam recorder measured, on the exam clock (paused time is excluded): which question was open, every answer, change, clear, mark-for-review, subject switch and pause. `
 +`The running score is calculated with this paper's answer key and marking scheme, so it knows which answers were right even though you did not at the time. `
 +`A danger zone is a fixed rule: a ${S4R.DZ.WIN}-minute stretch in which at least ${Math.round(S4R.DZ.MINSHARE*100)}% of your active time (and at least ${S4R.DZ.MINMS/6e4} minutes) went to questions that finished with no marks (wrong or unanswered). `
 +`It marks where time and marks leaked, not why - the app cannot see what you were thinking. At most ${S4R.DZ.MAXN} zones are shown, never overlapping. The clip contains question numbers, subjects, times and outcomes only.`;
/* ---------- state ---------- */
S4T.load=function(N,R){if(S4T.aid==N.a.id&&S4T.R===R)return;S4T.stop();Object.assign(S4T,{aid:N.a.id,t:0,stopAt:null,R,N,core:S4R.core(R.D),ev:S4R.events(N),ci:-2,clip:"all",cs:"",ce:""})};
S4T.stop=function(){S4T.playing=false;S4T.stopAt=null;if(S4T.timer){clearInterval(S4T.timer);S4T.timer=0}const b=$("s4tPP");if(b){b.textContent="▶ Play";b.setAttribute("aria-label","Play the replay")}};
S4T.limit=()=>S4T.stopAt!=null?S4T.stopAt:S4T.R.end;
S4T.tick=function(){if(!$("s4tStage")){S4T.stop();return}const n=Date.now(),lim=S4T.limit();S4T.t=Math.min(lim,S4T.t+(n-S4T.last)*S4T.speed);S4T.last=n;S4T.paint();if(S4T.t>=lim){const z=S4T.stopAt!=null;S4T.stop();if(z)S4T.paint()}};
S4T.play=function(){if(S4T.playing)return;if(S4T.t>=S4T.limit()-50){S4T.t=S4T.stopAt!=null?S4T.t:0}S4T.playing=true;S4T.last=Date.now();S4T.timer=setInterval(S4T.tick,100);const b=$("s4tPP");if(b){b.textContent="⏸ Pause";b.setAttribute("aria-label","Pause the replay")}};
S4T.toggle=function(){S4T.playing?S4T.stop():S4T.play()};
S4T.seek=function(v){S4T.t=Math.max(0,Math.min(S4T.R.end,+v||0));S4T.stopAt=null;S4T.paint()};
S4T.speedSet=function(v){S4T.speed=+v||120;const e=$("s4tSpNote");if(e)e.textContent=S4T.spNote()};
S4T.spNote=()=>"Whole exam in "+F(S4T.R.end/S4T.speed);
S4T.starts=()=>S4T.R.D.segs.map(s=>s[0]);
S4T.step=function(d){const st=S4T.starts();S4T.stop();if(d>0){const x=st.find(v=>v>S4T.t+500);S4T.t=x==null?S4T.R.end:x}else{let x=null;st.forEach(v=>{if(v<S4T.t-1500)x=v});S4T.t=x==null?0:x}S4T.paint()};
S4T.stripClick=function(e){const el=e.currentTarget,r=el.getBoundingClientRect();if(!r.width)return;S4T.stop();S4T.t=Math.max(0,Math.min(S4T.R.end,(((e.clientX-r.left)/r.width*1000-X0)/XW)*S4T.R.end));S4T.paint()};
S4T.qjump=function(n){const l=S4T.R.D.segs.filter(s=>s[2]==n);if(!l.length){S4T.note("Q"+n+" was never opened in this attempt, so there is nothing to jump to.");return}S4T.stop();const nx=l.find(s=>s[0]>S4T.t+500)||l[0];S4T.t=nx[0];S4T.paint();S4T.note("")};
S4T.note=function(t){S4T.msg=t;const e=$("s4tNote");if(e)e.textContent=t};
S4T.zone=function(i){const z=S4T.R.zones[i];if(!z)return;S4T.stop();S4T.t=z.a;S4T.stopAt=z.b;S4T.paint();S4T.play()};
S4T.zoneGo=function(i){const z=S4T.R.zones[i];if(!z)return;S4T.stop();S4T.t=z.a;S4T.paint();const e=$("s4tStage");if(e)try{e.scrollIntoView({block:"start"})}catch(x){}};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S4T.playing)S4T.stop()});
/* ---------- painting (in place) ---------- */
S4T.paint=function(){const st=$("s4tStage");if(!st||!S4T.core)return false;const s=S4T.core.at(S4T.t),R=S4T.R,D=R.D;
 $("s4tClk").textContent=F(s.left);$("s4tEl").textContent=F(s.t)+" elapsed";$("s4tSc").textContent=s.score;
 $("s4tCur").textContent=s.cur?"Q"+s.cur:(s.done?"Done":"—");
 const q=s.cur?S4T.N.Q.find(x=>x.n==s.cur):null;
 $("s4tSub").textContent=q?q.s+(s.visitNo>1?" · visit "+s.visitNo:"")+" · "+F(s.onQ)+" on it":(s.done?"The exam ended here":"Between questions");
 $("s4tFin").textContent=q?"Final result of this question: "+OUT[q.status]+(q.status=="wrong"&&q.neg?" ("+q.neg+")":q.status=="correct"?" (+"+q.marks+")":""):"";
 $("s4tCnt").textContent="Answered "+s.ans+" · marked "+s.mk+" · visited "+s.vis+" of "+D.q.length;
 const cs=document.querySelectorAll("#s4tPal .s4c");s.cells.forEach((c,i)=>{const b=cs[i];if(!b)return;const k="s4c"+(c.v?" v":"")+(c.a?" a":"")+(c.mk?" m":"")+(s.cur==D.q[i].n?" cur":"");if(b.className!=k)b.className=k;const y=b.lastChild;if(y&&y.textContent!=SYM(c))y.textContent=SYM(c);b.title="Q"+D.q[i].n+": "+(c.a?"answered":c.v?"visited, not answered":"not visited yet")+(c.mk?", marked":"")});
 const x=X0+s.t/D.end*XW,L=$("s4tL");if(L){L.setAttribute("x1",x);L.setAttribute("x2",x)}
 const rg=$("s4tRg");if(rg){rg.value=Math.round(s.t);rg.setAttribute("aria-valuetext",F(s.t)+" elapsed, "+F(s.left)+" left")}
 let ci=-1;for(let i=0;i<S4T.ev.length;i++){if(S4T.ev[i].t<=s.t)ci=i;else break}
 if(ci!=S4T.ci){S4T.ci=ci;const cap=$("s4tCap");if(cap){const l=S4T.ev.slice(Math.max(0,ci-5),ci+1).reverse();cap.innerHTML=l.length?l.map((e,i)=>`<div class="s4t-ev${i==0?" now":""}"><span class="s4t-ts">${F(e.t)}</span><span class="s4t-g" aria-hidden="true">${e.g}</span><span>${esc(e.txt)}</span></div>`).join(""):`<div class="sub">Nothing has happened yet.</div>`}}
 return true};
/* ---------- markup ---------- */
function strip(R){const D=R.D,W=1000,lh=44,plot=D.subs.length*lh+10,H=plot+54,byN=Object.fromEntries(D.q.map(q=>[q.n,q])),lane=Object.fromEntries(D.subs.map((s,i)=>[s,i])),X=t=>(X0+t/D.end*XW).toFixed(1);
 let g=`<defs><pattern id="s4h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.5" height="8" fill="var(--no)"/></pattern></defs>`;
 D.subs.forEach((s,i)=>{g+=`<line x1="${X0}" x2="${W-8}" y1="${i*lh+lh+4}" y2="${i*lh+lh+4}" stroke="var(--bd)" opacity=".5"/><text x="2" y="${i*lh+32}" font-size="26" fill="var(--mu)">${esc(s.slice(0,4))}</text>`});
 R.zones.forEach((z,i)=>{const w=(z.b-z.a)/D.end*XW;g+=`<rect x="${X(z.a)}" y="0" width="${w.toFixed(1)}" height="${plot}" fill="var(--wn,#f59e0b)" opacity=".22" stroke="var(--wn,#f59e0b)" stroke-dasharray="6 4"/><text x="${(+X(z.a)+3).toFixed(1)}" y="${plot+26}" font-size="26" font-weight="700" fill="var(--wn,#f59e0b)">⚠ ${i+1}</text>`});
 D.segs.forEach(s=>{const q=byN[s[2]];if(!q)return;const w=Math.max(1.4,(s[1]-s[0])/D.end*XW),y=lane[q.s]*lh+14,o=q.o;
  g+=o=="c"?`<rect x="${X(s[0])}" y="${y}" width="${w.toFixed(1)}" height="26" fill="var(--ok)"/>`:o=="w"?`<rect x="${X(s[0])}" y="${y}" width="${w.toFixed(1)}" height="26" fill="url(#s4h)" stroke="var(--no)"/>`:`<rect x="${X(s[0])}" y="${y}" width="${w.toFixed(1)}" height="26" fill="none" stroke="var(--mu)"/>`});
 D.pz.forEach(p=>{g+=`<line x1="${X(p[0])}" x2="${X(p[0])}" y1="0" y2="${plot}" stroke="var(--mu)" stroke-dasharray="4 4"/><text x="${(+X(p[0])+3).toFixed(1)}" y="24" font-size="24" fill="var(--mu)">⏸</text>`});
 for(let m=0;m<=D.end/6e4;m+=30){g+=`<text x="${X(m*6e4)}" y="${plot+50}" font-size="24" fill="var(--mu)" text-anchor="${m==0?"start":"middle"}">${m}m</text>`}
 g+=`<line id="s4tL" x1="${X0}" x2="${X0}" y1="0" y2="${plot}" stroke="var(--a)" stroke-width="4"/>`;
 return`<svg class="s4t-strip" viewBox="0 0 ${W} ${H}" role="img" aria-label="Timeline of the whole exam. Each row is a subject; solid = right, hatched = wrong, outlined = no answer; dashed boxes marked with a warning sign are danger zones" onclick="S4T.stripClick(event)">${g}</svg>`}
function pal(R){return`<div class="s4t-pal" id="s4tPal" role="group" aria-label="Question palette at the replay position">${R.D.q.map(q=>`<button class="s4c" onclick="S4T.qjump(${q.n})" aria-label="Question ${q.n}: jump to its next visit"><b>${q.n}</b><i aria-hidden="true">·</i></button>`).join("")}</div>
 <div class="s4t-leg"><span>● answered</span><span>○ visited, no answer</span><span>◐ marked</span><span>▣ answered + marked</span><span>· not visited</span><span>▌ open now</span></div>`}
function controls(R){return`<div class="s4t-ctl" role="group" aria-label="Replay controls"><button class="an-b" onclick="S4T.stop();S4T.seek(0)" aria-label="Back to the start">⏮</button><button class="an-b" onclick="S4T.step(-1)" aria-label="Previous question visit">‹</button><button class="an-b s4t-pp" id="s4tPP" onclick="S4T.toggle()" aria-label="${S4T.playing?"Pause":"Play"} the replay">${S4T.playing?"⏸ Pause":"▶ Play"}</button><button class="an-b" onclick="S4T.step(1)" aria-label="Next question visit">›</button>
 <label class="s4t-sp"><span>Speed</span><select class="an-in" id="s4tSp" onchange="S4T.speedSet(this.value)" aria-label="Playback speed">${S4R.SPEEDS.map(v=>`<option value="${v}" ${v==S4T.speed?"selected":""}>${v}×</option>`).join("")}</select></label></div><div class="sub" id="s4tSpNote">${S4T.spNote()}</div>`}
function stage(R){return`<div id="s4tStage" class="s4t-stage"><div class="s4t-top"><div class="s4t-b"><div class="sub">Exam clock left</div><div class="s4t-big" id="s4tClk">—</div><div class="sub" id="s4tEl"></div></div>
 <div class="s4t-b"><div class="sub">Open question</div><div class="s4t-big" id="s4tCur">—</div><div class="sub" id="s4tSub"></div></div><div class="s4t-b"><div class="sub">Running score</div><div class="s4t-big" id="s4tSc">0</div><div class="sub">with the answer key</div></div></div>
 <div class="sub" id="s4tFin"></div><div class="sub" id="s4tCnt"></div></div>
 ${strip(R)}<input type="range" class="s4t-rg" id="s4tRg" min="0" max="${Math.round(R.end)}" step="1000" value="${Math.round(S4T.t)}" oninput="S4T.stop();S4T.seek(this.value)" aria-label="Replay position">`+controls(R)}
function zoneCards(R,N){
 if(!R.zones.length){const w=R.worst;return anCard("Danger zones",`<div class="s3big">No danger zone found in this paper.</div><div class="sub">No ${S4R.DZ.WIN}-minute stretch had at least ${Math.round(S4R.DZ.MINSHARE*100)}% of its active time on questions that finished with no marks${w?` (closest: ${F(w.a)}–${F(w.b)}, ${Math.round(w.share*100)}% over ${r1(w.nm/6e4)} min)`:""}. That is the rule, so a paper without a zone is a good sign for time control, not proof that nothing went wrong.</div>`,how,IC.badge("calculated","good",R.answered))}
 const worst=R.zones.find(z=>z.rank==1);
 return anCard("Your costliest stretch",`<div class="s3big">⚠ ${F(worst.a)}–${F(worst.b)} of the exam clock: <b>${r1(worst.nm/6e4)}</b> of ${r1(worst.tot/6e4)} active minutes (${Math.round(worst.share*100)}%) went to questions that finished with no marks.</div><div class="sub">That is ${Math.round(worst.nm/R.noMarksMs*100)}% of all the time you spent on no-marks questions in this exam.</div>`,how,IC.badge("calculated"))
  +R.zones.map((z,i)=>anCard(`⚠ Zone ${i+1} · ${F(z.a)}–${F(z.b)}`,`<div class="an-kgrid">${anKpi("No-marks time",r1(z.nm/6e4)+" min",Math.round(z.share*100)+"% of the zone","calculated")}${anKpi("Answers committed",z.answers,z.answers?"":"none in this stretch","measured")}${anKpi("Score change",(z.delta>=0?"+":"")+r1(z.delta),"over the zone","calculated","Running score at the end of the zone minus at its start, using the answer key.")}</div>
   <div class="sub">${z.subjects.length?"Mostly in "+esc(z.subjects.join(" and "))+". ":""}${z.dom?`Most time went to <b>Q${z.dom.n}</b> (${esc(z.dom.ch)}, ${F(z.dom.ms)}), which finished ${esc(OUT[z.dom.status])}.`:""} The app can say where the time went; it cannot say why.</div>
   <div class="wrap"><table><tr><th>Q</th><th>Chapter</th><th>Time in zone</th><th>Final result</th></tr>${z.top.map(q=>`<tr><td><button class="an-b s4-q" onclick="S4.openQ(${q.n})" aria-label="Open question ${q.n} in the viewer">Q${q.n}</button></td><td>${esc(q.ch)}</td><td>${F(q.ms)}</td><td>${esc(OUT[q.status])}</td></tr>`).join("")}</table></div>
   <div class="an-actions"><button class="an-b" onclick="S4T.zone(${i})">▶ Play this zone</button><button class="an-b" onclick="S4T.zoneGo(${i})">Go to its start</button><button class="an-b" onclick="S4T.clipZone(${i})">Make a clip</button></div>`,"Window = "+S4R.DZ.WIN+" consecutive minutes of exam clock. No-marks time = active time on questions whose final outcome was wrong or unanswered. Zones must have ≥"+Math.round(S4R.DZ.MINSHARE*100)+"% no-marks share and ≥"+S4R.DZ.MINMS/6e4+" minutes; the highest-minute windows that do not overlap are kept (max "+S4R.DZ.MAXN+").",IC.badge("calculated",IC.lvl(z.qs.length),z.qs.length))).join("")}
function facts(R){const d=R.drought,s=R.stay;if(!d&&!s)return"";
 return anCard("Two more places to look",`${d?`<div class="an-find"><b>Longest stretch without committing an answer</b><div>${F(d.a)}–${F(d.b)} · ${r1(d.ms/6e4)} min</div><div class="sub">Counted between committed answers (start and end of the exam included). Reading and skipping count here, so it is a place to look, not a fault. ${IC.badge("measured")}</div><div class="an-actions"><button class="an-b" onclick="S4T.stop();S4T.seek(${d.a});">Go there</button></div></div>`:`<div class="sub">Fewer than ${S4R.DZ.MINANS} answers were committed, so a drought is not computed (insufficient data).</div>`}
  ${s?`<div class="an-find"><b>Longest single stay on one question</b><div>Q${s.n} · ${esc(s.ch)} · ${F(s.ms)} · finished ${esc(OUT[s.status]||s.status)}</div><div class="sub">One uninterrupted visit. ${IC.badge("measured")}</div><div class="an-actions"><button class="an-b" onclick="S4T.stop();S4T.seek(${s.a});">Go there</button><button class="an-b s4-q" onclick="S4.openQ(${s.n})">Open Q${s.n}</button></div></div>`:""}`,"Drought = largest gap between consecutive committed answer events on the exam clock. Longest stay = the longest single visit segment in the recorded visit log.")}
function clipCard(R,N){const opts=[["all","Whole exam ("+F(R.end)+")"],...R.zones.map((z,i)=>["z"+i,"Danger zone "+(i+1)+" ("+F(z.a)+"–"+F(z.b)+")"]),["cur","Around the replay position (±5 min)"],["custom","Custom range"]];
 return anCard("Make a shareable clip",`<div class="sub">Saves the replay as one small HTML file that plays on any phone or computer, offline, with the same palette, timeline and running score. It contains question numbers, subjects, times and outcomes - no question text or images, no typed answers, no API keys, no settings.</div>
  <label class="s4t-f"><span>What to include</span><select class="an-in" id="s4tCs" onchange="S4T.clipSel(this.value)" aria-label="Clip range">${opts.map(([v,t])=>`<option value="${v}" ${S4T.clip==v?"selected":""}>${esc(t)}</option>`).join("")}</select></label>
  <div class="s4t-cu" id="s4tCu" ${S4T.clip=="custom"?"":"hidden"}><label><span>From (minute)</span><input class="an-in" id="s4tFrom" type="number" min="0" step="1" inputmode="numeric" value="${esc(S4T.cs)}" placeholder="0"></label><label><span>To (minute)</span><input class="an-in" id="s4tTo" type="number" min="1" step="1" inputmode="numeric" value="${esc(S4T.ce)}" placeholder="${Math.ceil(R.end/6e4)}"></label></div>
  <label class="an-chk"><input type="checkbox" id="s4tChp" ${S4T.ch?"checked":""} onchange="S4T.ch=this.checked"> Include chapter names in the clip</label>
  <div class="an-actions"><button class="btn" style="margin:0;width:auto" onclick="S4T.clipMake()">⬇ Save replay clip</button></div><div class="sub" id="s4tNote" role="status">${esc(S4T.msg||"")}</div>`,"The clip embeds the same player code the app runs, so what you see in the clip is what you saw here.")}
S4T.clipSel=function(v){S4T.clip=v;const u=$("s4tCu");if(u)u.hidden=v!="custom"};
S4T.clipZone=function(i){S4T.clip="z"+i;const s=$("s4tCs");if(s){s.value="z"+i;S4T.clipSel("z"+i);try{s.scrollIntoView({block:"center"})}catch(e){}}};
S4T.range=function(){const R=S4T.R,v=S4T.clip;if(v=="all")return{a:0,b:R.end,tag:"full"};if(v[0]=="z"){const z=R.zones[+v.slice(1)];return z?{a:z.a,b:z.b,tag:"zone"+(+v.slice(1)+1)}:null}
 if(v=="cur")return{a:Math.max(0,S4T.t-3e5),b:Math.min(R.end,S4T.t+3e5),tag:"around-"+Math.round(S4T.t/6e4)+"m"};
 const a=parseFloat(($("s4tFrom")||{}).value),b=parseFloat(($("s4tTo")||{}).value);S4T.cs=($("s4tFrom")||{}).value||"";S4T.ce=($("s4tTo")||{}).value||"";
 if(!isFinite(a)||!isFinite(b)||a<0||b<=a||a*6e4>=R.end)return null;return{a:a*6e4,b:Math.min(R.end,b*6e4),tag:"min"+Math.round(a)+"-"+Math.round(b)}};
S4T.clipMake=async function(){const N=S4T.N,g=S4T.range();S4T.ch=!!(($("s4tChp")||{}).checked);
 if(!g){S4T.note("Enter a start and an end minute inside the exam (start < end, start before "+Math.ceil(S4T.R.end/6e4)+").");return}
 try{const html=S4R.clip(N,g.a,g.b,{chapters:S4T.ch}),blob=new Blob([html],{type:"text/html"}),name=S4R.clipName(N,g.tag),r=await saveBlob(name,"text/html",blob);
  S4T.note(r=="shared"?"Clip ready to share: "+name:r=="downloaded"?"Clip saved: "+name:r=="cancelled"?"Clip export cancelled.":"Clip export failed - nothing was changed.")}
 catch(e){console.error(e);IC.logIssue("clip: "+e.message);S4T.note("Clip export failed: "+e.message)}};
/* ---------- the subsection ---------- */
window.anTheater=function(N){const R=S4R.analyze(N);
 const intro=`<div class="an-lead"><h3>Replay theater</h3><div class="sub">Watch your exam back, minute by minute, and find the stretch where marks leaked. ${IC.badge("measured")}</div></div>`;
 if(!R.ok)return intro+anCard("Nothing to replay",`<div class="sub">${esc(R.why)}</div>`,how);
 S4T.load(N,R);
 const cap=`<div class="s4t-capbox"><div class="sub s4t-ch">What was happening</div><div id="s4tCap" aria-live="off"></div></div>`;
 setTimeout(()=>{try{S4T.ci=-2;S4T.paint()}catch(e){IC.logIssue("replay paint: "+e.message)}},0);
 return intro
  +`<div class="an-grp"><h4>1 · The film</h4><div class="sub">Press play, drag the bar, or tap the timeline or any question number.</div></div>`
  +anCard("Replay",stage(R)+pal(R)+cap,how,IC.badge("measured","good",R.answered))
  +`<div class="an-grp"><h4>2 · Danger zones</h4><div class="sub">Where active time went to questions that finished without marks.</div></div>`
  +zoneCards(R,N)+facts(R)
  +`<div class="an-grp"><h4>3 · Share it</h4><div class="sub">A small offline file you can send to a friend or teacher.</div></div>`
  +clipCard(R,N)
  +anCard("How the replay works",`<div class="sub">${esc(how)}</div>`);
};
const t0=window.anTime||anTime;
anTime=function(N,k){if(k=="theater")return window.anTheater(N);if(S4T.playing&&k!="theater")S4T.stop();return t0(N,k)};
})();
