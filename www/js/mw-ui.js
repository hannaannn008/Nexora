/* js/mw-ui.js - Morning Awakening settings screens (More > Morning Awakening). Views: mw, mwa, mws, mwd, mwde, mwl, mwst */
(function(){"use strict";
if(window.MWU)return;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const g=(f,d)=>{try{return f()}catch(e){return d}};
const pad=n=>String(n).padStart(2,"0");
const U=window.MWU={edit:null,rings:null,ringsLoading:false,ringMsg:"",playing:null,confirmDel:null,confirmRing:null};
const M=()=>MW.get();
const hd=(t,back)=>`<div class="mw-hd"><button class="btn s" onclick="go('${back||"mw"}')">‹ Back</button><h1>${t}</h1></div>`;
const row=(l,sub,ctl)=>`<div class="mw-r"><div class="mw-rl"><div>${l}</div>${sub?`<div class="sub">${sub}</div>`:""}</div><div class="mw-rc">${ctl}</div></div>`;
const tog=(path,val)=>`<label class="mw-sw"><input type="checkbox" ${val?"checked":""} onchange="MWU.set('${path}',this.checked?1:0)"><i></i></label>`;
const sel=(path,val,opts)=>`<select onchange="MWU.set('${path}',this.value)">${opts.map(([k,n])=>`<option value="${k}" ${String(k)===String(val)?"selected":""}>${E(n)}</option>`).join("")}</select>`;
const rng=(path,val,min,max,step,fmt,mult)=>`<div class="mw-rng"><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" oninput="this.nextElementSibling.textContent=MWU.fmt('${fmt}',this.value)" onchange="MWU.set('${path}',this.value,${mult||1})"><b>${MWU.fmt(fmt,val)}</b></div>`;
U.sg=s=>[s.exactOk,s.notifOk,s.fsiOk,s.batteryIgnored,s.hasVibrator,s.alarmVol].join("|");
U.fmt=(f,v)=>{v=+v;return f==="pct"?Math.round(v*100)+"%":f==="s"?(v/1000).toFixed(v%1000?1:0)+" s":f==="sec"?v+" s":f==="min"?v+" min":f==="x"?v.toFixed(2)+"×":f==="ms"?v+" ms":String(v)}
U.set=function(path,val,mult){
 const m=M(),ks=path.split(".");let o=m;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];
 const k=ks[ks.length-1];let v=val;if(typeof o[k]==="number"||mult){v=+val*(mult||1)}
 if(k==="on"&&ks[0]==="alarm")v=!!(+val);
 else if(typeof o[k]==="boolean")v=!!(+val);
 o[k]=v;MW.save();MW.syncSoon();R()};
U.time=function(v){const a=String(v||"05:00").split(":");const m=M();m.alarm.h=+a[0]||0;m.alarm.mi=+a[1]||0;MW.save();MW.sync().then(()=>R())};
U.day=function(i){const m=M();m.alarm.days[i]=m.alarm.days[i]?0:1;MW.save();MW.sync().then(()=>R())};
U.alarmOn=async function(on){const m=M();m.alarm.on=!!on;MW.save();if(on&&MW.native()){await MW.call("requestNotifPermission")}await MW.sync();await MW.status();R()};
U.setProfile=function(k){M().smart.profile=k;MW.save();MW.syncSoon();R()};
U.setProf=function(k,f,v,mult){const p=M().prof[M().smart.profile];p[k]=+v*(mult||1);MW.save();MW.syncSoon();R()};
U.resetProf=function(){const m=M();m.prof[m.smart.profile]=JSON.parse(JSON.stringify(MW.PROFILES[m.smart.profile]));MW.save();MW.syncSoon();R()};

/* ---------- health (permissions) ---------- */
function health(){
 const st=MW._st,m=M();
 if(!MW.native())return`<div class="g mw-warn"><div class="t1">Preview only in this browser</div><div class="sub">The real alarm (sound, strong vibration, lock-screen wake-up, reboot restore) exists only in the installed Android app. Everything here can still be previewed.</div></div>`;
 if(!st)return`<div class="g"><div class="sub">Checking alarm permissions…</div></div>`;
 const it=(ok,t,fix,btn)=>`<div class="mw-h ${ok?"ok":"bad"}"><span>${ok?"✓":"!"}</span><div>${t}</div>${ok?"":`<button class="btn s" onclick="MW.call('openSettings',{which:'${fix}'})">${btn}</button>`}</div>`;
 const bad=!st.exactOk||!st.notifOk||!st.fsiOk;
 return`<div class="g ${bad?"mw-warn":""}"><div class="t1">Alarm reliability check</div>
 ${it(st.exactOk,"Exact alarms allowed"+(st.exactOk?"":" — without this Android may delay the alarm by minutes"),"exact","Allow")}
 ${it(st.notifOk,"Notifications allowed"+(st.notifOk?"":" — needed for the lock-screen wake-up screen"),"notif","Allow")}
 ${it(st.fsiOk,"Full-screen alarm screen allowed"+(st.fsiOk?"":" — otherwise the alarm only appears as a notification"),"fsi","Allow")}
 ${it(st.batteryIgnored,"Battery optimisation off for this app"+(st.batteryIgnored?"":" — recommended, some tablets stop background alarms"),"battery","Open")}
 <div class="mw-h ${st.hasVibrator?"ok":"bad"}"><span>${st.hasVibrator?"✓":"!"}</span><div>${st.hasVibrator?"Vibration motor found":"This device reports NO vibration motor (many tablets have none), so vibration cannot work here. Sound and the screen still do."}</div></div>
 <div class="mw-h ${st.alarmVol>0?"ok":"bad"}"><span>${st.alarmVol>0?"✓":"!"}</span><div>System alarm volume: ${st.alarmVol} / ${st.alarmVolMax}. All app gains are a share of this level, so keep it at a level you can hear.</div></div>
 <div class="sub" style="margin-top:6px">${E(st.manufacturer||"")} ${E(st.model||"")} · Android API ${st.sdk}. Some manufacturers add extra background limits. Android and manufacturers can still block an alarm, so nothing here is a guarantee: test it, and keep a backup alarm until you have trusted it for a few mornings.</div></div>`}

/* ---------- ringtones ---------- */
U.loadRings=async function(force){
 if(U.ringsLoading||(U.rings&&!force))return;U.ringsLoading=true;
 const r=await MW.call("listRingtones");U.ringsLoading=false;
 U.rings=r&&r.items?r.items:[{id:"builtin:loud",name:"Loud alarm (built-in)",builtin:true}];
 if(!MW.native())U.rings=[{id:"builtin:loud",name:"Loud alarm (built-in)",builtin:true},{id:"system:alarm",name:"Device default alarm tone",builtin:true}];
 const m=M();if(!U.rings.some(x=>x.id===m.alarm.ringtone)){m.alarm.ringtone="builtin:loud";MW.save();MW.syncSoon()}
 if(["mwa"].includes(V))R()};
U.pickRing=function(id){M().alarm.ringtone=id;MW.save();MW.sync().then(()=>R())};
U.play=async function(id){
 if(U.playing===id){await MW.call("stopPreview");U.playing=null;R();return}
 const vol=Math.max(.15,Math.min(.6,MW.effProfile().gentleTarget));
 const r=await MW.call("previewRingtone",{id,volume:vol});U.playing=r!==null?id:null;U.ringMsg=r===null?"Preview unavailable ("+(MW.err||"native app only")+")":"";R()};
U.delRing=async function(id){
 if(U.confirmRing!==id){U.confirmRing=id;R();setTimeout(()=>{if(U.confirmRing===id){U.confirmRing=null;if(V==="mwa")R()}},4000);return}
 U.confirmRing=null;await MW.call("stopPreview");U.playing=null;U.ringMsg="Ringtone deleted.";await MW.call("deleteRingtone",{id});
 if(M().alarm.ringtone===id){M().alarm.ringtone="builtin:loud";MW.save()}
 await MW.sync();await U.loadRings(true);R()};
U.addRing=async function(inp){
 const f=inp.files&&inp.files[0];inp.value="";if(!f)return;
 if(!MW.native()){U.ringMsg="Adding ringtones works in the installed Android app.";R();return}
 if(f.size>25*1024*1024){U.ringMsg="That file is larger than 25 MB.";R();return}
 const id="r"+Date.now().toString(36),buf=new Uint8Array(await f.arrayBuffer()),CH=393216;let first=true;
 const msg=t=>{const e=document.getElementById("mwRingMsg");if(e)e.textContent=t};
 try{
  for(let o=0;o<buf.length;o+=CH){
   const part=buf.subarray(o,Math.min(buf.length,o+CH));let s="";for(let i=0;i<part.length;i+=8192)s+=String.fromCharCode.apply(null,part.subarray(i,i+8192));
   const r=await MW.call("ringtoneChunk",{id,data:btoa(s),first});if(r===null)throw new Error(MW.err||"transfer failed");first=false;msg("Adding… "+Math.round(Math.min(100,(o+CH)/buf.length*100))+"%")}
  const r=await MW.call("ringtoneEnd",{id,name:f.name});if(!r||!r.id)throw new Error(MW.err||"invalid audio");
  M().alarm.ringtone=r.id;MW.save();U.ringMsg="Added “"+f.name+"” and selected it.";await MW.sync();await U.loadRings(true);R()}
 catch(e){U.ringMsg="Could not add this file: "+(e.message||e);R()}};

/* ---------- screens ---------- */
function mwHub(){
 const m=M(),c=MW.countdown(),a=m.alarm;MW.status().then(s=>{if(s&&V==="mw"&&U.sg(s)!==U._hs){U._hs=U.sg(s);R()}});
 const st=MW._st,warn=MW.native()&&st&&(!st.exactOk||!st.notifOk||!st.fsiOk);
 return`${hd("Morning Awakening","more")}
 <div class="g mw-hero"><div class="mw-big">${pad(a.h)}:${pad(a.mi)}</div><div class="mw-hl">${a.on?"Alarm ON":"Alarm OFF"} · ${E(MW.nextText())}</div>
 <div class="sub">${c.over?"Exam day":c.days+" days to "+E(c.label)}</div>
 <label class="mw-sw big"><input type="checkbox" ${a.on?"checked":""} onchange="MWU.alarmOn(this.checked)"><i></i></label></div>
 ${warn?`<div class="g mw-warn"><div class="t1">Action needed</div><div class="sub">Some Android permissions are off, so the alarm may be late or silent. Open Alarm settings to fix them.</div><button class="btn s" onclick="go('mwa')">Fix now</button></div>`:""}
 <div class="grid qa">
 <button class="g qt" onclick="go('mwa')"><div class="qi">⏰</div><div class="t1">Alarm Settings</div><div class="sub">time · days · ringtones · vibration</div></button>
 <button class="g qt" onclick="go('mwd')"><div class="qi">📿</div><div class="t1">Manage Duas</div><div class="sub">${MW.steps().length} interactions in order</div></button>
 <button class="g qt" onclick="go('mws')"><div class="qi">🧠</div><div class="t1">Smart Wake-Up</div><div class="sub">${m.smart.adaptive?"Adaptive · "+E(m.prof[m.smart.profile].name||m.smart.profile):"Classic volume"}</div></button>
 <button class="g qt" onclick="go('mwl')"><div class="qi">🎨</div><div class="t1">Countdown & Look</div><div class="sub">exam date · fonts · themes</div></button>
 <button class="g qt" onclick="MWS.previewAll()"><div class="qi">👁</div><div class="t1">Preview full sequence</div><div class="sub">silent · nothing recorded</div></button>
 <button class="g qt" onclick="MWU.test(1)"><div class="qi">🔔</div><div class="t1">Test alarm now</div><div class="sub">real sound & vibration</div></button>
 <button class="g qt" onclick="go('mwst')"><div class="qi">📊</div><div class="t1">Morning history</div><div class="sub">streak · messages</div></button>
 </div>`}
U.test=function(scale){
 if(MW.native()&&!confirm("Start a real test alarm now? It will play sound and vibrate until you finish the Dua sequence (or use the 8-second emergency stop)."))return;
 MWS.testAlarm(scale)};

function mwAlarm(){
 const m=M(),a=m.alarm;U.loadRings();MW.status().then(s=>{if(s&&V==="mwa"&&U.sg(s)!==U._as){U._as=U.sg(s);R()}});
 const days=["S","M","T","W","T","F","S"],full=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
 const rings=(U.rings||[]).map(r=>`<div class="mw-ring ${a.ringtone===r.id?"sel":""}"><button class="mw-rr" onclick="MWU.pickRing('${E(r.id)}')" aria-label="Select ${E(r.name)}"><span class="mw-rad"></span><span class="mw-rn">${E(r.name)}${r.size?` <small>${(r.size/1048576).toFixed(1)} MB</small>`:""}</span></button>
  <button class="btn s" onclick="MWU.play('${E(r.id)}')">${U.playing===r.id?"■ Stop":"▶ Play"}</button>${r.builtin?"":`<button class="btn s mw-del ${U.confirmRing===r.id?"arm":""}" onclick="MWU.delRing('${E(r.id)}')">${U.confirmRing===r.id?"Tap again to delete":"🗑"}</button>`}</div>`).join("");
 return`${hd("Alarm Settings")}
 ${health()}
 <div class="g"><div class="t1">General</div>
 ${row("Alarm","Only the morning wake-up alarm. No other alarm or reminder is touched.",tog("alarm.on",a.on).replace("MWU.set('alarm.on',this.checked?1:0)","MWU.alarmOn(this.checked)"))}
 ${row("Alarm time","Any time you like",`<input type="time" class="mw-time" value="${pad(a.h)}:${pad(a.mi)}" onchange="MWU.time(this.value)">`)}
 <div class="mw-days" role="group" aria-label="Repeat days">${days.map((d,i)=>`<button class="${a.days[i]?"on":""}" aria-label="${full[i]}" aria-pressed="${!!a.days[i]}" onclick="MWU.day(${i})">${d}</button>`).join("")}</div>
 <div class="sub">${a.days.some(x=>x)?"Repeats on the highlighted days.":"No day selected: rings once at the next occurrence."} Next: <b>${E(MW.nextText())}</b></div></div>
 <div class="g"><div class="t1">Ringtone</div><div class="sub">The built-in loud tone is always kept as a safety net. Added tones can be deleted.</div>
 <div class="mw-rings">${rings||`<div class="sub">Loading…</div>`}</div>
 <label class="btn s mw-add">＋ Add ringtone from this device<input type="file" accept="audio/*" onchange="MWU.addRing(this)" hidden></label>
 <div class="sub" id="mwRingMsg">${E(U.ringMsg)}</div></div>
 <div class="g"><div class="t1">Vibration & safety</div>
 ${row("Vibration","Strong repeating pulses at full strength",tog("alarm.vibe",a.vibe))}
 ${row("Strength","",sel("alarm.vibeStrength",a.vibeStrength,[["max","Maximum (huge)"],["strong","Strong"],["gentle","Gentle"]]))}
 ${row("Stop vibrating once awake is confirmed","Starts again if you drift off",tog("alarm.vibeStopWhenEngaged",a.vibeStopWhenEngaged))}
 ${row("Failsafe auto-stop","Stops a forgotten alarm after this long",rng("alarm.failsafeMin",a.failsafeMin,10,240,10,"min"))}
 ${row("Lift a muted alarm volume","Only if the system alarm volume is 0 at ring time (alarm stream, never media)",tog("alarm.liftMuted",a.liftMuted))}
 ${row("Emergency-stop button in notification","Off by default so a sleepy tap cannot end it",tog("alarm.notifStop",a.notifStop))}
 ${row("Soft completion chime","Very quiet sound after each hold",tog("alarm.doneSound",a.doneSound))}</div>
 <div class="g"><div class="t1">Test</div><div class="sub">A real alarm session, not counted in your history.</div><button class="btn" onclick="MWU.test(1)">Test alarm now</button></div>`}

function mwSmart(){
 const m=M(),s=m.smart,p=m.prof[s.profile],pk=[["quiet","Quiet hostel"],["balanced","Balanced"],["strong","Strong"]];
 return`${hd("Smart Wake-Up Settings")}
 <div class="g"><div class="sub">Adaptive wake-up only classifies how you use the screen on this device (taps, holds, progress). It does not detect sleep, and it never uses the microphone or camera. One audio controller handles everything.</div></div>
 <div class="g"><div class="t1">Mode</div>
 ${row("Adaptive wake-up","Gentle start, quieter as you engage, back up if you stop",tog("smart.adaptive",s.adaptive))}
 ${row("Hostel-friendly mode","Keeps the low starting volume. Off = louder start, quicker escalation",tog("smart.hostel",s.hostel))}
 ${row("Silent once awake is confirmed","Alarm fades to 0% while you complete the duas",tog("smart.silentEngaged",s.silentEngaged))}
 ${row("Vibration reminder","Vibration returns if you stop responding",tog("smart.vibeReminder",s.vibeReminder))}
 ${row("Interaction sensitivity","Higher = more evidence needed before the alarm goes silent",rng("smart.sens",s.sens,40,90,5,"n"))}</div>
 <div class="g"><div class="t1">Audio profile</div><div class="mw-seg">${pk.map(([k,n])=>`<button class="${s.profile===k?"on":""}" onclick="MWU.setProfile('${k}')">${n}</button>`).join("")}</div>
 <div class="sub">${s.profile==="quiet"?"Very low start, slow increases, drops quickly after you respond, conservative maximum, vibration first.":s.profile==="balanced"?"Gentle start, moderate increases, uses interaction confidence.":"Higher start, notices non-response sooner, reaches the maximum faster."} Editing below changes the selected profile only.</div>
 ${row("Initial volume","Share of the system alarm volume",rng("",p.startVol,.05,.6,.01,"pct").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('startVol','',this.value)"))}
 ${row("Gentle level after 5 s","State A target",rng("",p.gentleTarget,.15,.7,.01,"pct").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('gentleTarget','',this.value)"))}
 ${row("Level when possibly awake","State B",rng("",p.awakeLevel,0,.4,.01,"pct").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('awakeLevel','',this.value)"))}
 ${row("Maximum volume","Upper limit, never exceeded",rng("",p.maxVol,.3,1,.05,"pct").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('maxVol','',this.value)"))}
 ${row("Quiet time before non-response","No meaningful interaction for this long",rng("",p.graceMs/1000,5,60,1,"sec").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('graceMs','',this.value,1000)"))}
 ${row("Volume increase duration","Full-scale ramp up",rng("",p.upMs/1000,3,60,1,"sec").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('upMs','',this.value,1000)"))}
 ${row("Volume decrease duration","Full-scale ramp down",rng("",p.downMs/1000,1,20,.5,"sec").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('downMs','',this.value,1000)"))}
 ${row("Climb to maximum over","After non-response",rng("",p.climbMs/1000,10,180,5,"sec").replace(/MWU.set\('',this.value,1\)/,"MWU.setProf('climbMs','',this.value,1000)"))}
 <button class="btn s" onclick="MWU.resetProf()">Reset this profile</button></div>
 <div class="g"><div class="t1">Simulation</div><div class="sub">Starts a real test session with a live state panel (state, volume, confidence, idle time). Try: do nothing (watch it climb), triple-tap, hold a dua, stop midway. Time warp makes the timings pass faster.</div>
 <div class="mw-seg"><button onclick="MWU.test(1)">Normal speed</button><button onclick="MWU.test(3)">Time ×3</button><button onclick="MWU.test(6)">Time ×6</button></div></div>`}

function mwDuas(){
 const m=M(),L=m.duas;
 return`${hd("Manage Duas")}
 <div class="g"><div class="sub">Order = order on screen. ${MW.steps().length} separate holds in total (a dua with 3 repetitions needs 3 holds). Drag ☰ or use the arrows.</div>
 <div class="mw-seg"><button onclick="MWS.previewAll()">Preview all</button><button onclick="MWU.newDua()">＋ Add dua</button></div></div>
 <div id="mwdList">${L.map((d,i)=>`<div class="g mwd-row" data-id="${E(d.id)}"><button class="mwd-h" aria-label="Drag to reorder" onpointerdown="MWU.drag(event,'${E(d.id)}')">☰</button>
 <button class="mwd-b" onclick="MWU.open('${E(d.id)}')"><div class="t1">${i+1}. ${E(d.title||"Untitled")}</div><div class="sub">${d.reps}× · ${E((MWD.THEMES.find(t=>t[0]===d.theme)||["",""])[1])} · hold ${d.hold}s${d.on===0?" · <b>disabled</b>":""}</div></button>
 <div class="mwd-m"><button aria-label="Move up" onclick="MWU.move('${E(d.id)}',-1)">▲</button><button aria-label="Move down" onclick="MWU.move('${E(d.id)}',1)">▼</button></div>${tog("",d.on!==0).replace("MWU.set('',this.checked?1:0)","MWU.toggleDua('"+E(d.id)+"',this.checked)")}</div>`).join("")}</div>
 <button class="btn s" onclick="MWU.resetDuas()">Restore the 5 original duas</button>`}
U.toggleDua=(id,on)=>{const d=M().duas.find(x=>x.id===id);if(d){d.on=on?1:0;MW.save();R()}};
U.move=(id,dir)=>{const L=M().duas,i=L.findIndex(x=>x.id===id),j=i+dir;if(i<0||j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]];MW.save();R()};
U.open=id=>{U.edit=id;go("mwde")};
U.newDua=()=>{const id="u"+Date.now().toString(36);M().duas.push({id,title:"New dua",ar:"",tr:"",en:"",reps:1,theme:"cream",hold:M().tap.holdSec||5,pos:"bc",style:"classic",on:1});MW.save();U.edit=id;go("mwde")};
U.resetDuas=()=>{if(!confirm("Replace your dua list with the 5 original duas? Your custom duas will be removed."))return;const m=M();m.duas=JSON.parse(JSON.stringify(MWD.DUAS));m.imgs={};m.imgCfg={};MW.save();R()};
U.drag=function(e,id){
 e.preventDefault();const h=e.currentTarget,list=document.getElementById("mwdList"),row=h.closest(".mwd-row");row.classList.add("drag");h.setPointerCapture(e.pointerId);
 const mv=ev=>{const rows=[...list.children].filter(r=>r!==row);let ins=null;for(const r of rows){const b=r.getBoundingClientRect();if(ev.clientY<b.top+b.height/2){ins=r;break}}list.insertBefore(row,ins)};
 const up=()=>{h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",up);row.classList.remove("drag");
  const order=[...list.children].map(r=>r.dataset.id),m=M(),by={};m.duas.forEach(d=>by[d.id]=d);m.duas=order.map(i=>by[i]).filter(Boolean);MW.save();R()};
 h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",up)};

function mwDuaEdit(){
 const m=M(),d=m.duas.find(x=>x.id===U.edit);if(!d)return`${hd("Edit dua","mwd")}<div class="g">Dua not found.</div>`;
 const im=m.imgs[d.id],c=Object.assign({op:.55,x:50,y:50,ov:.35,con:.6,ts:1},m.imgCfg[d.id]||{});
 const F=(l,ctl)=>`<label class="mw-f"><span>${l}</span>${ctl}</label>`;
 const P=(f)=>`MWU.field('${E(d.id)}','${f}',this.value)`;
 const IC=(k,l,min,max,step,fmt)=>row(l,"",`<div class="mw-rng"><input type="range" min="${min}" max="${max}" step="${step}" value="${c[k]}" oninput="this.nextElementSibling.textContent=MWU.fmt('${fmt}',this.value)" onchange="MWU.imgCfg('${E(d.id)}','${k}',this.value)"><b>${MWU.fmt(fmt,c[k])}</b></div>`);
 return`${hd("Edit dua","mwd")}
 <div class="g">${F("Title",`<input value="${E(d.title)}" onchange="${P("title")}">`)}
 ${F("Arabic text",`<textarea class="mw-ar" dir="rtl" lang="ar" rows="4" onchange="${P("ar")}">${E(d.ar)}</textarea>`)}
 ${F("Transliteration (optional)",`<textarea rows="2" onchange="${P("tr")}">${E(d.tr)}</textarea>`)}
 ${F("English meaning",`<textarea rows="3" onchange="${P("en")}">${E(d.en)}</textarea>`)}
 ${row("Repetitions","Each one needs its own full hold",`<input type="number" min="1" max="99" value="${d.reps}" style="width:80px" onchange="${P("reps")}">`)}
 ${row("Hold duration (seconds)","1 to 15",`<input type="number" min="1" max="15" value="${d.hold}" style="width:80px" onchange="${P("hold")}">`)}
 ${row("Enabled","",tog("",d.on!==0).replace("MWU.set('',this.checked?1:0)","MWU.toggleDua('"+E(d.id)+"',this.checked)"))}</div>
 <div class="g"><div class="t1">Look</div>
 ${row("Theme","",`<select onchange="${P("theme")}">${MWD.THEMES.map(([k,n])=>`<option value="${k}" ${d.theme===k?"selected":""}>${n}</option>`).join("")}</select>`)}
 ${row("Hold button position","Never overlaps the text",`<select onchange="${P("pos")}">${MWD.POS.map(([k,n])=>`<option value="${k}" ${d.pos===k?"selected":""}>${n}</option>`).join("")}</select>`)}
 ${row("Button design","",`<select onchange="${P("style")}">${MWD.STYLES.map(([k,n])=>`<option value="${k}" ${d.style===k?"selected":""}>${n}</option>`).join("")}</select>`)}</div>
 <div class="g"><div class="t1">Custom interface image</div>${im?`<div class="mw-imgp" style="background-image:url('${im}');background-position:${c.x}% ${c.y}%"></div>`:`<div class="sub">No image. Pick one from your gallery to use as the background.</div>`}
 <label class="btn s mw-add">${im?"Replace":"Choose"} image<input type="file" accept="image/*" hidden onchange="MWU.pickImg('${E(d.id)}',this)"></label>${im?`<button class="btn s" onclick="MWU.dropImg('${E(d.id)}')">Remove</button>`:""}
 ${im?IC("op","Image opacity",.1,1,.05,"pct")+IC("x","Position left–right",0,100,1,"n")+IC("y","Position up–down",0,100,1,"n")+IC("ov","Cream overlay",0,.9,.05,"pct")+IC("con","Text contrast panel",0,1,.05,"pct")+IC("ts","Text size",.7,1.6,.05,"x"):""}</div>
 <div class="g"><div class="mw-seg"><button onclick="MWS.previewDua('${E(d.id)}')">Preview this dua</button><button class="mw-dng" onclick="MWU.delDua('${E(d.id)}')">Delete</button></div></div>`}
U.field=function(id,f,v){const d=M().duas.find(x=>x.id===id);if(!d)return;if(f==="reps")v=Math.max(1,Math.min(99,Math.round(+v)||1));else if(f==="hold")v=Math.max(1,Math.min(15,Math.round(+v)||5));d[f]=v;MW.save();R()};
U.imgCfg=function(id,k,v){const m=M();m.imgCfg[id]=Object.assign({op:.55,x:50,y:50,ov:.35,con:.6,ts:1},m.imgCfg[id]||{});m.imgCfg[id][k]=+v;MW.save();R()};
U.dropImg=function(id){const m=M();delete m.imgs[id];delete m.imgCfg[id];MW.save();R()};
U.delDua=function(id){if(!confirm("Delete this dua?"))return;const m=M();m.duas=m.duas.filter(x=>x.id!==id);delete m.imgs[id];delete m.imgCfg[id];MW.save();go("mwd")};
U.pickImg=function(id,inp){
 const f=inp.files&&inp.files[0];inp.value="";if(!f)return;const r=new FileReader();
 r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1280/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
  M().imgs[id]=cv.toDataURL("image/jpeg",.82);MW.save();R()};im.onerror=()=>alert("That image could not be read.");im.src=r.result};r.readAsDataURL(f)};

function mwLook(){
 const m=M(),e=m.exam,t=m.tap,ap=m.ap;
 return`${hd("Countdown & Look")}
 <div class="g"><div class="t1">Countdown</div>
 ${row("Examination name","",`<input value="${E(e.name)}" style="width:170px" onchange="MWU.set('exam.name',this.value)">`)}
 ${row("Session number","",`<input type="number" min="1" max="9" value="${e.session}" style="width:70px" onchange="MWU.set('exam.session',this.value)">`)}
 ${row("Use the app's target date","Same date as Settings → target (change it once, used everywhere)",tog("exam.sync",e.sync))}
 ${row("Examination date",e.sync?"Following the app target date":"Custom date",`<input type="date" value="${E(e.sync?MW.examDate():(e.date||MW.examDate()))}" ${e.sync?"disabled":""} onchange="MWU.set('exam.date',this.value)">`)}
 ${row("Countdown start date","For “% of runway spent”",`<input type="date" value="${E(e.start)}" onchange="MWU.set('exam.start',this.value)">`)}
 ${row("Time zone","",sel("exam.tz",e.tz,[["Asia/Kolkata","Asia/Kolkata (IST)"],["Asia/Dubai","Asia/Dubai"],["Asia/Riyadh","Asia/Riyadh"],["UTC","UTC"]]))}
 <div class="sub">Days count down at local midnight in the chosen time zone; hours/minutes show the time left today.</div></div>
 <div class="g"><div class="t1">Interaction</div>
 ${row("Triple-tap speed","Time allowed for the 3 taps",sel("tap.ms",t.ms,[[600,"Fast (0.6 s)"],[900,"Normal (0.9 s)"],[1300,"Relaxed (1.3 s)"],[1800,"Very relaxed (1.8 s)"]]))}
 ${row("Dua entry window","Begin holding within this time or return to the countdown",rng("tap.entryMs",t.entryMs/1000,2,10,.5,"sec").replace("MWU.set('tap.entryMs',this.value,1)","MWU.set('tap.entryMs',this.value,1000)"))}
 ${row("Default hold duration","For new duas",rng("tap.holdSec",t.holdSec,2,12,1,"sec"))}</div>
 <div class="g"><div class="t1">Appearance</div>
 ${row("Arabic font","Uses the fonts installed on your device",sel("ap.ar",ap.ar,[["naskh","Naskh (classic)"],["kufi","Kufi (modern)"],["nastaliq","Nastaliq"],["sans","Sans"]]))}
 ${row("English font","",sel("ap.en",ap.en,[["serif","Serif"],["sans","Sans"],["rounded","Rounded"]]))}
 ${row("Text size","All dua screens",rng("ap.scale",ap.scale,.8,1.6,.05,"x"))}
 ${row("Smooth animations","Off = calm, minimal motion",tog("ap.motion",ap.motion))}
 ${row("Show state panel on the alarm screen","Shows the live wake-up state (always on in tests)",tog("ap.hud",ap.hud))}
 <div class="mw-seg"><button onclick="MWS.previewCount()">Preview countdown</button><button onclick="MWS.previewAll()">Preview all</button></div>
 <div class="sub">Each dua picks its own theme and button position in Manage Duas.</div></div>`}

function mwStats(){
 const s=MW.stats(),m=M();
 return`${hd("Morning history")}
 <div class="g mw-stats"><div><b>${s.mornings}</b><small>mornings completed</small></div><div><b>${s.streak}</b><small>day streak</small></div><div><b>${s.total}</b><small>holds completed</small></div></div>
 <div class="g"><div class="t1">Previous completions</div><div class="sub">${s.last.map(e=>MW.fmtDate(e.d)+" · "+e.n+" holds").join("<br>")||"None yet. Previews and test alarms are never counted."}</div>
 ${s.mornings?`<button class="btn s" onclick="MWU.clearHist()">Clear history</button>`:""}</div>
 <div class="g"><div class="t1">Motivation library</div><div class="sub">${MWD.MSGS.length} built-in messages, one per day, no repeats until all are used. Today: “${E(MW.message())}”</div>
 <textarea id="mwMsgs" rows="4" placeholder="Add your own messages, one per line">${E((m.msgs||[]).join("\n"))}</textarea>
 <button class="btn s" onclick="MWU.saveMsgs()">Save my messages</button><div class="sub">${(m.msgs||[]).length} custom message(s) added to the rotation.</div></div>`}
U.clearHist=()=>{if(confirm("Clear the morning history?")){M().hist=[];MW.save();R()}};
U.saveMsgs=()=>{M().msgs=(document.getElementById("mwMsgs").value||"").split("\n").map(x=>x.trim()).filter(Boolean).slice(0,500);MW.save();R()};

/* ---------- registration (same pattern as the Exam Command Centre) ---------- */
const VMAP={mw:mwHub,mwa:mwAlarm,mws:mwSmart,mwd:mwDuas,mwde:mwDuaEdit,mwl:mwLook,mwst:mwStats};
function reg(){try{Object.assign(VIEWS,VMAP)}catch(e){}}
try{const rv=window.regViews;if(typeof rv=="function"){window.regViews=function(){rv.apply(this,arguments);reg()}}if(window.VIEWS)reg()}catch(e){}
try{const n=NAVT.find(x=>x[0]==="more");if(n)Object.keys(VMAP).forEach(k=>{if(!n[3].includes(k))n[3].push(k)})}catch(e){}
try{const mh=window.moreHub;if(typeof mh=="function"){window.moreHub=function(){return mh.apply(this,arguments).replace(/(<button class="g qt" onclick="go\('planner'\)")/,`<button class="g qt" onclick="go('mw')"><div class="qi">🌅</div><div class="t1">Morning Awakening</div><div class="sub">alarm · duas · countdown</div></button>$1`)}}}catch(e){}

/* ---------- boot ---------- */
function boot(){try{MW.get();MW.sync().then(()=>{MW.status()});MW.watch()}catch(e){console.error("mw boot",e)}}
if(document.readyState==="complete")setTimeout(boot,900);else window.addEventListener("load",()=>setTimeout(boot,900));
})();
