/* js/mw-session.js - Morning Awakening full-screen experience: JEE countdown -> triple-tap -> Dua holds -> final screen.
   The sound/vibration are driven by the native service (MwAlarmService); this file only reports interaction evidence to it. */
(function(){"use strict";
if(window.MWS)return;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const g=(f,d)=>{try{return f()}catch(e){return d}};
const $=s=>document.querySelector(s);
const U=window.MWS={open:false,phase:"count",steps:[],i:0,preview:false,test:false,sid:"",only:null,taps:[],tapT:0,entryT:0,entryOn:false,
 held:false,holdDone:false,holdPid:null,raf:0,hs:0,committed:false,pollT:0,clockT:0,hold:5,emg:null,emgRaf:0,native:null,startedAt:0,lastHud:""};
const sig=t=>{if(!U.preview)MW.call("signal",{type:t})};

/* ---------- fonts / decoration ---------- */
const ARF={naskh:'"Amiri","Scheherazade New","Noto Naskh Arabic","Droid Arabic Naskh","Traditional Arabic",serif',kufi:'"Noto Kufi Arabic","Noto Sans Arabic","Droid Arabic Kufi",sans-serif',nastaliq:'"Noto Nastaliq Urdu","Noto Naskh Arabic","Amiri",serif',sans:'"Noto Sans Arabic","Droid Sans Arabic",sans-serif'};
const ENF={serif:'Georgia,"Noto Serif","Times New Roman",serif',sans:'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',rounded:'"Nunito","Varela Round",system-ui,sans-serif'};
const DECO={
sunrise:`<svg class="dv-deco" viewBox="0 0 400 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><defs><radialGradient id="sg" cx="50%" cy="100%" r="80%"><stop offset="0" stop-color="#f2c777" stop-opacity=".65"/><stop offset="1" stop-color="#f2c777" stop-opacity="0"/></radialGradient></defs><rect width="400" height="800" fill="url(#sg)"/><g fill="none" stroke="#b8913f" stroke-opacity=".5" stroke-width="2"><path d="M60 330V150a140 140 0 0 1 280 0v180z"/><path d="M200 10v320M60 170h280"/></g><g fill="none" stroke="#c9a24d" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"><path d="M170 120a30 30 0 0 1 60 0"/><path d="M200 70v-16M168 82l-10-11M232 82l10-11"/></g></svg>`,
geometric:`<svg class="dv-deco" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="gp" width="80" height="80" patternUnits="userSpaceOnUse"><g fill="none" stroke="#b8913f" stroke-opacity=".28" stroke-width="1.4"><path d="M40 4l12 24 24-12-12 24 24 12-24 12 12 24-24-12-12 24-12-24-24 12 12-24-24-12 24-12-12-24 24 12z"/><circle cx="40" cy="40" r="9"/></g></pattern></defs><rect width="400" height="800" fill="url(#gp)"/></svg>`,
cream:`<svg class="dv-deco" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="cg" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="#fff3cf" stop-opacity=".7"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient></defs><rect width="400" height="800" fill="url(#cg)"/><rect x="14" y="14" width="372" height="772" rx="26" fill="none" stroke="#b8913f" stroke-opacity=".45" stroke-width="1.6"/><rect x="24" y="24" width="352" height="752" rx="20" fill="none" stroke="#b8913f" stroke-opacity=".25" stroke-width="1"/></svg>`,
nature:`<svg class="dv-deco" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9efd8" stop-opacity=".0"/><stop offset="1" stop-color="#b9c79a" stop-opacity=".55"/></linearGradient></defs><rect width="400" height="800" fill="url(#ng)"/><g fill="#6d8a5a" fill-opacity=".38"><path d="M0 800V640c40-20 70 10 90-40 30 50 60 20 70 80 20-60 70-30 80 30v90z"/><path d="M400 800V620c-50-10-70 30-100-20-10 60-50 50-70 120z"/></g><g fill="#7f9a67" fill-opacity=".5"><ellipse cx="46" cy="560" rx="10" ry="26" transform="rotate(-30 46 560)"/><ellipse cx="70" cy="540" rx="9" ry="22" transform="rotate(20 70 540)"/><ellipse cx="350" cy="540" rx="10" ry="26" transform="rotate(30 350 540)"/><ellipse cx="328" cy="520" rx="9" ry="22" transform="rotate(-20 328 520)"/></g></svg>`,
mosque:`<svg class="dv-deco" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6dca0" stop-opacity=".0"/><stop offset="1" stop-color="#e8b86a" stop-opacity=".45"/></linearGradient></defs><rect width="400" height="800" fill="url(#mg)"/><g fill="#7a6535" fill-opacity=".4"><path d="M0 800V700h40v-50l8-14 8 14v50h24v-30c0-30 36-30 36 0v30h20v-80l6-10 6 10v80h18v-20c0-60 70-60 70 0v20h20v-80l6-10 6 10v80h18v-30c0-30 36-30 36 0v30h24v-50l8-14 8 14v50h40v100z"/></g><g fill="#9b8444" fill-opacity=".5"><circle cx="330" cy="130" r="30"/></g><circle cx="342" cy="124" r="28" fill="#f3e6c3"/></svg>`};
function duaOf(id){return MW.get().duas.find(d=>d.id===id)}

/* ---------- overlay shell ---------- */
function shell(){let o=$("#mwo");if(!o){o=document.createElement("div");o.id="mwo";o.setAttribute("role","dialog");o.setAttribute("aria-label","Morning Awakening");document.body.appendChild(o)}return o}
U.start=function(opt){
 opt=opt||{};if(U.open&&!opt.force)return;
 const m=MW.get();U.preview=!!opt.preview;U.test=!!opt.test;U.sid=opt.sid||"";U.only=opt.only||null;U.committed=false;U.held=false;
 U.steps=MW.steps(U.only);U.i=0;U.phase="count";U.entryOn=false;U.startedAt=Date.now();
 if(U.only&&U.steps.length)U.phase="dua";
 const sv=m.sess;
 if(!U.preview&&!U.only&&sv&&sv.sid===U.sid&&U.sid){U.i=Math.min(sv.i||0,U.steps.length);if(sv.phase==="final"||U.i>=U.steps.length&&U.steps.length)U.phase="final";else if(U.i>0)U.phase="dua"}
 else if(!U.preview&&U.sid){m.sess={sid:U.sid,i:0,phase:"count"};MW.save()}
 U.open=true;document.body.classList.add("mw-on");
 shell().className="mw-"+(m.ap.motion?"mo":"calm");shell().style.display="block";
 if(U.phase==="count")renderCount();else if(U.phase==="dua")renderDua(false);else renderFinal();
 clearInterval(U.pollT);U.pollT=setInterval(poll,800);poll();
 if(!U.preview)MW.call("windowFlags",{on:true})};
U.close=function(){
 U.open=false;U.phase="count";cancelHold(true);clearTimeout(U.entryT);clearInterval(U.pollT);clearInterval(U.clockT);cancelEmg();
 const o=$("#mwo");if(o){o.style.display="none";o.innerHTML=""}document.body.classList.remove("mw-on");
 if(!U.preview)MW.call("windowFlags",{on:false})};
function persist(){if(U.preview||U.only)return;const m=MW.get();m.sess={sid:U.sid,i:U.i,phase:U.phase==="final"?"final":(U.i>0?"dua":"count")};MW.save()}

/* ---------- countdown screen ---------- */
function ringSvg(pct){const R=96,C=2*Math.PI*R,p=pct==null?0:pct/100;
 return`<svg class="cd-ring" viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="${R}" class="cd-trk"/><circle cx="110" cy="110" r="${R}" class="cd-arc" stroke-dasharray="${(C*Math.max(.006,p)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 110 110)"/><circle cx="110" cy="14" r="3.2" class="cd-dot"/></svg>`}
function countHtml(){
 const c=MW.countdown(),pad=n=>String(n).padStart(2,"0");
 return`<div class="mwcd" id="mwCd"><div class="cd-bg"></div>
 <div class="cd-top"><div class="cd-bsm" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div><div class="cd-pill">${E(c.label)}</div></div>
 <div class="cd-mid"><div class="cd-ringwrap">${ringSvg(c.pct)}<div class="cd-in"><div class="cd-days" id="cdDays">${c.over?"0":c.days}</div><div class="cd-dl">${c.over?"EXAM DAY":"DAYS TO GO"}</div></div></div>
 <div class="cd-hm"><div class="cd-box"><b id="cdH">${pad(c.h)}</b><small>HRS</small></div><div class="cd-box"><b id="cdM">${pad(c.mi)}</b><small>MIN</small></div></div>
 <div class="cd-date">${E(c.date)}</div>${c.pct==null?"":`<div class="cd-pct" id="cdP">${c.pct}% OF YOUR RUNWAY SPENT</div>`}
 <div class="cd-line">${E(MW.line())}</div></div>
 <div class="cd-bot"><div class="cd-dots" id="cdDots"><i></i><i></i><i></i></div><div class="cd-hint">Triple-tap anywhere to begin your morning dua</div>
 <button class="cd-emg" id="cdEmg" aria-label="Emergency stop: press and hold for 8 seconds">${U.preview?"Exit preview":"Emergency stop · hold 8 s"}</button></div>
 <div class="cd-tap" id="cdTap"></div></div>${hudHtml()}`}
function renderCount(){
 U.phase="count";const o=shell();o.innerHTML=countHtml();U.taps=[];
 const root=$("#mwCd");root.addEventListener("pointerdown",onTap);
 const emg=$("#cdEmg");emg.addEventListener("pointerdown",e=>{e.stopPropagation();if(U.preview){U.close();try{R()}catch(x){}return}startEmg(e)});
 ["pointerup","pointercancel","pointerleave"].forEach(ev=>emg.addEventListener(ev,cancelEmg));emg.addEventListener("contextmenu",e=>e.preventDefault());
 clearInterval(U.clockT);U.clockT=setInterval(tickClock,15000)}
function tickClock(){const c=MW.countdown(),pad=n=>String(n).padStart(2,"0"),a=$("#cdDays"),h=$("#cdH"),m=$("#cdM");if(a)a.textContent=c.over?"0":c.days;if(h)h.textContent=pad(c.h);if(m)m.textContent=pad(c.mi)}
function onTap(e){
 if(e.target.closest&&e.target.closest("#cdEmg"))return;
 const m=MW.get(),win=+m.tap.ms||900,now=performance.now();
 sig("tap");
 U.taps=U.taps.filter(t=>now-t<win);U.taps.push(now);
 const dots=document.querySelectorAll("#cdDots i");dots.forEach((d,i)=>d.classList.toggle("on",i<U.taps.length));
 const rp=document.createElement("span");rp.className="cd-rip";rp.style.left=e.clientX+"px";rp.style.top=e.clientY+"px";$("#mwCd").appendChild(rp);setTimeout(()=>rp.remove(),700);
 clearTimeout(U.tapT);
 if(U.taps.length===3){ /* exactly three: wait a beat so a 4th tap cancels (prevents accidental activation) */
  U.tapT=setTimeout(()=>{if(U.taps.length===3){U.taps=[];dots.forEach(d=>d.classList.remove("on"));enterDua(true)}},320)}
 else if(U.taps.length>3){U.taps=[];dots.forEach(d=>d.classList.remove("on"))}
 else U.tapT=setTimeout(()=>{U.taps=[];dots.forEach(d=>d.classList.remove("on"))},win+50)}
function enterDua(fromCount){
 sig("tripleTap");
 if(!U.steps.length){U.i=0;U.phase="final";persist();renderFinal();return}
 if(U.i>=U.steps.length){U.phase="final";persist();renderFinal();return}
 sig("enterDua");U.phase="dua";renderDua(fromCount)}

/* ---------- Dua screen ---------- */
function stepNow(){return U.steps[U.i]}
function imgStyle(d){const m=MW.get(),im=m.imgs[d.id];if(!im)return{bg:"",txt:"",card:""};const c=Object.assign({op:.55,x:50,y:50,ov:.35,con:.6,ts:1},m.imgCfg[d.id]||{});
 return{bg:`<div class="dv-img" style="background-image:url('${im}');background-position:${c.x}% ${c.y}%;opacity:${c.op}"></div><div class="dv-ov" style="background:rgba(244,236,214,${c.ov})"></div>`,card:`background:rgba(247,240,222,${(.25+.65*c.con).toFixed(2)})`,ts:c.ts}}
function renderDua(entry){
 const st=stepNow();if(!st){U.phase="final";renderFinal();return}
 const d=duaOf(st.id)||{},m=MW.get(),im=imgStyle(d),total=U.steps.length,done=U.i,scale=(+m.ap.scale||1)*(im.ts||1);
 U.hold=st.hold;U.committed=false;U.holdDone=false;U.held=false;
 const o=shell(),th=DECO[d.theme]?d.theme:"cream",pos=["bc","br","bl","cl"].includes(d.pos)?d.pos:"bc";
 o.innerHTML=`<div class="dv th-${th} bp-${pos}" id="mwDv" style="--as:${scale};--arf:${ARF[m.ap.ar]||ARF.naskh};--enf:${ENF[m.ap.en]||ENF.serif}">
 <div class="dv-base"></div>${im.bg}${DECO[th]}
 <div class="dv-top"><button class="dv-back" id="dvBack" aria-label="Back to the countdown (the alarm stays on)">‹ Countdown</button><div class="dv-prog" id="dvProg">Morning remembrance: ${done} / ${total} interactions completed</div></div>
 <div class="dv-text" id="dvText"><div class="dv-card" style="${im.card||""}">
  <div class="dv-title">${E(d.title||"")}</div>
  ${st.of>1?`<div class="dv-rep" id="dvRep">REPETITION ${st.rep} OF ${st.of}</div>`:""}
  <div class="dv-ar" lang="ar" dir="rtl">${E(d.ar||"")}</div>
  ${d.tr?`<div class="dv-tr">“${E(d.tr)}”</div>`:""}
  <div class="dv-en">${E(d.en||"")}</div>
  <div class="dv-calm">Read it calmly while you hold. There is no race.</div></div></div>
 <div class="dv-zone"><div class="dv-btnwrap">${btnHtml(d,st)}</div></div>
 <div class="dv-entry" id="dvEntry"><i></i></div></div>${hudHtml()}`;
 $("#dvBack").addEventListener("click",()=>{if(U.preview&&U.only){U.close();try{R()}catch(x){}return}cancelHold(true);clearTimeout(U.entryT);sig("leaveDua");persist();renderCount()});
 const b=$("#dvBtn");["pointerdown"].forEach(ev=>b.addEventListener(ev,holdDown));
 ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,holdUp));
 b.addEventListener("contextmenu",e=>e.preventDefault());
 /* four-second entry window: begin holding in time or the alarm resumes on the countdown screen */
 clearTimeout(U.entryT);U.entryOn=!!entry;
 if(entry){const ms=+m.tap.entryMs||4000,bar=$("#dvEntry i");if(bar){bar.style.transition="none";bar.style.transform="scaleX(1)";requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transition="transform "+ms+"ms linear";bar.style.transform="scaleX(0)"}))}
  U.entryT=setTimeout(()=>{if(!U.held&&U.phase==="dua"&&U.entryOn){U.entryOn=false;sig("entryTimeout");if(U.preview&&U.only){const e=$("#dvEntry");if(e)e.style.opacity=0;return}renderCount()}},ms)}
 else{const e=$("#dvEntry");if(e)e.style.display="none"}}
function btnHtml(d,st){
 const R=54,C=2*Math.PI*R,style=["classic","ornate","lantern"].includes(d.style)?d.style:"classic";
 return`<div class="mwhb hb-${style}" id="dvBtn" role="button" tabindex="0" aria-label="Press and hold for ${st.hold} seconds to complete this dua" style="touch-action:none">
 <svg viewBox="0 0 130 130" aria-hidden="true"><circle cx="65" cy="65" r="${R}" class="hb-trk"/><circle cx="65" cy="65" r="${R}" class="hb-arc" id="hbArc" stroke-dasharray="0 ${C.toFixed(1)}" data-c="${C.toFixed(2)}" transform="rotate(-90 65 65)"/>${style==="ornate"?`<g class="hb-orn"><circle cx="65" cy="65" r="62" fill="none"/><path d="M65 3l4 6h-8zM65 127l4-6h-8zM3 65l6 4v-8zM127 65l-6 4v-8z"/></g>`:""}${style==="lantern"?`<g class="hb-orn"><path d="M65 14v8M57 22h16l4 10H53z"/></g>`:""}</svg>
 <div class="hb-in"><span id="hbTxt">HOLD</span><small id="hbSub">${st.hold} s</small></div></div>`}
function holdDown(e){
 if(U.held||U.committed||U.phase!=="dua")return;e.preventDefault();
 U.held=true;U.holdDone=false;U.holdPid=e.pointerId;try{e.currentTarget.setPointerCapture(e.pointerId)}catch(x){}
 U.hs=performance.now();clearTimeout(U.entryT);U.entryOn=false;const eb=$("#dvEntry");if(eb)eb.style.opacity=0;
 sig("holdStart");$("#dvBtn").classList.add("down");$("#hbTxt").textContent="HOLD";
 cancelAnimationFrame(U.raf);const arc=$("#hbArc"),C=+arc.dataset.c,ms=U.hold*1000;
 const loop=()=>{if(!U.held)return;const t=performance.now()-U.hs,p=Math.min(1,t/ms);arc.setAttribute("stroke-dasharray",(C*p).toFixed(1)+" "+C);
  const left=Math.max(0,Math.ceil((ms-t)/1000));$("#hbSub").textContent=p>=1?"release":left+" s";
  if(p>=1&&!U.holdDone){U.holdDone=true;$("#dvBtn").classList.add("ok");$("#hbTxt").textContent="✓";return}
  U.raf=requestAnimationFrame(loop)};U.raf=requestAnimationFrame(loop)}
function holdUp(e){
 if(!U.held)return;if(U.holdPid!=null&&e&&e.pointerId!=null&&e.pointerId!==U.holdPid)return;
 U.held=false;cancelAnimationFrame(U.raf);U.holdPid=null;
 if(U.holdDone&&!U.committed){commit();return}
 if(!U.holdDone){sig("holdAbandon");resetBtn()}}
function resetBtn(){const arc=$("#hbArc");if(arc){arc.setAttribute("stroke-dasharray","0 "+arc.dataset.c)}const b=$("#dvBtn");if(b)b.classList.remove("down","ok");const t=$("#hbTxt"),s=$("#hbSub");if(t)t.textContent="HOLD";if(s)s.textContent=U.hold+" s"}
function cancelHold(quiet){if(U.held&&!U.holdDone&&!quiet)sig("holdAbandon");U.held=false;U.holdDone=false;cancelAnimationFrame(U.raf)}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&U.open&&U.held&&!U.holdDone){U.held=false;cancelAnimationFrame(U.raf);sig("holdAbandon");resetBtn()}});
function commit(){
 if(U.committed)return;U.committed=true;const st=stepNow(),wasLastRep=st&&st.rep===st.of;
 U.i++;sig("holdComplete");MW.chime();const more=U.i<U.steps.length;
 if(more)sig("duaAdvance");
 const only=U.preview&&U.only;
 if(!more){U.phase="final";persist()}else persist();
 const dv=$("#mwDv");if(dv)dv.classList.add("leave");
 setTimeout(()=>{if(!U.open)return;if(only){U.close();try{R()}catch(x){}return}if(!more)renderFinal();else renderDua(false)},520)}

/* ---------- final screen ---------- */
function renderFinal(){
 U.phase="final";clearInterval(U.clockT);const c=MW.countdown(),m=MW.get(),o=shell();
 o.innerHTML=`<div class="fn" id="mwFn"><div class="cd-bg"></div><div class="fn-burst" aria-hidden="true"><i></i><i></i><i></i></div>
 <div class="fn-top"><div class="fn-chk" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23"/><path d="M15 27l8 8 14-16"/></svg></div>
 <h2 class="fn-h">Alhamdulillah.<br>Your morning remembrance is complete.</h2></div>
 <div class="fn-cd"><div class="fn-n">${c.over?"0":c.days}</div><div class="fn-l">${c.over?"EXAM DAY":"DAYS UNTIL "+E(m.exam.name||"JEE MAIN")}</div><div class="fn-d">${E(c.date)}</div></div>
 <div class="fn-msg">${E(MW.message())}</div>
 <button class="fn-go" id="fnGo">START MY DAY</button>${U.preview?`<div class="fn-pv">Preview · nothing was recorded</div>`:""}</div>${hudHtml()}`;
 $("#fnGo").addEventListener("click",startDay)}
async function startDay(){
 const n=U.steps.length;
 if(!U.preview&&!U.test&&!U.only){MW.recordMorning(n);MW.get().sess=null;MW.save()}
 else if(!U.preview&&U.test){MW.get().sess=null;MW.save()}
 const pv=U.preview;
 if(!pv)await MW.call("dismiss");
 U.close();try{if(typeof go=="function"){if(pv)R();else go("home")}}catch(e){}}

/* ---------- emergency stop (hold 8 s) ---------- */
function startEmg(e){
 e.preventDefault();cancelEmg();const b=$("#cdEmg");b.classList.add("hold");const t0=performance.now();U.emg=true;
 const loop=()=>{if(!U.emg)return;const p=Math.min(1,(performance.now()-t0)/8000);b.style.setProperty("--p",(p*100).toFixed(0)+"%");b.textContent=p<1?"Stopping… keep holding":"Released – stopping";
  if(p>=1){U.emg=false;emergency();return}U.emgRaf=requestAnimationFrame(loop)};U.emgRaf=requestAnimationFrame(loop)}
function cancelEmg(){if(!U.emg)return;U.emg=false;cancelAnimationFrame(U.emgRaf);const b=$("#cdEmg");if(b){b.classList.remove("hold");b.style.removeProperty("--p");b.textContent="Emergency stop · hold 8 s"}}
async function emergency(){await MW.call("dismiss");if(!U.test)MW.get().sess=null;MW.save();U.close();try{go("home")}catch(e){}}

/* ---------- native polling / HUD ---------- */
function hudHtml(){const m=MW.get();return(m.ap.hud||U.test)?`<div class="mw-hud" id="mwHud">…</div>`:""}
async function poll(){
 if(!U.open)return;
 if(U.preview){const h=$("#mwHud");if(h)h.textContent="PREVIEW · no sound · nothing recorded";return}
 const s=await MW.call("getState");U.native=s;
 const h=$("#mwHud");if(h&&s){h.textContent=s.active?(s.stateName+" · vol "+Math.round((s.gain||0)*100)+"% · conf "+s.conf+" · idle "+Math.round((s.idleMs||0)/1000)+"s"+(s.scale>1?" · ×"+s.scale:"")+(s.vibrating?" · vibrating":"")):"alarm stopped"}
 if(s&&!s.active&&MW.native()&&Date.now()-U.startedAt>3000){U.close();try{R()}catch(x){}}}
/* watcher: the alarm may start while the app is open or the activity is brought up by the full-screen notification */
MW.watch=function(){
 if(!MW.native())return;clearInterval(MW._w);
 const chk=async()=>{if(U.open)return;const s=await MW.call("getState");if(s&&s.active){U.start({sid:s.sid,test:!!s.test})}};
 MW._w=setInterval(chk,1500);chk();
 try{const A=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;if(A&&A.addListener)A.addListener("appStateChange",st=>{if(st&&st.isActive){chk();MW.status()}})}catch(e){}};
U.onBack=function(){
 if(!U.open)return false;
 if(U.phase==="dua"){cancelHold(true);clearTimeout(U.entryT);if(U.preview&&U.only){U.close();try{R()}catch(x){}return true}sig("leaveDua");persist();renderCount();return true}
 if(U.preview){U.close();try{R()}catch(x){}return true}
 return true};
/* simple entry points for the settings screens */
U.previewAll=()=>U.start({preview:true,sid:"",force:true});
U.previewDua=id=>U.start({preview:true,only:id,force:true});
U.previewCount=()=>{U.start({preview:true,force:true})};
U.testAlarm=async(scale)=>{if(!MW.native()){U.start({preview:true,force:true});return}const m=MW.get();await MW.sync();const r=await MW.call("startTest",{scale:scale||1});if(r===null&&MW.err){alert("Could not start the test alarm: "+MW.err);return}setTimeout(()=>MW.call("getState").then(s=>{if(s&&s.active)U.start({sid:s.sid,test:true,force:true})}),600)};
})();
