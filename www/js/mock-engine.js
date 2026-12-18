/* js/mock-engine.js — mock-test packages (.jeemock.json), registry, scoring, retests, test centre */
const MT_SUBJ=["Physics","Chemistry","Mathematics"];
let MTC={},X=null,MTV={imp:"",res:null,msg:"",hist:0};
const mtSlug=s=>String(s||"t").toLowerCase().replace(/[^a-z0-9]+/g,"").slice(0,20)||"t";
const isNum=q=>q.ty=="num";
function mtNorm(d){d={...d};d.id=d.id||mtSlug(d.name);d.root=d.root||d.id;d.duration=+d.duration||180;d.marks={mcq:[4,-1],num:[4,-1],...(d.marks||{})};
 d.questions=(d.questions||[]).map((q,i)=>({...q,n:q.n||i+1,on:q.on||q.n||i+1,root:q.root||d.root,ty:q.ty||"mcq"}));
 d.subjects=MT_SUBJ.filter(s=>d.questions.some(q=>q.s==s));d.questions.forEach(q=>{q.sec=q.ty=="num"?"B":"A"});return d}
async function mtLoad(){MTC={};BUILTIN_MOCKS.forEach(p=>{MTC[p.id]=mtNorm(p)});for(const e of S.mtl){if(e.parent)continue;try{const d=await idbGet("mock:"+e.id);if(d){d.testType=d.testType||e.testType||"unclassified";MTC[e.id]=mtNorm(d)}}catch(x){}}}
function mtGet(id){if(MTC[id])return MTC[id];const e=S.mtl.find(x=>x.id==id);if(e&&e.parent){const p=mtGet(e.parent);if(!p)return null;let qs;
 if(e.refs)qs=e.refs.map(([t,n],i)=>{const sd=mtGet(t),o=sd&&sd.questions.find(q=>q.n==n);return o&&{...o,n:i+1,on:o.on,root:o.root}}).filter(Boolean);
 else qs=e.qn.map((n,i)=>{const o=p.questions.find(q=>q.n==n);return o&&{...o,n:i+1,on:o.on,root:o.root}}).filter(Boolean);
 return MTC[id]=mtNorm({...p,id,name:e.name,duration:e.dur,questions:qs,parent:e.parent,derived:1,root:p.root,fp:undefined,pdf:undefined,audit:undefined})}return null}
function mtAll(){const l=BUILTIN_MOCKS.map(p=>p.id);S.mtl.forEach(e=>l.push(e.id));return l.map(mtGet).filter(Boolean)}
/* ---- package validation & import ---- */
function mtValidate(p){const err=[],warn=[];if(!p||typeof p!="object")return{err:["Not a JSON object"]};if(p.format&&p.format!="jeemock")err.push("format must be “jeemock”");if(!p.name)err.push("missing name");if(!Array.isArray(p.questions)||!p.questions.length)return{err:[...err,"questions[] is empty"]};
 const seen=new Set();let imgs=0;p.questions.forEach((q,i)=>{const w="Q"+(q.n||i+1)+": ";if(seen.has(q.n||i+1))err.push(w+"duplicate number");seen.add(q.n||i+1);if(!MT_SUBJ.includes(q.s))err.push(w+"subject must be Physics, Chemistry or Mathematics");const ty=q.ty||"mcq";if(!["mcq","multi","num"].includes(ty))err.push(w+"ty must be mcq, multi or num");
  if(!q.qi&&!q.q)err.push(w+"needs qi (question image) or q (text)");if(q.qi)imgs++;
  if(q.noans){}else if(ty=="mcq"){const n=q.o?q.o.length:4;if(!(Number.isInteger(+q.a)&&+q.a>=1&&+q.a<=n))err.push(w+"answer a must be an option number 1–"+n)}
  else if(ty=="multi"){if(!Array.isArray(q.a)||!q.a.length)err.push(w+"a must be a list of option numbers")}else if(isNaN(parseFloat(q.a)))err.push(w+"numeric answer missing");
  if(!q.ch)warn.push(w+"no chapter");if(!q.tp)warn.push(w+"no topic")});
 return{err,warn,imgs}}
async function mtImport(p){const v=mtValidate(p);if(v.err.length)return{err:v.err};
 let id=p.id||mtSlug(p.name+(p.date||""));while(MTC[id]||S.mtl.some(x=>x.id==id))id+="x";
 const d={...p,id,builtin:false,testType:p.testType==="real_pyq"?"real_pyq":"custom"};delete d.format;let k=0;
 for(const q of d.questions){const n=q.n||(++k);if(q.qi&&String(q.qi).startsWith("data:")){const iid="mq_"+id+"_"+n;await imgPut(iid,q.qi);q.qi="idb:"+iid}
  if(Array.isArray(q.fig))q.fig=await Promise.all(q.fig.map(async(f,j)=>{if(String(f).startsWith("data:")){const iid="mf_"+id+"_"+n+"_"+j;await imgPut(iid,f);return"idb:"+iid}return f}));
  if(Array.isArray(q.sfig))q.sfig=await Promise.all(q.sfig.map(async(f,j)=>{if(String(f).startsWith("data:")){const iid="ms_"+id+"_"+n+"_"+j;await imgPut(iid,f);return"idb:"+iid}return f}))}
 await idbSet("mock:"+id,d);S.mtl.push({id,name:d.name,date:d.date||"",ts:Date.now(),testType:d.testType});save();MTC[id]=mtNorm(d);return{id,warn:v.warn}}
async function mtDelete(id){const d=MTC[id];if(!d||d.builtin)return;if(!confirm("Delete “"+d.name+"” and its retests? Your past attempts stay in the history."))return;const drop=S.mtl.filter(x=>x.id==id||x.parent==id).map(x=>x.id);S.mtl=S.mtl.filter(x=>!drop.includes(x.id));for(const i of drop){delete MTC[i];await idbDel("mock:"+i)}for(const q of d.questions){for(const k of["qi"].concat(q.fig||[],q.sfig||[])){if(k&&String(k).startsWith("idb:"))await imgDel(String(k).slice(4))}}save();R()}
/* image helpers: built-in paths are normal URLs, imported ones live in IndexedDB */
function mtImg(src,cls){if(!src)return"";return String(src).startsWith("idb:")?`<img class="${cls||"mqi"}" data-img="${esc(String(src).slice(4))}" alt="question">`:`<img class="${cls||"mqi"}" src="${esc(src)}" alt="question" decoding="async">`}
/* ---- answers & scoring ---- */
function mtCorrect(q,a){if(q.noans||a==null||a==="")return null;if(q.ty=="num"){const x=parseFloat(a),y=parseFloat(q.a);if(isNaN(x))return false;return Math.abs(x-y)<=(q.tol!=null?+q.tol:Number.isInteger(y)?1e-6:.0051)}
 if(q.ty=="multi"){const A=[].concat(a).map(Number).sort().join(),B=[].concat(q.a).map(Number).sort().join();return A===B}return +a===+q.a}
function mtMarks(d,q,c){if(q.noans)return 0;const mk=d.marks[q.ty=="num"?"num":"mcq"];if(q.bonus)return mk[0];return c==null?0:c?mk[0]:mk[1]}
function mtMax(d){return d.questions.reduce((s,q)=>s+(q.noans?0:d.marks[q.ty=="num"?"num":"mcq"][0]),0)}
function mtAnsText(q,a){if(a==null||a==="")return"—";if(q.ty=="num")return String(a);if(q.ty=="multi")return[].concat(a).join(",");return"("+a+")"}
/* pseudo-question so the Mistake Vault / spaced repetition can handle paper questions */
function mtPseudo(root,on){const d=mtGet(root);if(!d)return null;const q=d.questions.find(x=>x.on==on);if(!q)return null;const body=q.qi?mtImg(q.qi,"qimg"):q.q;
 return{id:"MT:"+d.root+":"+on,s:q.s,ch:q.ch||"—",tp:q.tp||"—",cat:"concept",ty:q.ty=="num"?"num":"mcq",fmt:"Paper question",q:body+(q.fig||[]).map(f=>mtImg(f,"qimg")).join(""),o:q.ty=="num"?undefined:(q.o||["1","2","3","4"]),a:q.ty=="num"?parseFloat(q.a):(+q.a-1),tol:q.tol,sum:"Answer: "+mtAnsText(q,q.a),why:q.sol||"",der:"",hook:"",rel:"",exc:"",trap:"",gen:1,src:d.name}}
/* ---- retests ---- */
function mtMkRetest(name,refs,opts){opts=opts||{};if(!refs.length)return alert("Nothing to retest here.");if(opts.shuf)refs=shuf(refs);const first=refs[0][0],d0=mtGet(first),tot=refs.length;const id="R"+Date.now().toString(36)+Math.floor(Math.random()*99);
 S.mtl.push({id,name,parent:first,refs,dur:Math.max(10,Math.round((d0?d0.duration:180)*tot/Math.max(1,d0?d0.questions.length:75))),ts:Date.now(),shuf:!!opts.shuf});save();MTV.msg=`Created “${name}” with ${tot} questions. Original attempts are never modified.`;EAT="retest";go("mt")}
function mtRetest(aid,kind,shuf_){const a=S.mt.find(x=>x.id==aid);if(!a)return;const d=mtGet(a.tid);if(!d)return alert("The original test is no longer available.");const A=mtAnalyze(a);
 const pick=A.Q.filter(x=>kind=="wrong"?x.status=="wrong":kind=="un"?x.status=="unattempted":kind=="slow"?(x.status=="correct"&&x.slow):kind=="marked"?x.marked:kind=="hard"?(x.status=="wrong"||x.slow||qdf(x.q)=="h"):kind=="full"?true:(x.status!="correct"));
 if(!pick.length)return alert("Nothing to retest — nice!");const k=S.mtl.filter(x=>x.parent==a.tid).length+1,L={wrong:"incorrect only",un:"unattempted only",slow:"slow but correct",marked:"marked for review",hard:"difficult questions",full:"complete paper",all:"wrong + unattempted"}[kind];
 mtMkRetest((MTC[d.root]?MTC[d.root].name:d.name)+" — Retest "+k+" ("+L+")",pick.map(x=>[a.tid,x.q.n]),{shuf:shuf_})}
/* ---- test centre ---- */
function mtResume(){return S.mtx&&S.mtx.tid}
function mtStats(tid){const at=S.mt.filter(x=>x.tid==tid);return{n:at.length,best:at.length?Math.max(...at.map(x=>x.score)):null,last:at[at.length-1]}}
function mtDelRetest(id){if(!confirm("Delete this retest?"))return;S.mtl=S.mtl.filter(x=>x.id!=id);delete MTC[id];save();R()}

const MT_PROMPT=`Convert the attached JEE paper (PDF + answer key) into a JEE Memory Recall package. Follow PACKAGE_SCHEMA exactly and NEVER invent questions, options, diagrams, answers or explanations.
Files (zip them): manifest.json, questions.json, answer_key.json, assets/ (one PNG/WEBP per question, plus separate figure files if useful), optionally the original PDF.
manifest.json: {"schema":"jeemock-package/1","name":"JEE Main 2025 – 22 Jan Shift 1","exam":"JEE Main","year":2025,"date":"2025-01-22","shift":"Shift 1","duration":180,"total_questions":75,"subjects":{"Physics":25,"Chemistry":25,"Mathematics":25},"marks":{"mcq":[4,-1],"num":[4,-1]}}
questions.json: [{"n":1,"s":"Mathematics","ch":"<official chapter>","tp":"<precise topic>","ty":"mcq|num|multi","qi":"assets/q01.webp","fig":[],"pg":1,"conf":0.97,"diff":"e|m|h (only if you can justify it, else omit)","sol":"explanation only if the source has one"}, …]
answer_key.json: {"1":{"a":4,"verified":true,"source":"official NTA key"}, "21":{"a":34,"verified":true}, …}  (mcq: option number 1-4; num: the number; multi: [1,3]). If the key does not give an answer, OMIT it (do not guess).
BEST: if you can run code, use tools/make_mock_package.py from my project: it crops each question from the PDF as an image (equations, figures, graphs, circuits, structures stay exact), records the PDF page and a confidence score, checks the question count, and writes the ZIP.
If you cannot run code, give text questions ("q" with Unicode maths, "o" options) and embed figures as files in assets/.`;
