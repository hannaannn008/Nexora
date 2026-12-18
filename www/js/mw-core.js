/* js/mw-core.js - Morning Awakening core: settings model (S.mw), native bridge, countdown maths (Asia/Kolkata), daily message, session steps, stats. */
(function(){"use strict";
if(window.MW)return;
const g=(f,d)=>{try{return f()}catch(e){return d}};
const MW=window.MW={};
const clone=o=>JSON.parse(JSON.stringify(o));
const DAY=864e5;

/* ---------- defaults ---------- */
MW.PROFILES={
 quiet:{name:"Quiet hostel",startVol:.10,gentleTarget:.35,awakeLevel:.10,maxVol:.80,lvl1:.20,lvl2:.35,gentleRampMs:5000,upMs:20000,downMs:2500,graceMs:15000,step1Ms:10000,step2Ms:10000,climbMs:90000},
 balanced:{name:"Balanced",startVol:.15,gentleTarget:.35,awakeLevel:.12,maxVol:1,lvl1:.20,lvl2:.35,gentleRampMs:5000,upMs:12000,downMs:4000,graceMs:15000,step1Ms:10000,step2Ms:10000,climbMs:45000},
 strong:{name:"Strong wake-up",startVol:.25,gentleTarget:.50,awakeLevel:.20,maxVol:1,lvl1:.35,lvl2:.55,gentleRampMs:4000,upMs:6000,downMs:5000,graceMs:8000,step1Ms:6000,step2Ms:6000,climbMs:20000}
};
MW.DEF=function(){return{
 v:1,
 alarm:{on:false,h:5,mi:0,days:[1,1,1,1,1,1,1],ringtone:"builtin:loud",vibe:true,vibeStrength:"max",vibeStopWhenEngaged:true,failsafeMin:120,liftMuted:true,notifStop:false,doneSound:false},
 smart:{adaptive:true,hostel:true,profile:"quiet",silentEngaged:true,sens:60,vibeReminder:true},
 prof:clone(MW.PROFILES),
 tap:{ms:900,entryMs:4000,holdSec:5},
 exam:{name:"JEE MAIN 2027",session:1,date:"",sync:true,start:"",tz:"Asia/Kolkata"},
 ap:{theme:"emerald",ar:"naskh",en:"serif",scale:1,hud:false,motion:true},
 duas:clone(MWD.DUAS),
 imgs:{},imgCfg:{},
 msgs:[],
 hist:[],
 sess:null,
 tips:{}
}};
function mix(def,cur){
 if(Array.isArray(def))return Array.isArray(cur)?cur:def;
 if(def&&typeof def=="object"){const o={};const c=(cur&&typeof cur=="object"&&!Array.isArray(cur))?cur:{};for(const k in def)o[k]=mix(def[k],c[k]);for(const k in c)if(!(k in o))o[k]=c[k];return o}
 return cur===undefined||cur===null?def:cur}
MW.get=function(){
 if(typeof S=="undefined")return MW.DEF();
 if(!S.mw||S.mw.v!==1||MW._fixed!==S.mw){const m=mix(MW.DEF(),S.mw||{});m.duas=(S.mw&&Array.isArray(S.mw.duas)&&S.mw.duas.length)?S.mw.duas:clone(MWD.DUAS);S.mw=m;MW._fixed=m;if(!m.exam.start)m.exam.start=MW.todayISO(m.exam.tz)}
 return S.mw};
MW.save=function(){try{save()}catch(e){}};
MW.todayISO=function(tz){const p=MW.parts(Date.now(),tz||"Asia/Kolkata");return p.y+"-"+String(p.mo).padStart(2,"0")+"-"+String(p.d).padStart(2,"0")};
MW.examDate=function(){const m=MW.get();return(m.exam.sync&&g(()=>S.set.date,""))||m.exam.date||"2027-01-20"};

/* ---------- native bridge (null in a plain browser; tests can set window.__MWP) ---------- */
MW.plugin=function(){
 if(window.__MWP)return window.__MWP;
 try{const C=window.Capacitor;if(!C||!C.isNativePlatform||!C.isNativePlatform())return null;
  return(C.Plugins&&C.Plugins.MorningAlarm)||(C.registerPlugin?C.registerPlugin("MorningAlarm"):null)}catch(e){return null}};
MW.native=()=>!!MW.plugin();
MW.call=async function(m,a){const P=MW.plugin();if(!P||typeof P[m]!="function")return null;try{return await P[m](a||{})}catch(e){MW.err=String(e&&e.message||e);return null}};

/* effective profile after the hostel switch */
MW.effProfile=function(){
 const m=MW.get(),p={...MW.PROFILES.balanced,...(m.prof[m.smart.profile]||{})};
 if(!m.smart.hostel){p.startVol=Math.max(p.startVol,.35);p.awakeLevel=Math.max(p.awakeLevel,.2);p.graceMs=Math.round(p.graceMs*.7);p.maxVol=Math.max(p.maxVol,.9)}
 return p};
MW.nativeCfg=function(){
 const m=MW.get(),a=m.alarm,p=MW.effProfile(),ad=m.smart.adaptive;
 const cfg={enabled:!!a.on,hour:+a.h,minute:+a.mi,days:a.days.every(x=>x)?[0,0,0,0,0,0,0]:a.days.map(x=>x?1:0),tz:m.exam.tz||"Asia/Kolkata",ringtone:a.ringtone,
  adaptive:!!ad,startVol:p.startVol,gentleTarget:p.gentleTarget,awakeLevel:p.awakeLevel,maxVol:p.maxVol,lvl1:p.lvl1,lvl2:p.lvl2,duaClassic:.30,
  gentleRampMs:p.gentleRampMs,upMs:p.upMs,downMs:p.downMs,graceMs:p.graceMs,step1Ms:p.step1Ms,step2Ms:p.step2Ms,climbMs:p.climbMs,
  confThreshold:+m.smart.sens,silentEngaged:!!m.smart.silentEngaged,vibeOn:!!a.vibe,vibeStrength:a.vibeStrength,vibeStopWhenEngaged:!!a.vibeStopWhenEngaged,
  failsafeMin:+a.failsafeMin,liftMuted:!!a.liftMuted,notifStop:!!a.notifStop};
 /* classic mode (adaptive OFF): 35% -> 100% in 5 s, 30% in the Dua section */
 if(!ad){cfg.gentleTarget=.35*cfg.maxVol;cfg.maxVol=Math.max(.5,p.maxVol)}
 return cfg};
/* "all 7 days ticked" is sent as no-repeat-filter days (every day); native treats an all-false list as "next occurrence"; all-true list must still repeat daily */
MW.nativeCfgFixed=function(){const c=MW.nativeCfg();const a=MW.get().alarm;c.days=a.days.map(x=>x?1:0);if(!a.days.some(x=>x))c.days=[0,0,0,0,0,0,0];return c};
MW._st=null;
MW.sync=async function(){
 const m=MW.get();const r=await MW.call("configure",{config:JSON.stringify(MW.nativeCfgFixed())});
 if(r){MW._st=r;if(r.oneShotFired&&m.alarm.on&&!m.alarm.days.some(x=>x)){m.alarm.on=false;MW.save()}}
 return r};
MW.syncSoon=function(){clearTimeout(MW._t);MW._t=setTimeout(()=>{MW.sync().then(()=>{try{if(["mwa","mws"].includes(V))R()}catch(e){}})},350)};
MW.status=async function(){const r=await MW.call("status");if(r)MW._st=r;return r};

/* ---------- time in the exam time zone ---------- */
MW.parts=function(ms,tz){
 try{const f=new Intl.DateTimeFormat("en-GB",{timeZone:tz||"Asia/Kolkata",hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"});
  const o={};f.formatToParts(new Date(ms)).forEach(p=>{if(p.type!="literal")o[p.type]=+p.value});
  return{y:o.year,mo:o.month,d:o.day,h:o.hour%24,mi:o.minute,s:o.second}}
 catch(e){const d=new Date(ms);return{y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate(),h:d.getHours(),mi:d.getMinutes(),s:d.getSeconds()}}};
const pseudo=p=>Date.UTC(p.y,p.mo-1,p.d,p.h,p.mi,p.s);
const MONS=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
MW.fmtDate=function(iso){const a=String(iso).split("-");return(+a[2])+" "+MONS[(+a[1]-1)%12]+" "+a[0]};
/* days = calendar days until the exam date (ticks down at local midnight); hrs/min = time left today until that rollover */
MW.countdown=function(now){
 const m=MW.get(),tz=m.exam.tz||"Asia/Kolkata",p=MW.parts(now==null?Date.now():now,tz),np=pseudo(p);
 const ed=MW.examDate().split("-").map(Number),exam=Date.UTC(ed[0],ed[1]-1,ed[2]);
 const rem=exam-np;let days=0,h=0,mi=0;
 if(rem>0){days=Math.ceil(rem/DAY);const left=rem-(days-1)*DAY;h=Math.floor(left/36e5)%24;mi=Math.floor(left%36e5/6e4)}
 let pct=null;const sd=(m.exam.start||"").split("-").map(Number);
 if(sd.length==3&&sd[0]>2000){const st=Date.UTC(sd[0],sd[1]-1,sd[2]);if(exam>st){pct=Math.max(0,Math.min(100,Math.floor((np-st)/(exam-st)*100)))}}
 return{days,h,mi,pct,over:rem<=0,date:MW.fmtDate(MW.examDate()),label:(m.exam.name||"JEE MAIN 2027")+" · SESSION "+(m.exam.session||1)}};

/* ---------- daily line + message (deterministic per local date; no repeat on consecutive days; full cycle before reuse) ---------- */
MW.dayNum=function(now){const m=MW.get(),p=MW.parts(now==null?Date.now():now,m.exam.tz);return Math.floor(Date.UTC(p.y,p.mo-1,p.d)/DAY)};
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function perm(n,cycle){const a=Array.from({length:n},(_,i)=>i),r=rng(cycle*7919+104729);for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
MW.pickIndex=function(n,day){
 if(n<2)return 0;const cyc=Math.floor(day/n),pos=((day%n)+n)%n,cur=perm(n,cyc);
 if(pos===0&&cyc>0){const prev=perm(n,cyc-1);if(cur[0]===prev[n-1]){[cur[0],cur[1]]=[cur[1],cur[0]]}}
 return cur[pos]};
MW.allMsgs=()=>MWD.MSGS.concat((MW.get().msgs||[]).filter(x=>x&&String(x).trim()));
MW.message=function(now){const L=MW.allMsgs();return L[MW.pickIndex(L.length,MW.dayNum(now))]};
MW.line=function(now){return MWD.LINES[MW.pickIndex(MWD.LINES.length,MW.dayNum(now)+11)]};

/* ---------- sequence ---------- */
MW.activeDuas=()=>MW.get().duas.filter(d=>d.on!==0&&d.on!==false&&String(d.ar||d.en||"").trim());
MW.steps=function(only){
 const out=[],L=only?MW.get().duas.filter(d=>d.id===only):MW.activeDuas();
 L.forEach(d=>{const n=Math.max(1,Math.min(99,+d.reps||1));for(let r=1;r<=n;r++)out.push({id:d.id,rep:r,of:n,hold:Math.max(1,Math.min(15,+d.hold||MW.get().tap.holdSec||5))})});
 return out};

/* ---------- optional soft completion chime (WebAudio, very quiet) ---------- */
MW.chime=function(){try{if(!MW.get().alarm.doneSound)return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;MW._ac=MW._ac||new A();const c=MW._ac,o=c.createOscillator(),gn=c.createGain();o.type="sine";o.frequency.value=528;gn.gain.setValueAtTime(0,c.currentTime);gn.gain.linearRampToValueAtTime(.035,c.currentTime+.08);gn.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.9);o.connect(gn);gn.connect(c.destination);o.start();o.stop(c.currentTime+.95)}catch(e){}};

/* ---------- statistics (real sessions only; preview/test never write here) ---------- */
MW.recordMorning=function(n){
 const m=MW.get(),d=MW.todayISO(m.exam.tz),h=m.hist,x=h.find(e=>e.d===d);
 if(x){x.n=Math.max(x.n,n)}else h.push({d,n,ts:Date.now()});
 if(h.length>400)h.splice(0,h.length-400);MW.save()};
MW.stats=function(){
 const m=MW.get(),h=[...m.hist].sort((a,b)=>a.d<b.d?-1:1),total=h.reduce((s,e)=>s+(e.n||0),0);
 let streak=0;const t=MW.todayISO(m.exam.tz),set=new Set(h.map(e=>e.d));
 const prev=iso=>{const a=iso.split("-").map(Number),d=new Date(Date.UTC(a[0],a[1]-1,a[2]-1));return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0")};
 let c=set.has(t)?t:prev(t);while(set.has(c)){streak++;c=prev(c)}
 return{mornings:h.length,total,streak,last:h.slice(-14).reverse()}};

/* ---------- next-alarm text (JS side, used when the native status is unavailable) ---------- */
MW.nextText=function(){
 const m=MW.get(),a=m.alarm,st=MW._st;
 if(!a.on)return"Alarm is off";
 let t=st&&st.next>0?st.next:null;
 if(!t){const tz=m.exam.tz,now=Date.now();for(let i=0;i<9&&!t;i++){const ms=now+i*DAY,p=MW.parts(ms,tz),wd=new Date(Date.UTC(p.y,p.mo-1,p.d)).getUTCDay();
   const on=!a.days.some(x=>x)||a.days[wd];const at=Date.UTC(p.y,p.mo-1,p.d,a.h,a.mi)-(pseudo(MW.parts(now,tz))-now);if(on&&at>now+1000)t=at}}
 if(!t)return"No upcoming alarm";
 const tz=m.exam.tz,p=MW.parts(t,tz),dow=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(Date.UTC(p.y,p.mo-1,p.d)).getUTCDay()];
 const pad=n=>String(n).padStart(2,"0"),mins=Math.round((t-Date.now())/6e4),hh=Math.floor(mins/60),mm=mins%60;
 return dow+" "+p.d+" "+MONS[p.mo-1]+" · "+pad(p.h)+":"+pad(p.mi)+" (in "+(hh>0?hh+" h ":"")+mm+" min)"};
})();
