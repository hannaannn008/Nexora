/* js/exam-command-notifications.js - Exam Command Centre notifications (Capacitor Local Notifications 6.x).
   - 5:00 AM day-type prompt (HOLIDAY / SCHOOL DAY actions), one 5:20 AM reminder, session-end YES/NO prompts, 5 PM exam-due prompt.
   - Stable unique ids in the reserved range [1,000,000 .. 2,000,000): never touches the existing reminders (101-106, 199).
   - Diff-based sync: schedules only what is missing/changed, cancels only own stale ids => no duplicates, no collateral cancels.
   HONEST LIMIT: stock Capacitor Android action buttons launch the app activity (they cannot run fully headless). The handler therefore
   records the answer, then sends the app straight back to the background (App.minimizeApp) so it behaves like an in-shade response.   */
(function(){
"use strict";
if(window.XCN)return;
const g=(f,d)=>{try{return f()}catch(e){return d}};
const XCN=window.XCN={HORIZON:7,CH:"nexora_xc",lastLog:[]};
const E0=Date.UTC(2020,0,1);
const idOf=(date,code)=>{const p=XC.pd(date);return 1000000+Math.round((Date.UTC(p.getFullYear(),p.getMonth(),p.getDate())-E0)/864e5)*100+code};
XCN.idOf=idOf;XCN.mine=id=>id>=1000000&&id<2000000;
const L=()=>capPlugin("LocalNotifications"),NS=()=>XC.X().notificationState;
const log=m=>{XCN.lastLog.push(new Date(XC.now()).toISOString().slice(11,19)+" "+m);if(XCN.lastLog.length>30)XCN.lastLog.shift()};

XCN.desired=function(){const out=[],now=XC.now(),t=XC.today(),x=XC.X();
 for(let i=0;i<XCN.HORIZON;i++){const d=XC.addD(t,i),mode=XC.mode(d);
  if(!mode&&x.settings.promptOn!==false){
   const p=XC.atT(d,"05:00").getTime(),r=XC.atT(d,"05:20").getTime();
   if(p>now+3000)out.push({id:idOf(d,1),at:p,title:"NEXORA — DAILY SCHEDULE ACTIVATION",body:"Is today a school day or a holiday? Your study schedule is waiting.",type:"NX_DAYTYPE",extra:{nx:1,t:"day",date:d}});
   if(r>now+3000)out.push({id:idOf(d,2),at:r,title:"NEXORA — SCHEDULE STILL WAITING",body:"Today isn't classified yet. Choose HOLIDAY or SCHOOL DAY — or set it inside the app.",type:"NX_DAYTYPE",extra:{nx:1,t:"day",date:d}})}
  const sc=XC.sched(d);
  if(mode&&sc&&sc.mode==mode)sc.sessions.forEach(s=>{if(s.legacy||XC.rec(d,s.key))return;const e=XC.atT(d,s.end).getTime();if(e<=now+3000)return;
   out.push({id:idOf(d,10+XC.SLOTCODE[s.key]),at:e,title:"NEXORA — SESSION COMPLETION",body:"Did you complete Session "+s.n+" ("+XC.fmt12(s.start)+" – "+XC.fmt12(s.end)+")?",type:"NX_SESSION",extra:{nx:1,t:"sess",date:d,key:s.key}})});
  XC.exams().forEach(e=>{if(e.date!=d)return;const h=x.examHistory[e.id];if(h&&h.attended!=null)return;const c=XC.cut(e);if(c>now+3000){const nx=XC.nextAfter(e);out.push({id:idOf(d,3),at:c,title:"NEXORA — "+e.name+" IS OVER",body:"Did you attend "+e.name+"?"+(nx?" Next up: "+nx.name+" on "+XC.fmtDate(nx.date)+".":""),type:"NX_EXAM",extra:{nx:1,t:"exam",date:d,exam:e.id}})}})}
 const seen=new Set();return out.filter(o=>!seen.has(o.id)&&seen.add(o.id)).map(o=>({...o,sig:JSON.stringify([o.at,o.title,o.body,o.type,o.extra])}))};

let busy=Promise.resolve(),again=false,registered=false;
XCN.sync=function(){return busy=busy.then(()=>run()).catch(e=>{NS().lastError=String(e&&e.message||e);log("sync error "+NS().lastError)})};
async function ensureReg(l){if(registered)return;
 try{await l.registerActionTypes({types:[{id:"NX_DAYTYPE",actions:[{id:"HOLIDAY",title:"HOLIDAY"},{id:"SCHOOL",title:"SCHOOL DAY"}]},{id:"NX_SESSION",actions:[{id:"YES",title:"YES — COMPLETED"},{id:"NO",title:"NO — NOT COMPLETED"}]},{id:"NX_EXAM",actions:[{id:"ATT",title:"ATTENDED"},{id:"MISS",title:"NOT ATTENDED"}]}]});registered=true;log("action types registered")}catch(e){log("registerActionTypes failed: "+(e.message||e));throw e}
 try{await l.createChannel({id:XCN.CH,name:"Exam Command Centre",description:"Daily schedule and session prompts",importance:5,visibility:1,vibration:true})}catch(e){}}
async function run(){const ns=NS(),want=XCN.desired(),tz=g(()=>Intl.DateTimeFormat().resolvedOptions().timeZone,"");ns.planned=want.length;ns.lastSync=XC.now();
 const l=L();if(!l||!isNative()){ns.env="browser";return}ns.env="native";
 let perm="unavailable";try{const p=await l.checkPermissions();perm=p.display}catch(e){}ns.perm=perm;if(perm!="granted"){log("permission: "+perm);return}
 await ensureReg(l);
 try{const ex=await l.checkExactNotificationSetting();ns.exact=ex.exact_alarm}catch(e){ns.exact="n/a"}
 const sched=ns.sched=ns.sched||{};let pend=[];try{pend=(await l.getPending()).notifications||[]}catch(e){}
 const pendIds=new Set(pend.map(n=>n.id));const tzChanged=ns.tz&&ns.tz!=tz;
 const wantIds=new Set(want.map(w=>w.id)),cancel=[];
 pend.forEach(n=>{if(XCN.mine(n.id)&&(!wantIds.has(n.id)||tzChanged))cancel.push({id:n.id})});
 for(const id of Object.keys(sched))if(!wantIds.has(+id)){delete sched[id]}
 if(cancel.length){try{await l.cancel({notifications:cancel});log("cancelled "+cancel.length+" stale")}catch(e){log("cancel failed")}cancel.forEach(c=>{pendIds.delete(c.id)})}
 const add=want.filter(w=>tzChanged||!pendIds.has(w.id)||sched[w.id]!=w.sig);
 if(add.length){try{await l.schedule({notifications:add.map(w=>({id:w.id,title:w.title,body:w.body,actionTypeId:w.type,extra:w.extra,channelId:XCN.CH,autoCancel:true,schedule:{at:new Date(w.at),allowWhileIdle:true}}))});add.forEach(w=>{sched[w.id]=w.sig});log("scheduled "+add.length)}catch(e){ns.lastError=String(e.message||e);log("schedule failed: "+ns.lastError)}}
 ns.tz=tz;
 try{const v=(await l.getPending()).notifications||[],ids=new Set(v.map(n=>n.id));ns.verified={at:XC.now(),pending:v.filter(n=>XCN.mine(n.id)).length,wanted:want.length,missing:want.filter(w=>!ids.has(w.id)).map(w=>w.id).slice(0,10)}}catch(e){}
 try{save()}catch(e){}}

/* ---------- action handling ---------- */
let visSince=Date.now();const bootAt=Date.now();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)visSince=Date.now()});
XCN.handle=async function(ev){const ns=NS(),n=ev&&ev.notification||{},ex=n.extra||{},act=ev&&ev.actionId||"tap";
 ns.lastAction={at:XC.now(),act,id:n.id,t:ex.t,date:ex.date,key:ex.key};log("action "+act+" ("+ex.t+")");
 if(!ex.nx)return{ignored:true};let res={},quick=false;
 if(act=="tap"||act=="default"){try{go("xc")}catch(e){}return{opened:true}}
 if(ex.t=="day"&&(act=="HOLIDAY"||act=="SCHOOL")){const cur=XC.mode(ex.date);if(cur){res={stale:true}}else{res=XC.setMode(ex.date,act=="HOLIDAY"?"holiday":"school","notification");quick=true}}
 else if(ex.t=="sess"&&(act=="YES"||act=="NO")){res=XC.setRec(ex.date,ex.key,act=="YES"?"done":"missed","notification");quick=!!res.ok}
 else if(ex.t=="exam"&&(act=="ATT"||act=="MISS")){XC.confirmExam(ex.exam,act=="ATT");res={ok:true};quick=true}
 try{const l=L();if(l&&n.id!=null)await l.removeDeliveredNotifications({notifications:[{id:n.id}]})}catch(e){}
 await XCN.sync();try{await flush()}catch(e){}
 try{if(window.XCUI)XCUI.refresh(true)}catch(e){}
 /* send the app back to the background when the tap itself brought it forward */
 if(quick&&!XCN.noMinimize&&(Date.now()-visSince<5000||Date.now()-bootAt<9000)){const A=capPlugin("App");try{if(A&&A.minimizeApp)setTimeout(()=>A.minimizeApp(),350)}catch(e){}}
 return res};
let listening=false;
XCN.listen=function(){if(listening)return;const l=L();if(!l||!isNative())return;listening=true;
 try{l.addListener("localNotificationActionPerformed",ev=>{XCN.handle(ev).catch(e=>log("handler error "+(e.message||e)))})}catch(e){log("listener failed")}
 try{l.addListener("localNotificationReceived",n=>{NS().lastReceived={at:XC.now(),id:n&&n.id}})}catch(e){}};
XCN.permission=async function(ask){const l=L();if(!l)return"unavailable";try{let p=await l.checkPermissions();if(ask&&(p.display=="prompt"||p.display=="prompt-with-rationale"))p=await l.requestPermissions();NS().perm=p.display;return p.display}catch(e){return"unavailable"}};
XCN.exactSettings=async function(){const l=L();try{await l.changeExactNotificationSetting()}catch(e){}};
XCN.diag=async function(){const ns=NS(),d={env:isNative()?"native":"browser",perm:ns.perm||"unknown",exact:ns.exact||"unknown",lastSync:ns.lastSync||null,planned:XCN.desired().length,verified:ns.verified||null,lastAction:ns.lastAction||null,lastReceived:ns.lastReceived||null,lastError:ns.lastError||null,tz:ns.tz||null,delivered:null,pending:null,log:XCN.lastLog.slice(-8)};
 const l=L();if(l&&isNative()){try{d.perm=(await l.checkPermissions()).display}catch(e){}try{d.exact=(await l.checkExactNotificationSetting()).exact_alarm}catch(e){}try{d.pending=((await l.getPending()).notifications||[]).filter(n=>XCN.mine(n.id)).length}catch(e){}try{d.delivered=((await l.getDeliveredNotifications()).notifications||[]).filter(n=>XCN.mine(n.id)).length}catch(e){}}return d};
XCN.test=async function(kind){const l=L();if(!l||!isNative()){alert("Notification tests run on the installed Android app.");return}const p=await XCN.permission(true);if(p!="granted"){alert("Notification permission is "+p+". Allow it in Android Settings → Apps → Nexora → Notifications.");return}
 await ensureReg(l);const t=XC.today(),id=999000+Math.floor(Math.random()*900)+1000000;const at=new Date(Date.now()+6000);
 const n=kind=="day"?{title:"NEXORA — DAILY SCHEDULE ACTIVATION",body:"Is today a school day or a holiday? Your study schedule is waiting.",actionTypeId:"NX_DAYTYPE",extra:{nx:1,t:"day",date:"1999-01-01"}}:{title:"NEXORA — SESSION COMPLETION",body:"Did you complete Session 1 (5:30 AM – 7:30 AM)? (test)",actionTypeId:"NX_SESSION",extra:{nx:1,t:"sess",date:"1999-01-01",key:"0530"}};
 await l.schedule({notifications:[{id,...n,channelId:XCN.CH,schedule:{at,allowWhileIdle:true}}]});alert("A test notification with action buttons will appear in ~6 seconds. Test responses are ignored (dated 1999).")};
XCN.init=async function(){try{XCN.listen();await XCN.sync()}catch(e){}};
})();
