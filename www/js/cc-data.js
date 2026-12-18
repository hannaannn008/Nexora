/* js/cc-data.js - NEXORA COMMAND CENTRE data engine (D3). Pure calculation, no DOM. EVERY number comes from the app's own data
   (S.att recall answers, S.mem memory, S.mt mocks via IC, S.set.date, P6.readiness). Nothing is invented; small samples are marked.
   Labels: MEASURED = counted/recorded, CALCULATED = formula, INFERRED = rule. Read-only for all user data; the only thing stored is the
   mission edit choice (IC.store().cc) and the Home layout choice (S.set.hl). */
(function(){
const g=(f,d)=>{try{return f()}catch(e){return d}};
const D=864e5;
const CC=window.CC={VER:"1.0.0",
 SJ:{Physics:{g:"⚛",rgb:"25,230,255",ico:"Physics"},Chemistry:{g:"⬡",rgb:"167,139,250"},Mathematics:{g:"∑",rgb:"255,111,216"}},
 STATES:{mastered:{sym:"✔",name:"Mastered",rule:"at least 3 items seen and at least half of the seen items are Mastered (21-day interval)"},
  due:{sym:"◆",name:"Revision due",rule:"at least one item is due today"},
  weak:{sym:"✘",name:"Weak",rule:"3 or more answers and under 50% correct"},
  developing:{sym:"◐",name:"Developing",rule:"seen, but none of the other states applies"},
  new:{sym:"○",name:"New",rule:"no item of the chapter has been answered yet"}},
 PRIO:["weak","due","mastered","developing","new"],
 st(){const s=IC.store();s.cc=s.cc||{};s.cc.order=s.cc.order||[];s.cc.hidden=s.cc.hidden||[];return s.cc},
 layout(){return(S.set&&S.set.hl)||"cc"},
 setLayout(v){S.set.hl=v=="classic"?"classic":"cc";save();R()},
 /* ---------- countdown hero ---------- */
 since(){let m=null;const u=t=>{if(t&&isFinite(t)&&(m==null||t<m))m=t};(S.ses||[]).forEach(x=>u(Date.parse((x.d||"")+"T00:00:00")));(S.att||[]).forEach(x=>u(x.ts));(S.mt||[]).forEach(a=>u(a.ts));return m},
 hero(){const p=cdParts(),tgt=new Date(S.set.date+"T00:00:00").getTime(),s0=CC.since();let f=null;if(s0&&tgt>s0)f=Math.max(0,Math.min(1,(Date.now()-s0)/(tgt-s0)));return{...p,tgt,since:s0,frac:p.exp?1:f}},
 /* ---------- chapters (the Galaxy and the subject panels) ---------- */
 chapters(){const m={};Q.forEach(q=>{if(q.gen)return;const k=q.s+"|"+(q.ch||"—"),o=m[k]=m[k]||{k,s:q.s,ch:q.ch||"—",n:0,seen:0,mast:0,due:0,att:0,cor:0,rs:[],tps:{},ids:[]};
   const mm=mem(q.id),sv=stat(q.id);o.n++;o.ids.push(q.id);if(mm.att){o.seen++;o.att+=mm.att;o.cor+=mm.cor||0;o.rs.push(ret(q.id))}if(sv=="Mastered")o.mast++;if(sv=="Due")o.due++;
   const tp=q.tp||"—",T=o.tps[tp]=o.tps[tp]||{tp,n:0,att:0,cor:0,due:0};T.n++;T.att+=mm.att||0;T.cor+=mm.cor||0;if(sv=="Due")T.due++});
  return Object.values(m).map(o=>{o.acc=o.att?o.cor/o.att*100:null;o.ret=o.rs.length?o.rs.reduce((a,b)=>a+b,0)/o.rs.length*100:null;o.state=CC.state(o);o.topics=Object.values(o.tps).sort((a,b)=>(a.att?a.cor/a.att:2)-(b.att?b.cor/b.att:2)||b.n-a.n);return o})},
 state(o){if(!o.seen)return"new";if(o.att>=IC.MIN.chapter&&o.acc<50)return"weak";if(o.due>0)return"due";if(o.seen>=3&&o.mast/o.seen>=.5)return"mastered";return"developing"},
 /* ---------- preparation intelligence ---------- */
 intel(){const now=Date.now(),wk=(S.att||[]).filter(x=>x.ts>=now-7*D),acc7=wk.length?{n:wk.length,acc:wk.filter(x=>x.ok).length/wk.length*100}:null;
  const seen=Q.filter(q=>mem(q.id).att).length,mast=Q.filter(q=>stat(q.id)=="Mastered").length,c=counts(),L=g(()=>IC.all().filter(n=>n.cond.kind=="full").sort((x,y)=>x.a.ts-y.a.ts),[]),la=L[L.length-1],pa=L[L.length-2];
  const mock=la?{name:la.a.name,score:la.a.score,max:la.a.max,ts:la.a.ts,delta:pa&&pa.a.max==la.a.max?la.a.score-pa.a.score:null,n:L.length}:null;
  const chs=CC.chapters(),weak=chs.filter(o=>o.att>=IC.MIN.chapter&&o.acc!=null&&o.acc<60).sort((a,b)=>a.acc-b.acc||b.att-a.att).slice(0,3);
  const ready=g(()=>P6.readiness(),null),nw=g(()=>P6.now(60),null),top=nw&&nw.list&&nw.list[0]||null;
  return{acc7,seen,mast,total:Q.length,c,mock,weak,ready,top,answers:(S.att||[]).length}},
 /* ---------- subject panels ---------- */
 subjects(){const chs=CC.chapters(),L=g(()=>IC.all().filter(n=>n.cond.kind=="full"),[]),la=L[L.length-1];
  return["Physics","Chemistry","Mathematics"].map(s=>{const cs=chs.filter(o=>o.s==s),qs=Q.filter(q=>q.s==s&&!q.gen),at=(S.att||[]).filter(x=>x.s==s),seenC=cs.filter(o=>o.seen>0).length,seen=qs.filter(q=>mem(q.id).att).length,
    due=qs.filter(q=>stat(q.id)=="Due").length,mast=qs.filter(q=>stat(q.id)=="Mastered").length;let mk=null;
    if(la){const l=la.Q.filter(x=>x.s==s&&!x.q.noans&&(x.status=="correct"||x.status=="wrong"));if(l.length)mk={acc:l.filter(x=>x.status=="correct").length/l.length*100,n:l.length,name:la.a.name,ts:la.a.ts}}
    return{s,chapters:cs.length,seenC,items:qs.length,seen,due,mast,att:at.length,acc:at.length?at.filter(x=>x.ok).length/at.length*100:null,mock:mk,
     weak:cs.filter(o=>o.state=="weak"||o.state=="due").sort((a,b)=>CC.PRIO.indexOf(a.state)-CC.PRIO.indexOf(b.state)||(a.acc==null?101:a.acc)-(b.acc==null?101:b.acc)).slice(0,4)}})},
 /* ---------- today's mission (real tasks, user can reorder / hide) ---------- */
 mission(){const h=hd(),sd=sessData(h),c=h.c,out=[];
  sd.forEach(d=>out.push({id:"s:"+d.k,ic:d.ic,title:d.n[0]+d.n.slice(1).toLowerCase(),sub:d.txt,done:d.done,act:d.act,lab:d.lab,kind:"session"}));
  const next=sd.find(d=>!d.done);
  if(c.due>0)out.push({id:"due",ic:"⏳",title:"Clear "+c.due+" due item"+(c.due==1?"":"s"),sub:"Spaced repetition: reviewing on time protects retention at the lowest cost.",done:false,act:next?next.act:"start('morning')",lab:"Start",kind:"due"});
  if(c.mis>0)out.push({id:"mis",ic:"🩹",title:"Fix "+c.mis+" mistake"+(c.mis==1?"":"s"),sub:"Items you got wrong are repeated soonest.",done:false,act:"start('repair')",lab:"Repair",kind:"mis"});
  const ms=g(()=>IC.store().mission,null);if(ms&&ms.tasks){const open=ms.tasks.filter(t=>t.status!="done"&&t.status!="dismissed").slice(0,2);open.forEach(t=>out.push({id:"m:"+t.id,ic:"🎯",title:String(t.title||"Mission task"),sub:"From your next-exam mission",done:false,act:"go('p6now')",lab:"Open",kind:"mock"}))}
  const S0=CC.st(),idx=id=>{const i=S0.order.indexOf(id);return i<0?1e3+out.findIndex(o=>o.id==id):i};
  out.sort((a,b)=>idx(a.id)-idx(b.id));out.forEach(o=>o.hidden=S0.hidden.includes(o.id));
  return{items:out,sessionsDone:h.dn,sessionsTotal:sd.length,answers:h.ss.reduce((s,x)=>s+x.n,0)}},
 move(id,d){const S0=CC.st(),ids=CC.mission().items.map(o=>o.id),i=ids.indexOf(id),j=i+d;if(i<0||j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];S0.order=ids;save()},
 hide(id,v){const S0=CC.st();S0.hidden=S0.hidden.filter(x=>x!=id);if(v)S0.hidden.push(id);save()},
 resetMission(){const S0=CC.st();S0.order=[];S0.hidden=[];save()},
 /* ---------- living analytics ---------- */
 analytics(){const L=g(()=>IC.all().filter(n=>n.cond.kind=="full").sort((a,b)=>a.a.ts-b.a.ts),[]),all=g(()=>IC.all().length,0),mocks=L.slice(-8).map(n=>({name:n.a.name,ts:n.a.ts,score:n.a.score,max:n.a.max,pct:n.a.max?n.a.score/n.a.max*100:0}));
  const days=[];for(let i=13;i>=0;i--){const d=day(new Date(Date.now()-i*D)),l=(S.att||[]).filter(x=>x.d==d);days.push({d,n:l.length,acc:l.length?l.filter(x=>x.ok).length/l.length*100:null})}
  const mix={Mastered:0,Seen:0,Learning:0,Weak:0,Due:0,New:0,Parked:0};Q.forEach(q=>{if(q.gen)return;const s=stat(q.id);mix[s]=(mix[s]||0)+1});
  return{mocks,fullN:L.length,allN:all,days,dayN:days.reduce((t,x)=>t+x.n,0),mix,mixN:Object.values(mix).reduce((a,b)=>a+b,0)}}
};
})();
