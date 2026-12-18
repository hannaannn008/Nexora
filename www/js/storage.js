/* js/storage.js — versioned storage (IndexedDB primary, localStorage fallback), migration, images, safe save */
const SCHEMA=3;
const DEF={v:SCHEMA,set:{date:"2027-01-20",theme:"aether",red:false,n:18},mem:{},att:[],ses:[],uq:[]};
const EXTRA=()=>({ipk:[],mtm:{},mai:{},mtl:[],mt:[],mtx:{},cl:[],cs:0,cards:[],cmem:{},qx:{},mv:{},cp:[],rt:[],bl:[],pl:{},mk:[],bkp:{last:null,n:0},nt:{},st:{run:0,best:0,nitro:0,xpb:0},oa:{},sylx:{},ic:{},examCommand:{}});
let S;
try{S=JSON.parse(localStorage.getItem("jmr")||"null")||DEF}catch(e){S=DEF}
S={...DEF,...S,set:{...DEF.set,...S.set}};
S.uq=Array.isArray(S.uq)?S.uq:[];
let Q=[...BASE,...S.uq];
const $=s=>document.querySelector(s),day=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),DAY=864e5;
let V="home",A=null,flt=null;
let RP=null,DD=day(),AT="ses",AS="Physics",AC=null,DM="s",rfS="",rfC="",bq="",bs="",CH=[],RQ=[],LK="";
const NEW2={dist:{Physics:34,Chemistry:33,Mathematics:33},prio:"balanced",sr:1,reqc:1,mix:{due:30,new:45,mis:25},orgPct:33,gapOk:2,gapBad:1,gapOrg:4,early:0,blind:"repeats",phase:1,iv:{bad:10,r1:1,r2:3,gf:1},hap:true,vonly:false,fxl:"auto"};
const DEFJ=JSON.stringify(DEF),D0=()=>({...JSON.parse(DEFJ),...EXTRA()});
let BN=50,bc="",bo=0,QM=new Map(),idb=null,uqDirty=false,svT=null,STORE_ERR=null,LASTSAVE=0;
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
const addD=d=>day(new Date(Date.now()+d*DAY));
const isOrg=q=>!!q.org||(q.s=="Chemistry"&&q.cat=="reagent");
const THEMES_OK=["aether","nexus","neural","pink","sketch","racer"];
/* ---------- IndexedDB ---------- */
function idbOpen(){return new Promise(r=>{try{const q=indexedDB.open("jmr",2);q.onupgradeneeded=()=>{const d=q.result;for(const n of["kv","img"])if(!d.objectStoreNames.contains(n))d.createObjectStore(n)};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null);q.onblocked=()=>r(null)}catch(e){r(null)}})}
function idbGet(k,st="kv"){return new Promise(r=>{if(!idb)return r(null);try{const g=idb.transaction(st).objectStore(st).get(k);g.onsuccess=()=>r(g.result==null?null:g.result);g.onerror=()=>r(null)}catch(e){r(null)}})}
function idbSet(k,v,st="kv"){return new Promise(r=>{if(!idb)return r(false);try{const t=idb.transaction(st,"readwrite");t.objectStore(st).put(v,k);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>{STORE_ERR="Storage write failed ("+(t.error&&t.error.name||"error")+"). Export a backup now.";r(false)}}catch(e){STORE_ERR="Storage write failed. Export a backup now.";r(false)}})}
function idbDel(k,st="kv"){return new Promise(r=>{if(!idb)return r(false);try{const t=idb.transaction(st,"readwrite");t.objectStore(st).delete(k);t.oncomplete=()=>r(true);t.onerror=()=>r(false)}catch(e){r(false)}})}
function idbKeys(st="img"){return new Promise(r=>{if(!idb)return r([]);try{const g=idb.transaction(st).objectStore(st).getAllKeys();g.onsuccess=()=>r(g.result||[]);g.onerror=()=>r([])}catch(e){r([])}})}
async function flush(){if(!idb)return;const{uq,...rest}=S;const ok=await idbSet("st",rest);if(uqDirty){const o2=await idbSet("uq",S.uq);if(o2)uqDirty=false}if(ok)LASTSAVE=Date.now();autoSnap()}
function save(){if(!idb){try{localStorage.setItem("jmr",JSON.stringify(S));LASTSAVE=Date.now()}catch(e){STORE_ERR="Storage is full or blocked. Export a backup now."}return}clearTimeout(svT);svT=setTimeout(flush,500)}
if(typeof addEventListener=="function"){addEventListener("pagehide",flush);document.addEventListener("visibilitychange",()=>{if(document.hidden)flush()})}
/* rolling daily safety snapshot (protects against bugs, NOT against uninstall) */
async function autoSnap(){if(!idb)return;const k="auto-"+(new Date().getDay()),m=await idbGet("autoMeta")||{};if(m[k]==day())return;m[k]=day();await idbSet(k,S);await idbSet("autoMeta",m)}
function rq(){Q=[...BASE,...S.uq];QM=new Map(Q.map(q=>[q.id,q]));uqDirty=true}
/* ---------- images (attachments live in their own store, referenced by id) ---------- */
const IMGC=new Map();
async function imgPut(id,dataUrl){IMGC.set(id,dataUrl);if(idb)return idbSet(id,dataUrl,"img");try{localStorage.setItem("jmrimg_"+id,dataUrl);return true}catch(e){return false}}
async function imgGet(id){if(IMGC.has(id))return IMGC.get(id);let v=idb?await idbGet(id,"img"):localStorage.getItem("jmrimg_"+id);if(v)IMGC.set(id,v);return v}
async function imgDel(id){IMGC.delete(id);if(idb)return idbDel(id,"img");localStorage.removeItem("jmrimg_"+id)}
function shrinkImage(file,max=900,q=.84){return new Promise((res,rej)=>{const fr=new FileReader();fr.onerror=()=>rej("read");fr.onload=()=>{const im=new Image();im.onerror=()=>rej("decode");im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",q))};im.src=fr.result};fr.readAsDataURL(file)})}
/* hydrate <img data-img="id"> lazily after each render */
function imgHydrate(root=document){root.querySelectorAll("img[data-img]").forEach(async el=>{const id=el.dataset.img;el.removeAttribute("data-img");const u=await imgGet(id);if(u){el.decoding="async";el.src=u}else el.alt="(image missing)"})}
/* ---------- migration ---------- */
function migrate(o){
 o=o||{};const E=EXTRA();for(const k in E)if(o[k]==null||typeof o[k]!=typeof E[k]||Array.isArray(o[k])!=Array.isArray(E[k]))o[k]=E[k];else if(!Array.isArray(E[k])&&typeof E[k]=="object")o[k]={...E[k],...o[k]};
 o.set={...NEW2,...o.set};o.set.dist={...NEW2.dist,...o.set.dist};o.set.mix={...NEW2.mix,...o.set.mix};o.set.iv={...NEW2.iv,...o.set.iv};
 o.rc=o.rc||[];o.rf=o.rf||[];o.cur=o.cur||null;if(!Array.isArray(o.uq))o.uq=[];if(!Array.isArray(o.att))o.att=[];if(!Array.isArray(o.ses))o.ses=[];if(!o.mem||typeof o.mem!="object")o.mem={};
 const t=o.set.theme;o.set.theme=t=="cyan"?"neural":THEMES_OK.includes(t)?t:"neural";
 if((o.v||1)<2){ /* v1 -> v2: seed mistake vault from stored mistakes without touching progress */
  const f={};o.att.forEach(a=>{if(!a.ok&&!f[a.id])f[a.id]={cat:"",note:"",hist:[],fails:0,ts:a.ts,d:a.d};if(f[a.id]){f[a.id].hist.push({d:a.d,ok:a.ok?1:0});if(!a.ok)f[a.id].fails++;else if(f[a.id].hist.length>1){}}});
  for(const id in f)if(!o.mv[id])o.mv[id]=f[id];
  Object.values(o.mem).forEach(m=>{if(m&&m.int>=21)m.wm=1});
  o.v=2}
 o.v=SCHEMA;return o}
let FIXED=null;function fix(){if(FIXED===S&&THEMES_OK.includes(S.set&&S.set.theme))return;S=migrate(S);FIXED=S}
/* ---------- snapshot / undo ---------- */
function snap(){if(idb)idbSet("prev",S);else try{localStorage.setItem("jmr_prev",JSON.stringify(S))}catch(e){}}
async function un(){let p=null;try{p=idb?await idbGet("prev"):JSON.parse(localStorage.getItem("jmr_prev"))}catch(e){}if(!p||!p.set)return alert("No snapshot available.");if(!confirm("Restore the snapshot taken before your last restore/erase?"))return;S=migrate(p);rq();save();R()}
function er(){if(!confirm("Erase ALL progress and imported questions? A snapshot is kept for undo."))return;snap();S=D0();rq();save();ap();R()}
/* ---------- boot loader (used by app.js) ---------- */
async function loadStore(){
 idb=await Promise.race([idbOpen(),new Promise(r=>setTimeout(()=>r(null),2500))]);
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
 let mig=true;
 if(idb){const st=await idbGet("st");if(st&&st.set){if((st.v||1)<SCHEMA){const pk="premig-v"+(st.v||1);if(!(await idbGet(pk)))await idbSet(pk,st)}S={...D0(),...st};mig=false}const u=await idbGet("uq");if(Array.isArray(u)&&u.length){S.uq=u;mig=false}}
 S.uq=Array.isArray(S.uq)?[...S.uq]:[];const rawS=JSON.stringify(S);try{S=migrate(S)}catch(e){STORE_ERR="Data upgrade failed ("+(e&&e.message||e)+"). Your original data was kept untouched; export a backup and report this.";S={...D0(),...JSON.parse(rawS)};try{S.set={...NEW2,...S.set}}catch(x){}}rq();uqDirty=mig&&S.uq.length>0;
 if(idb&&mig){try{const ls=JSON.parse(localStorage.getItem("jmr")||"null");if(ls&&ls.set&&!S.att.length){S=migrate({...D0(),...ls});rq();uqDirty=true}}catch(e){}}
 save();if(idb)flush()}
