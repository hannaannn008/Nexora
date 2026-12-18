/* js/exam-command-engine.js - NEXORA 49-DAY EXAM COMMAND CENTRE: data model, calendar, chapter tracker, adaptive timetable generator,
   session records, recovery, feasibility projection. Pure logic (no DOM). Namespace: XC. Storage: S.examCommand (safe-migrated, backed up). */
(function(){
"use strict";
if(window.XC)return;
const g=(f,d)=>{try{return f()}catch(e){return d}};
const P2=n=>String(n).padStart(2,"0");
const XC=window.XC={v:1,_now:null,now(){return this._now!=null?this._now:Date.now()}};
const dstr=d=>d.getFullYear()+"-"+P2(d.getMonth()+1)+"-"+P2(d.getDate());
const RX=/^(\d{4})-(\d{2})-(\d{2})$/;
const pd=s=>{const m=RX.exec(s||"");if(!m)return null;const d=new Date(+m[1],+m[2]-1,+m[3]);return d.getMonth()==+m[2]-1?d:null};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return dstr(d)};
const dd=(a,b)=>{const x=pd(a),y=pd(b);return Math.round((Date.UTC(y.getFullYear(),y.getMonth(),y.getDate())-Date.UTC(x.getFullYear(),x.getMonth(),x.getDate()))/864e5)};
const atT=(s,hm)=>{const d=pd(s);return new Date(d.getFullYear(),d.getMonth(),d.getDate(),+hm.slice(0,2),+hm.slice(3,5))};
const mm=(a,b)=>(+b.slice(0,2)*60+ +b.slice(3,5))-(+a.slice(0,2)*60+ +a.slice(3,5));
XC.today=()=>dstr(new Date(XC.now()));
XC.addD=addD;XC.dd=dd;XC.atT=atT;XC.pd=pd;XC.dstr=dstr;
XC.fmt12=hm=>{let h=+hm.slice(0,2);const m=hm.slice(3,5),ap=h>=12?"PM":"AM";h=h%12||12;return h+":"+m+" "+ap};
XC.fmtDate=(s,long)=>{const d=pd(s);return d?d.toLocaleDateString("en-GB",{day:"2-digit",month:long?"long":"short",year:"numeric"}):"—"};
XC.dow=s=>pd(s).getDay();

/* ---------- FIXED study blocks (exactly as specified; never merged, extended or invented) ---------- */
const HOL=[["05:30","07:30"],["08:30","10:50"],["11:00","13:00"],["14:00","16:00"],["17:30","19:30"],["20:30","21:50"],["22:00","22:45"]];
const SCH=[["05:30","07:30"],["17:30","19:30"],["20:30","21:50"],["22:00","22:45"]];
const SLOTCODE={"0530":1,"0830":2,"1100":3,"1400":4,"1730":5,"2030":6,"2200":7};
XC.SLOTCODE=SLOTCODE;
XC.BLOCKS={holiday:HOL,school:SCH};
XC.TOTAL={holiday:HOL.reduce((s,x)=>s+mm(x[0],x[1]),0),school:SCH.reduce((s,x)=>s+mm(x[0],x[1]),0)};
XC.slots=(date,mode)=>(XC.BLOCKS[mode]||[]).map(([a,b],i)=>({key:a.replace(":",""),n:i+1,start:a,end:b,mins:mm(a,b),s:atT(date,a).getTime(),e:atT(date,b).getTime()}));
XC.hm=m=>{const h=Math.floor(m/60),r=m%60;return h?h+"h"+(r?" "+P2(r)+"m":""):r+"m"};

/* ---------- defaults (Part 2 / Part 3) ---------- */
const PT={
"PT-1":["2026-12-07",{Physics:["Units and Measurements","Motion in a Straight Line","Motion in a Plane","Laws of Motion","Work, Energy and Power","Rotational Motion","Gravitation"],Chemistry:["Some Basic Concepts","Structure of Atom","Classification of Elements","Chemical Bonding","Chemical Thermodynamics"],Mathematics:["Quadratic Equations and Inequalities","Logarithms","Sequence and Series","Trigonometric Ratios and Identities","Complex Numbers","Permutation and Combination","Binomial Theorem"]}],
"PT-2":["2026-12-14",{Physics:["Mechanical Properties of Solids and Fluids","Thermal Properties of Matter","Thermodynamics","Kinetic Theory of Gases","Oscillation and Waves"],Chemistry:["Redox Reactions","Equilibrium","Organic Chemistry","Hydrocarbons","P-Block Elements (Groups 13 and 14)"],Mathematics:["Straight Line","Circles","Parabola","Ellipse","Hyperbola","Sets","Relations and Functions","Statistics"]}],
"PT-3":["2026-12-21",{Physics:["Electric Charges and Fields","Electrostatic Potential and Capacitance","Moving Charges and Magnetism","Magnetism and Matter","Electromagnetic Induction","Alternating Current","Electromagnetic Waves"],Chemistry:["Solutions","Electrochemistry","Chemical Kinetics","D and F Block Elements","Coordination Compounds","P-Block Elements"],Mathematics:["Functions","Inverse Trigonometric Functions","Limits","Continuity and Differentiability","Methods of Differentiation","Applications of Derivatives"]}],
"PT-4":["2026-12-28",{Physics:["Ray Optics","Wave Optics","Dual Nature of Matter","Atoms","Nuclei","Semiconductors"],Chemistry:["Haloalkanes and Haloarenes","Alcohols, Phenols and Ethers","Aldehydes, Ketones and Carboxylic Acids","Amines","Biomolecules"],Mathematics:["Integration","Area Under Curve","Differential Equations","Vectors","Three-Dimensional Geometry","Matrices and Determinants","Probability"]}]};
const FT=["2026-12-30","2027-01-01","2027-01-03","2027-01-05","2027-01-07","2027-01-09","2027-01-11","2027-01-13","2027-01-15","2027-01-17"];
const SUBJ=["Physics","Chemistry","Mathematics"];
XC.SUBJ=SUBJ;
const cp=o=>JSON.parse(JSON.stringify(o));
function defCal(){const c=Object.entries(PT).map(([id,[date,syl]])=>({id,name:id,type:"PT",date,full:false,syllabus:cp(syl),cancelled:false}));FT.forEach((date,i)=>c.push({id:"FT-"+(i+1),name:"FT-"+(i+1),type:"FT",date,full:true,syllabus:null,cancelled:false}));return c}
const DEFCH=[["ray","Ray Optics","Physics",420,180,120],["wave","Wave Optics","Physics",300,150,90],["atoms","Atoms and Nuclei","Physics",300,150,90],["semi","Semiconductors","Physics",240,120,80],["bio","Biomolecules","Chemistry",240,90,90],["vec","Vectors","Mathematics",240,150,90],["3d","Three-Dimensional Geometry","Mathematics",360,180,120]];
function defChapters(){return DEFCH.map(([id,name,subject,learn,pyq,rev])=>({id,name,subject,examId:"PT-4",learn,pyq,rev}))}
XC.STAGES=["Not started","Learning","First learning completed","PYQs completed","Revision completed","Mastered"];
XC.CATS={A:"Exam preparation",B:"Unfinished chapter learning",C:"PYQ practice",D:"Revision",E:"Mock examination analysis",F:"Backlog recovery"};
const TKN={learn:"Concept Learning",pyq:"PYQ Practice",rev:"First Revision"};XC.TKN=TKN;
const DEFSET=()=>({assume:{0:"holiday",1:"school",2:"school",3:"school",4:"school",5:"school",6:"holiday"},buf:1,promptOn:true});

/* ---------- storage / validation ---------- */
let lastRef=null,cache={};
function norm(){
 let X=S.examCommand;if(!X||typeof X!="object"||Array.isArray(X))X=S.examCommand={};
 for(const k of["dailyModes","generatedSchedules","sessionRecords","chapterProgress","examHistory","settings","notificationState"])if(!X[k]||typeof X[k]!="object"||Array.isArray(X[k]))X[k]={};
 if(!Array.isArray(X.calendar))X.calendar=[];if(!Array.isArray(X.chapters))X.chapters=[];
 X.v=1;X.rev=+X.rev||0;
 const seen=new Set();
 X.calendar=X.calendar.filter(e=>e&&typeof e=="object"&&e.id&&typeof e.name=="string"&&pd(e.date)&&!seen.has(e.id)&&seen.add(e.id)).map(e=>({id:String(e.id),name:String(e.name||e.id).slice(0,40),type:e.type=="FT"?"FT":e.type=="X"?"X":"PT",date:e.date,full:!!e.full,syllabus:e.syllabus&&typeof e.syllabus=="object"?SUBJ.reduce((o,s)=>(o[s]=Array.isArray(e.syllabus[s])?e.syllabus[s].map(String).filter(Boolean):[],o),{}):null,cancelled:!!e.cancelled}));
 if(!X.seeded&&!X.calendar.length){X.calendar=defCal();}X.seeded=true;
 X.calendar.forEach(e=>{if(!e.full&&!e.syllabus)e.syllabus={Physics:[],Chemistry:[],Mathematics:[]}});
 const cs=new Set();X.chapters=X.chapters.filter(c=>c&&c.id&&c.name&&SUBJ.includes(c.subject)&&!cs.has(c.id)&&cs.add(c.id)).map(c=>({id:String(c.id),name:String(c.name),subject:c.subject,examId:c.examId||"PT-4",learn:Math.max(30,+c.learn||240),pyq:Math.max(0,+c.pyq||120),rev:Math.max(0,+c.rev||90)}));
 if(!X.chapSeeded&&!X.chapters.length)X.chapters=defChapters();X.chapSeeded=true;
 for(const d of Object.keys(X.dailyModes)){const m=X.dailyModes[d];if(!pd(d)||!m||(m.mode!="school"&&m.mode!="holiday"))delete X.dailyModes[d];else{m.at=+m.at||0;if(!Array.isArray(m.changes))m.changes=[]}}
 for(const d of Object.keys(X.sessionRecords)){const r=X.sessionRecords[d];if(!pd(d)||!r||typeof r!="object"){delete X.sessionRecords[d];continue}for(const k of Object.keys(r))if(!SLOTCODE[k]||!r[k]||(r[k].status!="done"&&r[k].status!="missed"))delete r[k]}
 for(const d of Object.keys(X.generatedSchedules)){const s=X.generatedSchedules[d];if(!pd(d)||!s||(s.mode!="school"&&s.mode!="holiday")||!Array.isArray(s.sessions)||s.sessions.some(x=>!x||!SLOTCODE[x.key]||!(x.mins>0)||!/^[A-F]$/.test(x.cat)))delete X.generatedSchedules[d]}
 for(const id of Object.keys(X.chapterProgress)){const p=X.chapterProgress[id];if(!p||typeof p!="object"){delete X.chapterProgress[id];continue}p.stage=Math.max(0,Math.min(5,+p.stage||0));if(!Array.isArray(p.hist))p.hist=[];p.mins={learn:0,pyq:0,rev:0,...(p.mins||{})}}
 for(const id of Object.keys(X.examHistory)){const h=X.examHistory[id];if(!h||typeof h!="object")delete X.examHistory[id];else if(!h.done||typeof h.done!="object")h.done={}}
 X.settings={...DEFSET(),...X.settings};X.settings.assume={...DEFSET().assume,...(X.settings.assume||{})};X.settings.buf=Math.max(0,Math.min(10,+X.settings.buf||0));
 if(!X.notificationState||typeof X.notificationState!="object")X.notificationState={};
 lastRef=S.examCommand;cache={};return X}
function X(){if(S.examCommand!==lastRef||!lastRef)norm();return S.examCommand}
XC.X=X;XC.norm=()=>{lastRef=null;return X()};
function touch(){const x=X();x.rev++;cache={};try{save()}catch(e){}}
XC.touch=touch;
XC.merge=function(cur,inc){try{if(!inc||typeof inc!="object")return cur;const c=cp(cur||{}),i=cp(inc);const o={...i,...c};
 o.calendar=(c.calendar&&c.calendar.length?c.calendar:i.calendar)||[];o.chapters=(c.chapters&&c.chapters.length?c.chapters:i.chapters)||[];
 for(const k of["dailyModes","generatedSchedules","examHistory","chapterProgress","notificationState"])o[k]={...(i[k]||{}),...(c[k]||{})};
 o.sessionRecords={};const days=new Set([...Object.keys(i.sessionRecords||{}),...Object.keys(c.sessionRecords||{})]);
 days.forEach(d=>{o.sessionRecords[d]={...((i.sessionRecords||{})[d]||{})};const cr=(c.sessionRecords||{})[d]||{};for(const k in cr){const a=o.sessionRecords[d][k];if(!a||(cr[k].at||0)>=(a.at||0))o.sessionRecords[d][k]=cr[k]}});
 o.settings={...(i.settings||{}),...(c.settings||{})};return o}catch(e){return cur}};

/* ---------- calendar & active exam ---------- */
const JEE=()=>({id:"JEE",name:"JEE Main",type:"MAIN",date:S.set&&pd(S.set.date)?S.set.date:"2027-01-20",full:true,syllabus:null,cancelled:false,virtual:true});
XC.exams=function(){const k="ex"+X().rev+S.set.date;if(cache[k])return cache[k];const l=X().calendar.filter(e=>!e.cancelled).concat([JEE()]);l.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.virtual?1:0)-(b.virtual?1:0));return cache[k]=l};
XC.exam=id=>id=="JEE"?JEE():X().calendar.find(e=>e.id==id)||null;
XC.cut=e=>atT(e.date,"17:00").getTime();
XC.examAt=ms=>XC.exams().find(e=>XC.cut(e)>ms)||null;
XC.active=()=>XC.examAt(XC.now());
XC.nextAfter=e=>{const l=XC.exams(),i=l.findIndex(x=>x.id==e.id);return l[i+1]||null};
XC.syllabus=function(e){if(!e)return{Physics:[],Chemistry:[],Mathematics:[]};if(e.syllabus&&!e.full)return e.syllabus;if(e.syllabus&&e.full&&SUBJ.some(s=>e.syllabus[s].length))return e.syllabus;
 const o={Physics:[],Chemistry:[],Mathematics:[]};X().calendar.filter(x=>x.type=="PT"&&!x.cancelled&&x.syllabus).forEach(x=>SUBJ.forEach(s=>x.syllabus[s].forEach(t=>{if(!o[s].includes(t))o[s].push(t)})));return o};
XC.examName=id=>{const e=XC.exam(id);return e?e.name:String(id||"")};
XC.hist=id=>{const h=X().examHistory;return h[id]||(h[id]={attended:null,confirmedAt:null,done:{}})};
XC.pendingExamConfirms=function(){const now=XC.now(),t=XC.today();return XC.exams().filter(e=>XC.cut(e)<=now&&dd(e.date,t)<=14&&(X().examHistory[e.id]||{}).attended==null)};
XC.confirmExam=function(id,attended){const h=XC.hist(id);h.attended=!!attended;h.confirmedAt=XC.now();touch();return h};
XC.toggleTopic=function(id,subj,topic){const h=XC.hist(id),k=subj+"|"+topic;if(h.done[k])delete h.done[k];else h.done[k]=XC.now();touch()};
XC.syllabusProgress=function(e){const s=XC.syllabus(e),h=(X().examHistory[e.id]||{}).done||{};let t=0,d=0;SUBJ.forEach(j=>s[j].forEach(tp=>{t++;if(h[j+"|"+tp])d++}));return{total:t,done:d,pct:t?Math.round(d/t*100):0}};
XC.upsertExam=function(e){const x=X(),i=x.calendar.findIndex(y=>y.id==e.id);const n={id:e.id,name:String(e.name||e.id).slice(0,40),type:e.type||"X",date:e.date,full:!!e.full,syllabus:e.syllabus||null,cancelled:!!e.cancelled};if(!pd(n.date))return false;if(i>=0)x.calendar[i]=n;else x.calendar.push(n);norm();touch();XC.replan("calendar");return true};
XC.resetCalendar=function(){X().calendar=defCal();touch();XC.replan("calendar")};

/* ---------- day type ---------- */
XC.mode=d=>(X().dailyModes[d]||{}).mode||null;
XC.assumed=d=>X().settings.assume[XC.dow(d)]=="holiday"?"holiday":"school";
XC.effMode=d=>XC.mode(d)||XC.assumed(d);
XC.setMode=function(date,mode,src){if(!pd(date)||(mode!="school"&&mode!="holiday"))return{ok:false};const x=X(),cur=x.dailyModes[date],t=XC.now();
 const ch=cur&&cur.mode!=mode;if(cur&&cur.mode==mode){return{ok:true,same:true}}
 x.dailyModes[date]={mode,at:cur?cur.at:t,src:src||"app",changes:[...(cur?cur.changes:[]),{mode,at:t,src:src||"app"}]};
 touch();XC.generate(date,{reason:ch?"mode-change":"mode"});return{ok:true,changed:!!ch}};

/* ---------- records ---------- */
XC.sched=d=>X().generatedSchedules[d]||null;
XC.rec=(d,k)=>(X().sessionRecords[d]||{})[k]||null;
XC.setRec=function(date,key,status,src,force){if(!pd(date)||!SLOTCODE[key]||(status!="done"&&status!="missed"))return{ok:false,why:"bad"};
 const sc=XC.sched(date);if(!sc)return{ok:false,why:"noschedule"};const s=sc.sessions.find(x=>x.key==key);if(!s)return{ok:false,why:"nosession"};
 const x=X(),cur=XC.rec(date,key);if(cur&&cur.status==status)return{ok:true,same:true};if(cur&&src=="notification"&&!force)return{ok:false,why:"already"};
 if(!force&&src!="notification"&&atT(date,s.start).getTime()>XC.now())return{ok:false,why:"future"};
 const r={status,at:XC.now(),src:src||"app",mins:s.mins,cat:s.cat,tk:s.tk||null,chId:s.chId||null,examId:s.examId||null,n:s.n,start:s.start,end:s.end,prev:cur?[...(cur.prev||[]),{status:cur.status,at:cur.at}]:[]};
 (x.sessionRecords[date]=x.sessionRecords[date]||{})[key]=r;XC.recompute();touch();
 if(date==XC.today())XC.replan(status=="missed"?"missed":"record");return{ok:true,rec:r}};
XC.clearRec=function(date,key){const x=X();if(x.sessionRecords[date]&&x.sessionRecords[date][key]){delete x.sessionRecords[date][key];XC.recompute();touch()}};
XC.chMins=function(){const k="cm"+X().rev;if(cache[k])return cache[k];const o={};const R=X().sessionRecords;for(const d in R)for(const k2 in R[d]){const r=R[d][k2];if(r.status=="done"&&r.chId&&r.tk){const m=o[r.chId]=o[r.chId]||{learn:0,pyq:0,rev:0};m[r.tk]=(m[r.tk]||0)+(r.mins||0)}}return cache[k]=o};
XC.recompute=function(){cache={};const x=X(),m=XC.chMins();x.chapters.forEach(c=>{const p=x.chapterProgress[c.id]=x.chapterProgress[c.id]||{stage:0,hist:[],mins:{learn:0,pyq:0,rev:0}};p.mins={learn:0,pyq:0,rev:0,...(m[c.id]||{})};
  if(p.stage==0&&p.mins.learn>0){p.stage=1;p.hist.push({stage:1,at:XC.now(),how:"auto: first learning session completed"})}})};

/* ---------- chapters ---------- */
XC.chDeadline=c=>{const e=XC.exam(c.examId);return e&&!e.cancelled&&e.type!="MAIN"?addD(e.date,-X().settings.buf):addD(JEE().date,-22)};
function mkChapters(){const x=X(),m=XC.chMins();return x.chapters.map(c=>{const p=x.chapterProgress[c.id]||{stage:0};return{...c,stage:p.stage||0,mins:{learn:0,pyq:0,rev:0,...(m[c.id]||{})},deadline:XC.chDeadline(c)}})}
function work(c,pl){const m=c.mins,p=(pl&&pl[c.id])||{learn:0,pyq:0,rev:0},st=c.stage;if(st>=5)return{tk:null,rem:0,total:0,wait:null,done:true};
 const L=Math.max(0,c.learn-m.learn-p.learn),Y=Math.max(0,c.pyq-m.pyq-p.pyq),V=Math.max(0,c.rev-m.rev-p.rev);
 const total=(st<2?L:0)+(st<3?Y:0)+(st<4?V:0);let tk=null,rem=0,wait=null;
 if(st<2){if(L>0){tk="learn";rem=L}else wait="first"}else if(st==2){if(Y>0){tk="pyq";rem=Y}else wait="pyq"}else if(st==3){if(V>0){tk="rev";rem=V}else wait="rev"}else wait="mastered";
 return{tk,rem,total,wait}}
XC.work=work;
XC.chapters=function(){return mkChapters().map(c=>{const w=work(c);return{...c,...w,need:{learn:c.learn,pyq:c.pyq,rev:c.rev},learnPct:c.learn?Math.min(100,Math.round(c.mins.learn/c.learn*100)):100,pyqPct:c.pyq?Math.min(100,Math.round(c.mins.pyq/c.pyq*100)):100,revPct:c.rev?Math.min(100,Math.round(c.mins.rev/c.rev*100)):100,stageName:XC.STAGES[c.stage]}})};
XC.confirmStage=function(id,target){const x=X(),p=x.chapterProgress[id];if(!p)return{ok:false};target=+target;if(target<0||target>5)return{ok:false};if(target>p.stage+1)return{ok:false,why:"sequential"};
 p.hist.push({stage:target,at:XC.now(),how:"confirmed by user",from:p.stage});p.stage=target;touch();XC.replan("stage");return{ok:true}};
XC.setEstimate=function(id,learn,pyq,rev){const c=X().chapters.find(y=>y.id==id);if(!c)return;c.learn=Math.max(30,+learn||c.learn);c.pyq=Math.max(0,+pyq||0);c.rev=Math.max(0,+rev||0);touch();XC.replan("estimate")};

/* ---------- capacity & planning ---------- */
function capacity(from,to,nowMs){let m=0;if(to<from)return 0;for(let d=from;d<=to;d=addD(d,1)){const md=XC.effMode(d),isT=d==XC.today();for(const [a,b] of XC.BLOCKS[md]){if(isT&&atT(d,b).getTime()<=nowMs)continue;m+=mm(a,b)}}return m}
XC.capacity=(a,b)=>capacity(a,b,XC.now());
function share(date,E,cands,pl,capOf){if(!cands.length)return{share:0,r:0};const rem=c=>work(c,pl).rem+Math.max(0,work(c,pl).total-work(c,pl).rem)*0;
 const by={};cands.forEach(c=>{const w=work(c,pl);by[c.deadline]=(by[c.deadline]||0)+w.total});let r=0,cum=0;Object.keys(by).sort().forEach(dl=>{cum+=by[dl];r=Math.max(r,cum/Math.max(1,capOf(dl<date?date:dl)))});
 if(!E)return{share:1,r};const dt=dd(date,E.date),need=E.type=="PT"?(dt<=0?.8:dt==1?.7:dt<=3?.55:dt<=6?.45:.35):.6,minE=dt<=1?.5:.25;
 return{share:Math.min(1-minE,Math.max(1-need,r*1.1,.2)),r,E,dt}}
function analysisExam(date,slotS,used){const t=XC.today();for(const e of XC.exams()){if(e.virtual&&e.date>t)continue;const c=XC.cut(e);if(c>slotS||dd(e.date,date)>2||dd(e.date,date)<0)continue;const h=X().examHistory[e.id];if(h&&h.attended===false)continue;if(used.has(e.id))continue;
  const R=X().sessionRecords;let n=0;for(const d in R)for(const k in R[d])if(R[d][k].status=="done"&&R[d][k].cat=="E"&&R[d][k].examId==e.id)n++;if(n===0)return e}return null}
function missedChapters(date){const o=[];for(let i=1;i<=2;i++){const r=X().sessionRecords[addD(date,-i)]||{};for(const k in r)if(r[k].status=="missed"&&r[k].chId&&!o.includes(r[k].chId))o.push(r[k].chId)}return o}
function planDay(date,mode,st,o){o=o||{};const frozen=o.frozen||{},slots=XC.slots(date,mode),nowMs=XC.now(),pl=st.planned=st.planned||{};
 const capCache={},capOf=dl=>capCache[dl]!=null?capCache[dl]:(capCache[dl]=capacity(date,dl,nowMs));
 const E0=XC.examAt(atT(date,"00:00").getTime()),cands0=st.ch.filter(c=>work(c,pl).tk),sh=share(date,E0,cands0,pl,capOf);
 const out=[],used={},usedE=new Set();let cum=0,bAss=0,prev=null,recDone=false;const rec=missedChapters(date);
 const dayMin=slots.reduce((s,x)=>s+x.mins,0);
 for(const sl of slots){cum+=sl.mins;const fr=frozen[sl.key];
  if(fr){out.push(fr);if(fr.chId){used[fr.chId]=(used[fr.chId]||0)+1;bAss+=sl.mins}else if(fr.cat=="E"&&fr.examId)usedE.add(fr.examId);prev=fr.chId||null;continue}
  const ex=XC.examAt(sl.s);
  const base={key:sl.key,n:sl.n,start:sl.start,end:sl.end,mins:sl.mins};
  const ae=(o.noAnalysis?null:analysisExam(date,sl.s,usedE));
  if(ae){usedE.add(ae.id);out.push({...base,cat:"E",examId:ae.id,chId:null,tk:null});prev=null;continue}
  const wantB=sh.share>0&&(sh.share*cum-bAss)>=sl.mins*.5;let pick=null;
  if(wantB){let cs=st.ch.map(c=>({c,w:work(c,pl)})).filter(x=>x.w.tk&&x.w.rem>0&&(x.w.tk!="learn"||sl.mins>=80)&&(used[x.c.id]||0)<2&&x.c.id!=prev);
   if(!cs.length)cs=st.ch.map(c=>({c,w:work(c,pl)})).filter(x=>x.w.tk&&x.w.rem>0&&(used[x.c.id]||0)<3&&x.c.id!=prev&&(sl.mins>=60||x.w.tk!="learn"));
   if(!recDone&&rec.length){const r=cs.filter(x=>rec.includes(x.c.id));if(r.length)cs=r}
   cs.forEach(x=>{const urg=x.w.total/Math.max(60,capOf(x.c.deadline<date?date:x.c.deadline));x.sc=(x.c.stage==0&&x.c.mins.learn==0?1e5:0)+urg*1e4-(used[x.c.id]||0)*3e3+(x.w.tk=="learn"?500:0)+(x.c.mins.learn+x.c.mins.pyq+x.c.mins.rev>0?200:0)});
   cs.sort((a,b)=>b.sc-a.sc||(a.c.id<b.c.id?-1:1));pick=cs[0]||null}
  if(pick){const c=pick.c,tk=pick.w.tk,isRec=!recDone&&rec.includes(c.id);if(isRec)recDone=true;
   const ent={...base,cat:isRec?"F":tk=="learn"?"B":tk=="pyq"?"C":"D",tk,chId:c.id,examId:ex?ex.id:null};
   pl[c.id]=pl[c.id]||{learn:0,pyq:0,rev:0};pl[c.id][tk]+=Math.min(sl.mins,pick.w.rem);used[c.id]=(used[c.id]||0)+1;bAss+=sl.mins;prev=c.id;out.push(ent);continue}
  prev=null;
  if(ex)out.push({...base,cat:"A",examId:ex.id,chId:null,tk:null});
  else out.push({...base,cat:"D",examId:null,chId:null,tk:null,free:true})}
 return{sessions:out,share:sh.share,r:sh.r,dayMin}}
XC.planDay=planDay;
function realState(){return{ch:mkChapters(),planned:{}}}
function pack(s){return{key:s.key,n:s.n,start:s.start,end:s.end,mins:s.mins,cat:s.cat,tk:s.tk||null,chId:s.chId||null,examId:s.examId||null,free:!!s.free}}
XC.generate=function(date,o){o=o||{};const mode=XC.mode(date);if(!mode)return null;const x=X(),old=x.generatedSchedules[date],now=XC.now(),frozen={};
 const recs=x.sessionRecords[date]||{};
 const okKeys=new Set(XC.BLOCKS[mode].map(b=>b[0].replace(":","")));
 if(old&&old.mode==mode)old.sessions.forEach(s=>{if(recs[s.key]||atT(date,s.start).getTime()<=now)frozen[s.key]=s});
 for(const k in recs){if(frozen[k])continue;const rc=recs[k],os=old&&old.sessions.find(s=>s.key==k);frozen[k]=os?{...os,legacy:!okKeys.has(k)}:{key:k,n:rc.n,start:rc.start,end:rc.end,mins:rc.mins,cat:rc.cat,tk:rc.tk,chId:rc.chId,examId:rc.examId,legacy:!okKeys.has(k)}}
 /* sessions already recorded (even if the plan changed) stay exactly as recorded */
 const keyed={};for(const k in frozen)keyed[k]=frozen[k];
 const sessKeys=new Set(XC.BLOCKS[mode].map(b=>b[0].replace(":","")));
 const st=realState();const res=planDay(date,mode,st,{frozen:Object.fromEntries(Object.entries(keyed).filter(([k])=>sessKeys.has(k)))});
 let sessions=res.sessions.map(pack);Object.entries(keyed).forEach(([k,v])=>{if(!sessKeys.has(k))sessions.push({...pack(v),legacy:true})});
 sessions.sort((a,b)=>a.start<b.start?-1:1);
 x.generatedSchedules[date]={mode,gen:now,reason:o.reason||"",share:Math.round(res.share*100)/100,sessions};touch();return x.generatedSchedules[date]};
XC.replan=function(why){const t=XC.today();if(XC.mode(t)&&XC.sched(t))XC.generate(t,{reason:why});try{window.XCN&&XCN.sync&&XCN.sync()}catch(e){}};
XC.ensure=function(){const t=XC.today(),m=XC.mode(t),s=XC.sched(t);if(m&&(!s||s.mode!=m))XC.generate(t,{reason:"ensure"});XC.recompute();return XC.exam}
/* provisional preview for a date that is not classified yet (never stored) */
XC.preview=function(date){const md=XC.mode(date)||XC.assumed(date),st=realState(),t=XC.today();
 /* advance assumed progress through the days in between so tomorrow reflects today's plan */
 if(date>t){const cur=XC.sched(t);if(cur&&cur.mode)cur.sessions.forEach(s=>{if(s.chId&&s.tk&&!XC.rec(t,s.key)&&atT(t,s.end).getTime()>XC.now()){const c=st.ch.find(y=>y.id==s.chId);if(c)c.mins[s.tk]+=s.mins}})}
 return{mode:md,provisional:!XC.mode(date),...planDay(date,md,st,{})}};

/* ---------- projection (feasibility) ---------- */
XC.project=function(){const k="pj"+X().rev+XC.today()+Math.floor(XC.now()/6e5);if(cache[k])return cache[k];
 const st=realState(),t=XC.today(),x=X(),fin={},prep={},ch0=st.ch;ch0.forEach(c=>{if(c.stage>=4)fin[c.id]=t});
 const dls=ch0.map(c=>c.deadline).sort(),last=dls.length?dls[dls.length-1]:addD(t,30),horizon=addD(last,3);
 let rem0=0;ch0.forEach(c=>{rem0+=work(c).total});
 for(let d=t;d<=horizon;d=addD(d,1)){if(ch0.every(c=>c.stage>=4))break;const md=XC.effMode(d);st.planned={};
  const frozen={};if(d==t){XC.slots(d,md).forEach(s=>{if(s.e<=XC.now()||XC.rec(d,s.key))frozen[s.key]={key:s.key,n:s.n,start:s.start,end:s.end,mins:s.mins,cat:"A",examId:null,chId:null,tk:null,dead:true}})}
  const r=planDay(d,md,st,{frozen,noAnalysis:true});
  r.sessions.forEach(s=>{if(s.dead)return;if(s.cat=="A"&&s.examId)prep[s.examId]=(prep[s.examId]||0)+s.mins});
  for(const cid in st.planned){const c=st.ch.find(y=>y.id==cid),p=st.planned[cid];["learn","pyq","rev"].forEach(k=>c.mins[k]+=p[k]||0)}
  st.ch.forEach(c=>{if(c.stage<1&&c.mins.learn>0)c.stage=1;let w=work(c),guard=0;while(w.wait&&w.wait!="mastered"&&c.stage<4&&guard++<4){c.stage++;w=work(c)}if(c.stage>=4&&!fin[c.id])fin[c.id]=d})}
 const rows=ch0.map(c=>({id:c.id,name:c.name,deadline:c.deadline,finish:fin[c.id]||null,ok:!!fin[c.id]&&fin[c.id]<=c.deadline,total:work(c).total}));
 const lastDl=dls.length?dls[dls.length-1]:t,cap=capacity(t,lastDl,XC.now());
 const all=rows.every(r=>r.ok),imp=rem0>cap,tight=!imp&&rem0>cap*.6;
 return cache[k]={rows,prep,rem:rem0,cap,allOk:all&&rows.length>0,impossible:imp,tight,finishAll:all?rows.reduce((m,r)=>r.finish&&r.finish>m?r.finish:m,t):null,lastDeadline:lastDl}};

/* ---------- reporting ---------- */
XC.view=function(date){date=date||XC.today();const mode=XC.mode(date),sc=XC.sched(date);let sessions=[];
 if(sc&&mode)sessions=sc.sessions.map(s=>{const r=XC.rec(date,s.key),sT=atT(date,s.start).getTime(),eT=atT(date,s.end).getTime(),now=XC.now();
  return{...s,rec:r,status:r?r.status:"pending",started:sT<=now,ended:eT<=now,awaiting:!r&&eT<=now,inProgress:!r&&sT<=now&&eT>now}});
 const tot=sessions.reduce((a,s)=>a+s.mins,0),done=sessions.filter(s=>s.status=="done"),missed=sessions.filter(s=>s.status=="missed"),pend=sessions.filter(s=>s.status=="pending");
 const dm=done.reduce((a,s)=>a+s.mins,0),mi=missed.reduce((a,s)=>a+s.mins,0);
 return{date,mode,sessions,total:tot,doneMin:dm,missedMin:mi,pendMin:pend.reduce((a,s)=>a+s.mins,0),pct:tot?Math.round(dm/tot*100):0,nDone:done.length,nMissed:missed.length,nPend:pend.length,nAwait:pend.filter(s=>s.awaiting).length,n:sessions.length}};
XC.label=function(s){if(s.cat=="A")return"Study time for "+XC.examName(s.examId);if(s.cat=="E")return"Mock analysis — "+XC.examName(s.examId);if(s.chId){const c=X().chapters.find(y=>y.id==s.chId);return(c?c.name:s.chId)+" — "+(TKN[s.tk]||"Study")+(s.cat=="F"?" (Recovery)":"")}return s.free?"Self-directed revision":"Study session"};
XC.outstanding=function(){const out=[],t=XC.today(),now=XC.now();for(let i=0;i<=14;i++){const d=addD(t,-i),sc=XC.sched(d);if(!sc)continue;sc.sessions.forEach(s=>{if(!XC.rec(d,s.key)&&atT(d,s.end).getTime()<=now)out.push({date:d,...s})})}return out.sort((a,b)=>a.date+a.start<b.date+b.start?-1:1)};
XC.consistency=function(){const t=XC.today(),o=[];for(let i=6;i>=0;i--){const d=addD(t,-i),v=XC.view(d);const pl=v.sessions.filter(s=>s.status!="pending"||s.ended).length,dn=v.nDone;o.push({date:d,planned:v.n,counted:pl,done:dn,pct:pl?Math.round(dn/pl*100):null,mode:v.mode})}
 const P=o.reduce((a,b)=>a+b.counted,0),D=o.reduce((a,b)=>a+b.done,0);return{days:o,planned:P,done:D,pct:P?Math.round(D/P*100):null}};
XC.recovery=function(){const t=XC.today(),y=addD(t,-1),v=XC.view(y);if(!v.n)return null;const miss=v.sessions.filter(s=>s.status=="missed"||s.awaiting),hp=miss.filter(s=>s.chId&&s.cat!="A");
 const ch=XC.chapters(),still=hp.filter(s=>{const c=ch.find(z=>z.id==s.chId);return c&&c.rem>0});
 return{date:y,total:v.n,done:v.nDone,missed:miss.length,hp:still.length}};
XC.weekly=function(){const t=XC.today(),from=addD(t,-6);let done=0,missed=0,pend=0;const chp={};for(let i=0;i<7;i++){const d=addD(t,-i),v=XC.view(d);done+=v.nDone;missed+=v.nMissed+v.sessions.filter(s=>s.awaiting).length;v.sessions.forEach(s=>{if(s.status=="done"&&s.chId)chp[s.chId]=(chp[s.chId]||0)+s.mins})}
 const chs=XC.chapters(),prog=chs.filter(c=>chp[c.id]),ns=chs.filter(c=>c.stage==0&&!c.mins.learn),pj=XC.project(),adj=[];
 if(pj.impossible)adj.push("The remaining backlog cannot fit in the available hours — reduce estimates or drop lower-priority work.");else if(pj.tight)adj.push("Backlog is tight: protect the morning sessions for unfinished chapters.");
 if(missed>done&&(done+missed)>0)adj.push("More sessions were missed than completed — keep tomorrow light and answer every session prompt.");if(ns.length)adj.push(ns.length+" chapter(s) still not started: "+ns.map(c=>c.name).join(", ")+".");if(!adj.length)adj.push("On track — keep the current plan.");
 const a=XC.active();return{from,to:t,done,missed,progressed:prog.map(c=>c.name),notStarted:ns.map(c=>c.name),exam:a?{name:a.name,pct:XC.prepProgress(a).pct}:null,adj}};
XC.prepProgress=function(e){if(!e)return{pct:0,done:0,planned:0};let done=0;const R=X().sessionRecords;for(const d in R)for(const k in R[d]){const r=R[d][k];if(r.status=="done"&&r.cat=="A"&&r.examId==e.id)done+=r.mins||0}
 const left=(XC.project().prep||{})[e.id]||0,pl=done+left;return{pct:pl?Math.min(100,Math.round(done/pl*100)):0,done,planned:pl}};
XC.urgent=function(){const pj=XC.project(),ch=XC.chapters().filter(c=>c.stage<4&&c.total>0).map(c=>{const dl=c.deadline,cap=Math.max(1,XC.capacity(XC.today(),dl<XC.today()?XC.today():dl));return{...c,ratio:c.total/cap,daysLeft:XC.dd(XC.today(),dl)}});ch.sort((a,b)=>(b.stage==0&&!b.mins.learn)-(a.stage==0&&!a.mins.learn)||b.ratio-a.ratio);return ch};
XC.sig=function(){const a=XC.active();return(a?a.id:"-")+"|"+XC.today()+"|"+X().rev+"|"+XC.outstanding().length+"|"+XC.pendingExamConfirms().length};
})();
