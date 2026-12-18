/* js/p6b-engines.js — Part 5 (shift profile, prompt, marks-to-percentile) + remaining Part 6 modules
   (detectors, study allocator, session tracker + ROI, Question DNA, notes, milestones, pre-submission checklist).
   Local, deterministic, offline. Stores only inside IC.store() (shift, dna, notes, sess, ms); never edits attempts, papers or recall history. */
Object.assign(P6,{
 /* ================= PART 5: shift profile + percentile estimator ================= */
 SRC:{official:{l:"Official data",w:4,u:.5,q:"high"},published:{l:"Published data",w:3,u:1,q:"moderate"},user:{l:"Your verified figures",w:2,u:1.5,q:"moderate"},coaching:{l:"Coaching-site estimate (unofficial)",w:1,u:3,q:"low"},ai:{l:"AI-generated estimate (unofficial)",w:.5,u:5,q:"low"}},
 papers(){return mtAll().filter(d=>!d.derived)},
 schemeTxt(d){const m=d.marks||{};return"MCQ +"+m.mcq[0]+"/"+m.mcq[1]+"; numerical +"+m.num[0]+"/"+m.num[1]},
 subjTxt(d){return d.subjects.map(s=>s+" "+d.questions.filter(q=>q.s==s).length).join(", ")},
 /* local shift profile, one per exact paper (never shared between shifts) */
 sh(root,create){const d=mtGet(root);if(!d)return null;const st=IC.store().shift;let o=st[root];
  if(!o){if(!create)return null;const nm=d.name||"",y=(nm.match(/20\d\d/)||[""])[0],mo=(nm+" "+(d.date||"")).match(/jan|apr/i),dt=d.date||((nm.match(/\d{1,2}\s+[A-Za-z]{3,9}/)||[""])[0]),shf=d.shift||((nm.match(/shift\s*\d+/i)||[""])[0]);
   o=st[root]={year:y,session:mo?(/jan/i.test(mo[0])?"Session 1 (January)":"Session 2 (April)"):"",date:dt,shift:shf,paper:nm,max:mtMax(d),scheme:P6.schemeTxt(d),subjects:P6.subjTxt(d),confirmed:false,diff:{overall:"",Physics:"",Chemistry:"",Mathematics:"",note:"",src:"user"},sources:[],pts:[],verified:null,created:Date.now(),prefilled:true};save()}
  return o},
 shSet(root,k,v){const o=P6.sh(root,true);if(!o)return;if(k=="max"){v=parseFloat(v);if(!(v>0))return alert("Maximum marks must be a positive number.")}
  if(k.indexOf("diff.")==0)o.diff[k.slice(5)]=v;else o[k]=v;if(k!="confirmed")o.confirmed=false;if(k=="confirmed"){o.confirmed=!!v;o.prefilled=false}save()},
 promptFor(sh){let t=P6_PROMPT;if(!sh)return t;const rep=(k,v)=>{if(v!=null&&String(v).trim()!=="")t=t.split(k).join(String(v))};
  rep("[YEAR]",sh.year);rep("[SESSION]",sh.session);rep("[DATE]",sh.date);rep("[SHIFT]",sh.shift);rep("[Paper/session details]",(sh.paper||"")+(sh.subjects?" — "+sh.subjects:""));rep("[MAXIMUM MARKS]",sh.max);rep("[MARKING SCHEME]",sh.scheme);return t},
 copyPrompt(root,mid){const sh=root?P6.sh(root,true):null,txt=P6.promptFor(sh),el=document.getElementById(mid),say=m=>{if(el)el.textContent=m};
  const fb=()=>{try{const t=document.createElement("textarea");t.value=txt;t.setAttribute("readonly","");t.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(t);t.select();const r=document.execCommand("copy");t.remove();say(r?"✔ Prompt copied. Paste it into your AI assistant with the paper.":"✖ Copy failed. Open “Show the prompt” below, select it and copy manually.")}catch(e){say("✖ Copy failed. Open “Show the prompt” below, select it and copy manually.")}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>say("✔ Prompt copied. Paste it into your AI assistant with the paper."),fb);else fb()}catch(e){fb()}},
 /* parse "marks, percentile[, low, high]" lines or a pasted markdown/plain table; nothing is trusted until reviewed */
 parseRows(text,max){const rows=[],skip=[];String(text||"").split(/\n/).forEach(raw=>{const l=raw.replace(/[~≈≥≤]/g,"").replace(/%/g,"").replace(/,(?=\d{3}\b)/g,"");if(!/\d/.test(l))return;
   const tk=l.match(/\d+(?:\.\d+)?(?:\s*(?:[–—]|-|to)\s*\d+(?:\.\d+)?)?/g);if(!tk||tk.length<2){skip.push(raw.trim());return}
   const isR=t=>/[–—]|-|to/.test(t),num=t=>parseFloat(t);if(isR(tk[0])){skip.push(raw.trim());return}const m=num(tk[0]);if(!(m>=0&&m<=max)){skip.push(raw.trim());return}
   const rest=tk.slice(1),sing=rest.filter(t=>!isR(t)).map(num);let pct=null,lo=null,hi=null,pi=-1;
   if(sing.length>1&&Math.abs(sing[0]-m/max*100)<.6)pi=1;else if(sing.length&&Math.abs(sing[0]-m/max*100)>=.6)pi=0;
   if(pi>=0)pct=sing[pi];if(pct==null||!(pct>=0&&pct<=100)){skip.push(raw.trim());return}
   rest.filter(isR).forEach(t=>{const [a,b]=t.split(/[–—]|-|to/).map(x=>parseFloat(x));if(lo==null&&a<=b&&pct>=a-.5&&pct<=b+.5){lo=a;hi=b}});
   const ex=sing.slice(pi+1);if(lo==null&&ex.length>=2&&ex[0]<=ex[1]&&pct>=ex[0]-.5&&pct<=ex[1]+.5){lo=ex[0];hi=ex[1]}
   rows.push({marks:m,pct,lo,hi})});return{rows,skip}},
 /* store a reviewed set of points as a new source of the stated type; rejects impossible rows */
 shAddPoints(root,rows,meta){const sh=P6.sh(root,true);if(!sh)return{err:"Paper not found."};const warns=[];
  if(!rows.length)return{err:"No usable rows were found."};if(!P6.SRC[meta.type])return{err:"Choose a source type."};
  const s=rows.slice().sort((a,b)=>a.marks-b.marks),keep=[];let prev=-1;
  s.forEach(r=>{if(r.pct<prev-.05){warns.push("Skipped "+r.marks+" marks: percentile "+r.pct+" is lower than at fewer marks (curve must not fall).");return}prev=Math.max(prev,r.pct);if(r.lo!=null&&r.hi!=null&&(r.pct<r.lo||r.pct>r.hi)){warns.push("Range ignored for "+r.marks+" marks (percentile outside its own range).");r={...r,lo:null,hi:null}}keep.push(r)});
  if(!keep.length)return{err:"No consistent rows."};
  const id="SRC"+Date.now().toString(36)+Math.floor(Math.random()*99);
  sh.sources.push({id,type:meta.type,note:String(meta.note||"").slice(0,300),url:String(meta.url||"").slice(0,300),date:meta.date||"",conf:meta.conf||"low",added:Date.now(),reviewed:meta.type=="ai"?true:undefined});
  keep.forEach(r=>sh.pts.push({src:id,marks:r.marks,pct:r.pct,lo:r.lo,hi:r.hi}));save();return{ok:true,n:keep.length,warns,id}},
 shDelSource(root,id){const sh=P6.sh(root);if(!sh)return;if(!confirm("Remove this source and its data points?"))return;sh.sources=sh.sources.filter(s=>s.id!=id);sh.pts=sh.pts.filter(p=>p.src!=id);save()},
 /* interpolate one source's curve; holds the end value for a small overshoot (<=5% of max) with a warning; otherwise unavailable */
 interp(pts,marks,max,u){const p=pts.slice().sort((a,b)=>a.marks-b.marks),lh=q=>({v:q.pct,lo:q.lo!=null?q.lo:q.pct-u,hi:q.hi!=null?q.hi:q.pct+u});
  const ex=p.find(q=>q.marks==marks);if(ex)return{...lh(ex),mode:"exact"};if(p.length<2)return null;const first=p[0],last=p[p.length-1],tol=.05*max;
  if(marks<first.marks||marks>last.marks){const e=marks<first.marks?first:last,d=Math.abs(marks-e.marks);if(d>tol)return null;return{...lh(e),mode:"held",d}}
  for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];if(marks>a.marks&&marks<b.marks){const f=(marks-a.marks)/(b.marks-a.marks),A=lh(a),B=lh(b);return{v:A.v+(B.v-A.v)*f,lo:A.lo+(B.lo-A.lo)*f,hi:A.hi+(B.hi-A.hi)*f,mode:"interp"}}}return null},
 estShift(root,marks){const sh=P6.sh(root);if(!sh)return{ok:false,why:"No shift profile for this paper yet."};const max=+sh.max;
  const pctM=max>0?marks/max*100:null,base={marks,max,pctM};if(!(marks>=0&&marks<=max))return{...base,ok:false,why:"Raw marks must be between 0 and the maximum ("+max+")."};
  const per=[],warns=[];sh.sources.forEach(sr=>{const pts=sh.pts.filter(p=>p.src==sr.id);const T=P6.SRC[sr.type]||P6.SRC.ai;const r=P6.interp(pts,marks,max,T.u);if(!r){warns.push((T.l)+(sr.note?" ("+sr.note+")":"")+": "+(pts.length<2?"fewer than 2 points, no exact match":"score is outside its supported range")+" — not used.");return}
   if(r.mode=="held")warns.push(T.l+": score is "+P6.f1(r.d)+" marks outside the supplied range; the end value is held and may understate the real change.");
   per.push({sr,T,v:P6.clamp(r.v,0,100),lo:P6.clamp(r.lo,0,100),hi:P6.clamp(r.hi,0,100),mode:r.mode,def:sr.type&&!pts.some(p=>p.lo!=null)})});
  if(!per.length)return{...base,ok:false,why:"Percentile estimate unavailable / insufficient data"+(sh.pts.length?" for this score (no stored curve covers it)":" — no marks-to-percentile data has been added for this exact shift")+". Marks percentage is "+P6.f1(pctM)+"%, which is not a percentile.",warns};
  const W=IC.sum(per.map(x=>x.T.w)),central=IC.sum(per.map(x=>x.v*x.T.w))/W,vs=per.map(x=>x.v),dis=Math.max(...vs)-Math.min(...vs);
  let lo=Math.min(...per.map(x=>x.lo)),hi=Math.max(...per.map(x=>x.hi));if(dis>2){lo=Math.min(lo,central-dis/2);hi=Math.max(hi,central+dis/2)}
  lo=P6.clamp(lo,0,100);hi=P6.clamp(hi,0,100);const allOff=per.every(x=>x.sr.type=="official"),best=per.slice().sort((a,b)=>b.T.w-a.T.w)[0],qs=["low","moderate","high"];let qi=qs.indexOf(best.T.q);if(dis>5)qi=Math.max(0,qi-1);if(per.length==1&&best.sr.type!="official")qi=Math.min(qi,1);
  return{...base,ok:true,central,lo,hi,per,dis,official:allOff,quality:qs[qi],warns}},
 /* ================= PART 6 extras ================= */
 /* ---- detectors ---- */
 hidden(){const L=P6.atts(),by={};L.forEach(N=>N.Q.forEach(x=>{if(x.q.noans||!x.has)return;const c=P6.canon(x.s,x.q.ch,x.q.tp);if(!c)return;const b=by[c]=by[c]||{n:0,cor:0,tp:{},ty:{}},k=x.status=="correct"?1:0;b.n++;b.cor+=k;
   const t=x.q.tp&&x.q.tp!="—"?x.q.tp:null;if(t){(b.tp[t]=b.tp[t]||{n:0,cor:0}).n++;b.tp[t].cor+=k}const y=x.ty=="num"?"numerical":"multiple-choice";(b.ty[y]=b.ty[y]||{n:0,cor:0}).n++;b.ty[y].cor+=k}));
  const out=[];Object.entries(by).forEach(([c,b])=>{if(b.n<8)return;const ca=b.cor/b.n*100;if(ca<70)return;[["topic",b.tp],["question format",b.ty]].forEach(([kind,m])=>Object.entries(m).forEach(([k,v])=>{if(v.n<3)return;const a=v.cor/v.n*100;if(a<=50&&ca-a>=20)out.push({ch:c,kind,name:k,acc:a,n:v.n,chAcc:ca,chN:b.n,src:"mock"})}))});
  const rb={};Q.forEach(q=>{if(q.gen)return;const m=mem(q.id);if(!m.att)return;let c=P6.canon(q.s,q.ch,q.tp);if(!c){try{const sm=sylMatch(q);c=sm&&sm.ch}catch(e){}}if(!c)return;const b=rb[c]=rb[c]||{n:0,ok:0,tp:{}},k=m.cor/m.att>=.5?1:0;b.n++;b.ok+=k;if(q.tp){(b.tp[q.tp]=b.tp[q.tp]||{n:0,ok:0}).n++;b.tp[q.tp].ok+=k}});
  Object.entries(rb).forEach(([c,b])=>{if(b.n<8)return;const ca=b.ok/b.n*100;if(ca<70)return;Object.entries(b.tp).forEach(([k,v])=>{if(v.n<3)return;const a=v.ok/v.n*100;if(a<=50&&ca-a>=20)out.push({ch:c,kind:"topic",name:k,acc:a,n:v.n,chAcc:ca,chN:b.n,src:"recall"})})});
  return out.sort((a,b)=>(b.chAcc-b.acc)-(a.chAcc-a.acc))},
 familiarity(){const D=P6.data();let fa=0,fc=0,na=0,nc=0;const rows=[],tr=[];D.C.forEach(r=>{const m=r.mock;fa+=m.famA;fc+=m.famC;na+=m.newA;nc+=m.newC;
   if(m.famA>=5&&m.newA>=5){const f=m.famC/m.famA*100,n=m.newC/m.newA*100;if(f-n>=15)rows.push({ch:r.ch,f,n,fn:m.famA,nn:m.newA})}
   const ra=r.rec.seen>=5?r.rec.ok/r.rec.seen*100:null,ua=m.newA>=5?m.newC/m.newA*100:null;if(ra!=null&&ua!=null)tr.push({ch:r.ch,ra,ua,gap:ra-ua,rn:r.rec.seen,un:m.newA})});
  return{fa,na,facc:fa>=10?fc/fa*100:null,nacc:na>=10?nc/na*100:null,rows:rows.sort((a,b)=>(b.f-b.n)-(a.f-a.n)),tr:tr.sort((a,b)=>b.gap-a.gap)}},
 fatigue(){const T=P6.timed(P6.atts()),b=[0,1,2].map(i=>{const z=T.flatMap(N=>N.Q.filter(x=>x.has&&x.band==i));return{n:z.length,acc:z.length?z.filter(x=>x.status=="correct").length/z.length*100:null}});
  const ok=T.length>=3&&b.every(x=>x.n>=15);return{ok,T:T.length,b,drop:ok?b[0].acc-b[2].acc:null}},
 anomalies(){const L=P6.atts(),out=[];L.forEach(N=>{(N.issues||[]).forEach(i=>out.push({sev:i.sev=="error"?"high":"low",kind:"data check",t:N.a.name+" ("+new Date(N.a.ts).toLocaleDateString()+"): "+i.msg,aid:N.id}));
   if(!N.a.auto&&N.a.used<.3*N.a.alloc&&N.cond.kind!="practice")out.push({sev:"low",kind:"short attempt",t:N.a.name+": used only "+Math.round(N.a.used/N.a.alloc*100)+"% of the allotted time — compare with care.",aid:N.id});
   const long=N.Q.filter(x=>x.t>.25*N.a.alloc);if(long.length)out.push({sev:"low",kind:"abnormal timing",t:N.a.name+": Q"+long.map(x=>x.n).join(", Q")+" took over 25% of the whole exam time — check it was not left open.",aid:N.id})});
  const T=P6.timed(L),pc=T.map(N=>N.a.max?N.a.score/N.a.max*100:0);
  if(T.length>=4){const m=IC.mean(pc),sd=IC.sd(pc);T.forEach((N,i)=>{if(sd>0&&Math.abs((pc[i]-m)/sd)>2)out.push({sev:"med",kind:"outlier score",t:N.a.name+": "+P6.f0(pc[i])+"% is more than 2 standard deviations from your timed-mock mean ("+P6.f0(m)+"%).",aid:N.id})})}
  for(let i=1;i<T.length;i++){if(T[i].a.max==T[i-1].a.max&&Math.abs(T[i].a.score-T[i-1].a.score)>=.35*T[i].a.max)out.push({sev:"med",kind:"sudden change",t:"Score moved from "+T[i-1].a.score+" to "+T[i].a.score+" between consecutive timed mocks ("+T[i].a.name+").",aid:T[i].id})}
  return out},
 /* ---- study allocator ---- */
 alloc(hours){const D=P6.data(),F=new Set(P6.foundations().map(f=>f.r.ch)),c=counts(),due=c.due+c.mis,rows=[];
  const rec=Math.min(hours*.25,Math.round(due*.5)/60),mockRev=P6.atts().length?hours*.1:0,rest=Math.max(0,hours-rec-mockRev);
  D.C.forEach(r=>{const w0=r.sc.v==null?.5:(100-r.sc.v)/100,w=Math.max(.05,w0)*(1+r.impact/10)*(F.has(r.ch)?1.2:1);rows.push({r,w,unmeasured:r.sc.v==null})});
  const tot=IC.sum(rows.map(x=>x.w));rows.forEach(x=>{x.h=rest*x.w/tot});rows.sort((a,b)=>b.h-a.h);
  const top=[];let acc=0;for(const x of rows){if(top.length>=10||acc>=.85*rest)break;top.push({...x,h:Math.max(.25,Math.round(x.h*4)/4)});acc+=x.h}
  return{hours,rec,mockRev,rest,top,due,restN:rows.length-top.length}},
 /* ---- sessions + ROI ---- */
 sessAdd(o){const st=IC.store(),min=Math.round(+o.min);if(!(min>0&&min<=900))return alert("Enter minutes between 1 and 900.");let before=null;
  if(o.ch){const r=P6.data().C.get(o.ch);if(r)before={v:r.sc.v,n:r.sc.n}}st.sess.push({id:"S"+Date.now().toString(36),ts:Date.now(),d:day(),kind:o.kind,ch:o.ch||"",min,note:String(o.note||"").slice(0,200),before});save()},
 sessDel(id){if(!confirm("Delete this session record?"))return;const st=IC.store();st.sess=st.sess.filter(s=>s.id!=id);save()},
 roi(){const by={};IC.store().sess.forEach(s=>{if(!s.ch)return;const b=by[s.ch]=by[s.ch]||{ch:s.ch,min:0,first:s,n:0};b.min+=s.min;b.n++});const D=P6.data();
  return Object.values(by).map(b=>{const r=D.C.get(b.ch),bf=b.first.before,nowV=r?r.sc.v:null,newN=r&&bf?r.sc.n-bf.n:0;const ready=bf&&bf.v!=null&&nowV!=null&&newN>=3;
   return{...b,hrs:b.min/60,before:bf,now:nowV,newN,ready,delta:ready?nowV-bf.v:null,perHr:ready&&b.min>0?(nowV-bf.v)/(b.min/60):null}}).sort((a,b)=>b.min-a.min)},
 /* ---- question DNA (user-confirmed tags only; auto fields are copied from paper metadata with provenance) ---- */
 dnaPool(){const out=[];Q.forEach(q=>{if(q.gen)return;out.push({id:q.id,s:q.s,ch:q.ch,tp:q.tp,ty:q.ty,txt:P6.strip(q.q),src:"Question bank",df:null})});
  P6.papers().forEach(d=>d.questions.forEach(q=>{out.push({id:"MT:"+d.root+":"+q.on,s:q.s,ch:q.ch||"—",tp:q.tp||"—",ty:q.ty,txt:q.q?P6.strip(q.q):"(image question)",src:d.name,df:(()=>{try{return qdf(q)}catch(e){return null}})()})}));return out},
 dnaFind(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return[];const out=[];for(const x of P6.dnaPool()){const t=(x.id+" "+x.ch+" "+x.tp+" "+x.txt+" "+x.src).toLowerCase();if(w.every(k=>t.includes(k))){out.push(x);if(out.length>=12)break}}return out},
 DNAF:[["subtopic","Subtopic"],["concept","Concept"],["formula","Formula used"],["prereq","Prerequisite chapters (comma separated)"],["steps","Solution steps (number)"],["calc","Calculation intensity"],["conc","Conceptual intensity"],["time","Expected time (minutes)"],["traps","Common traps"],["similar","Similar question IDs (comma separated)"]],
 dnaGet(id){const d=IC.store().dna[id];return d&&d.f?d:{f:{},ts:null}},
 dnaSet(id,f,v){const st=IC.store().dna;v=String(v||"").trim().slice(0,400);const d=st[id]=st[id]||{f:{},ts:null};if(v)d.f[f]=v;else delete d.f[f];d.ts=Date.now();d.by="you";if(!Object.keys(d.f).length)delete st[id];save()},
 dnaEmp(id){let n=0,c=0,ts=[];if(id.indexOf("MT:")==0){const[,root,on]=id.split(":");IC.all().forEach(N=>N.Q.forEach(x=>{if(String(x.q.root)==root&&String(x.q.on)==on&&x.has){n++;if(x.status=="correct")c++;if(x.t>0)ts.push(x.t)}}))}return{n,acc:n?c/n*100:null,med:IC.median(ts)}},
 /* ---- notes ---- */
 noteSet(key,v){v=String(v||"").trim().slice(0,2000);const st=IC.store().notes;if(v)st[key]=v;else delete st[key];IC.bust();save()},
 noteLabel(k){if(k.indexOf("ch:")==0)return{ic:"▦",t:k.slice(3),s:"Chapter"};if(k.indexOf("card:")==0){let c=null;try{c=cardsAll().find(x=>x.id==k.slice(5))}catch(e){}return{ic:"🗂",t:c?P6.strip(c.q).slice(0,90):k.slice(5),s:"Formula / flashcard"}}
  const q=Q.find(x=>x.id==k);if(q)return{ic:"❓",t:P6.strip(q.q).slice(0,90)||k,s:"Question · "+q.ch};if(k.indexOf("MT:")==0){const[,root,on]=k.split(":");const p=P6.dnaPool().find(x=>x.id==k);return{ic:"📝",t:p?p.txt.slice(0,90):k,s:"Paper question"+(p?" · "+p.src:"")}}return{ic:"🔒",t:k,s:"Mistake / item"}},
 /* ---- milestones (computed from your data; unlocked dates persist) ---- */
 msDefs(){const L=P6.atts(),T=P6.timed(L),D=P6.data(),st=IC.store();let cor=0;try{cor=IC.err.records().filter(r=>r.status=="corrected"||r.status=="stable").length}catch(e){}
  const strong=[...D.C.values()].filter(r=>r.sc.st=="strong"&&r.sc.n>=6).length,hrs=IC.sum(st.sess.map(s=>s.min))/60,imp=T.length>=2?(T[T.length-1].a.score-T[0].a.score)/Math.max(1,T[0].a.max)*100:null;
  return[["m1","First mock completed",L.length>=1,L.length+"/1"],["m5","5 mocks completed",L.length>=5,L.length+"/5"],["r100","100 recall answers",S.att.length>=100,S.att.length+"/100"],["r1000","1,000 recall answers",S.att.length>=1000,S.att.length+"/1000"],
   ["fix1","First mistake corrected",cor>=1,cor+"/1"],["fix10","10 mistakes corrected",cor>=10,cor+"/10"],["str1","First chapter at strong level (≥75%, ≥6 answers)",strong>=1,strong+"/1"],["str10","10 strong chapters",strong>=10,strong+"/10"],
   ["imp","Timed-mock score up 10+ points of the maximum since your first",imp!=null&&imp>=10,imp==null?"needs 2 timed mocks":P6.f0(imp)+"/10"],["run10","Recall streak of 10 correct",(S.st.best||0)>=10,(S.st.best||0)+"/10"],
   ["note5","5 personal notes",Object.keys(st.notes).length>=5,Object.keys(st.notes).length+"/5"],["dna10","10 questions tagged in Question DNA",Object.keys(st.dna).length>=10,Object.keys(st.dna).length+"/10"],["hrs10","10 study hours logged",hrs>=10,P6.f1(hrs)+"/10"],["shift1","A shift curve added",Object.values(st.shift).some(s=>s.pts&&s.pts.length),"—"]]},
 msSync(){const st=IC.store(),defs=P6.msDefs();defs.forEach(([id,,ok])=>{if(ok&&!st.ms.some(m=>m.id==id))st.ms.push({id,ts:Date.now(),d:day()})});save();return defs.map(([id,t,ok,pr])=>({id,t,ok,pr,when:(st.ms.find(m=>m.id==id)||{}).d||null}))},
 /* ---- pre-submission checklist from your own recurring mistake categories ---- */
 CHK:[[/sign/i,"Re-check the sign of the final answer and every intermediate step."],[/unit|dimension/i,"Write units on each line; convert once at the start."],[/calculation|arithmetic/i,"Redo the last arithmetic step before you commit."],[/guess|reading|misread/i,"Re-read the full statement and all options before answering."],[/time/i,"After about 2 minutes without progress, mark it and move on."],[/option|change/i,"Change an answer only if you can name a concrete reason."],[/formula|equation/i,"Say the formula and its conditions aloud before substituting."],[/concept|knowledge/i,"If the concept is unclear, skip and return — do not guess blind."],[/unattempted|skipped|not reached/i,"Open every question once so easy marks are never missed."]],
 checklist(){let R=[];try{R=IC.err.records()}catch(e){}const cnt={};R.forEach(r=>{if(!r.cat6||!r.cat6.cat)return;const k=r.cat6.cat+(r.cat6.sub?" / "+r.cat6.sub:"");const o=cnt[k]=cnt[k]||{k,n:0,conf:0};o.n+=r.wrongN||1;if(r.confirmed)o.conf++});
  const top=Object.values(cnt).sort((a,b)=>b.n-a.n).slice(0,5);return{n:R.length,items:top.map(o=>{const m=P6.CHK.find(c=>c[0].test(o.k));return{cat:o.k,n:o.n,conf:o.conf,line:m?m[1]:"Before submitting, re-check answers in the “"+o.k+"” pattern."}})}}
});
