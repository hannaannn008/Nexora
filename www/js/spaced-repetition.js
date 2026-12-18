/* js/spaced-repetition.js */
function mem(id){return S.mem[id]||{att:0,cor:0,rep:0,int:0,ease:2.5,next:null,last:null,conf:null}}
function ret(id){const m=mem(id);if(!m.last)return 0;const t=(Date.now()-new Date(m.last))/DAY;return Math.exp(-t/Math.max(1,m.int||1))}
const NEW={dist:{Physics:34,Chemistry:33,Mathematics:33},prio:"balanced",sr:1,reqc:1};
function stat(id){const m=mem(id);if(!m.att)return"New";if(m.park&&m.park>day())return"Parked";if(m.int>=21)return"Mastered";if(m.cor/m.att<.5)return"Weak";if(m.next&&m.next<=day())return"Due";return m.rep<2?"Learning":"Seen"}
function sched(id,ok,conf,ms){
 const m={...mem(id)},iv=S.set.iv||{},r1=iv.r1||1,r2=iv.r2||3,gf=iv.gf||1,bad=iv.bad==null?10:iv.bad;
 m.att++;m.last=day();m.lt=Date.now();m.conf=conf;
 if(ms!=null&&ms>0){m.tm=(m.tm||0)+ms;m.tn=(m.tn||0)+1;m.mn=m.mn?Math.min(m.mn,ms):ms;m.mx=Math.max(m.mx||0,ms);m.avg=Math.round(m.tm/m.tn)}
 if(ok){m.cor++;m.rep++;m.nt=null;
  let i=m.rep==1?r1:m.rep==2?r2:Math.round(Math.max(r2,m.int)*m.ease*(conf==2?1.15:conf==0?.6:.85)*gf*(S.set.sr||1));
  if(conf==0)i=Math.min(i,Math.max(r1,r2));
  if(ms!=null&&m.avg&&m.tn>2&&ms>2*m.avg&&ms>20000)i=Math.max(1,Math.round(i*.75)); /* slow recall => sooner */
  m.int=Math.max(r1,i);m.ease=Math.min(3,m.ease+(conf==2?.1:0));m.pri=0;
  if(m.int>=21)m.wm=1}
 else{if(m.int>=21||m.wm)m.lap=(m.lap||0)+1;m.rep=0;m.int=1;m.ease=Math.max(1.3,m.ease-.2);m.mist=(m.mist||0)+1;m.nt=Date.now()+bad*6e4;m.pri=conf==2?2:1}
 m.next=ok?addD(m.int):(bad>=1440?addD(Math.round(bad/1440)):day());m.auto=m.next;m.man=0;m.park=null;S.mem[id]=m;return m}
function cls(q,t){const m=mem(q.id);if(!m.att)return"new";if(m.park&&m.park>t)return"park";if(m.nt&&m.nt>Date.now())return"wait";if(m.nt&&m.rep==0)return"mis";if(m.next&&m.next>t)return"wait";return(m.cor/m.att<.5||(m.mist&&m.rep<2))?"mis":"due"}
function counts(){const t=day(),c={new:0,due:0,mis:0,park:0,wait:0};Q.forEach(q=>c[cls(q,t)]++);return c}
function mixNow(){const M=S.set.mix;let d=M.due,n=M.new,x=M.mis,ph="";if(S.set.phase){const L=Math.ceil((new Date(S.set.date+"T00:00:00")-new Date())/DAY);if(L<=7){n*=.1;ph="Final week"}else if(L<=30){n*=.35;ph="Sharpen"}else if(L<=60){n*=.7;ph="Consolidate"}else ph="Build";ph+=" · "+Math.max(0,L)+" days left"}const t=(d+n+x)||1;return{d:d/t,n:n/t,x:x/t,ph}}
function why(q){const m=mem(q.id);if(!m.att)return"New topic";if(m.man)return"You scheduled this";if(m.last&&(Date.now()-new Date(m.last))/DAY>21)return"Welcome back";if(m.rep==0)return"Retry after a mistake";return"Due for review"}
function eff(q){if(!q.vr||!q.vr.length)return q;const m=mem(q.id),n=q.vr.length+1;let i=Math.floor(Math.random()*n);if(i==(m.lv||0))i=(i+1)%n;S.mem[q.id]={...m,lv:i};return i==0?q:{...q,...q.vr[i-1]}}
function inter(a){const r=[],p=shuf(a);while(p.length){const l=r[r.length-1];let i=p.findIndex(q=>!l||(q.ch!=l.ch&&q.s!=l.s));if(i<0)i=p.findIndex(q=>!l||q.ch!=l.ch);if(i<0)i=0;r.push(p.splice(i,1)[0])}return r}
function pick(pool,n,bypass){const t=day(),mx=mixNow(),D=S.set.dist,O=(S.set.orgPct||0)/100,tot=(D.Physics+D.Chemistry+D.Mathematics)||1,tg={Physics:D.Physics/tot,Mathematics:D.Mathematics/tot,ChemO:D.Chemistry/tot*O,ChemI:D.Chemistry/tot*(1-O)},bk=q=>q.s=="Chemistry"?(isOrg(q)?"ChemO":"ChemI"):q.s;
const fl={};Q.forEach(q=>{if(q.cid){const m=mem(q.id);if(m.last)(fl[q.cid]=fl[q.cid]||[]).push([q.id,m.last])}});const g3=addD(-3),cs={};Q.forEach(q=>{const k=q.s+"|"+q.ch,c=cs[k]=cs[k]||{n:0,s:0};c.n++;if(mem(q.id).att)c.s++});
const C={due:[],new:[],mis:[]},ws=[];
pool.forEach(q=>{const m=mem(q.id);let c=cls(q,t);if(bypass){C[c=="new"?"new":c=="mis"?"mis":"due"].push({q,v:Math.random()});return}if(c=="park")return;if(q.cid&&(fl[q.cid]||[]).some(([i,l])=>i!=q.id&&l>g3))return;if(c=="wait"){ws.push(q);return}
let v=Math.random();if(c=="new"){const k=cs[q.s+"|"+q.ch];v+=2*(1-k.s/k.n)}else if(c=="mis")v+=(m.mist||0)+(m.conf==2?3:0);else v+=Math.min(10,Math.max(0,(new Date(t)-new Date(m.next))/DAY))/5+(m.conf==2&&m.rep==0?2:0);if(S.rc.includes(q.ch))v-=.7;C[c].push({q,v})});
Object.values(C).forEach(a=>a.sort((x,y)=>y.v-x.v));
const out=[],used=new Set(),chn={},cu=new Set(),bcn={},free=o=>!used.has(o.q.id)&&!(o.q.cid&&cu.has(o.q.cid));
const fill=(arr,k)=>{let got=0;while(got<k&&out.length<n){const need=Object.keys(tg).map(b=>[b,tg[b]*n-(bcn[b]||0)]).sort((a,b)=>b[1]-a[1]);let h=null;for(const[b]of need){h=arr.find(o=>free(o)&&bk(o.q)==b&&(chn[o.q.ch]||0)<2);if(h)break}if(!h)h=arr.find(o=>free(o)&&(chn[o.q.ch]||0)<2);if(!h)h=arr.find(free);if(!h)break;const q=h.q;used.add(q.id);out.push(q);chn[q.ch]=(chn[q.ch]||0)+1;bcn[bk(q)]=(bcn[bk(q)]||0)+1;if(q.cid)cu.add(q.cid);got++}};
const kD=Math.round(n*mx.d),kN=Math.round(n*mx.n),kX=Math.max(0,n-kD-kN);fill(C.mis,kX);fill(C.due,kD);fill(C.new,kN);fill(C.new,n);fill(C.due,n);fill(C.mis,n);
if(out.length<n&&S.set.early){ws.sort((a,b)=>mem(a.id).next<mem(b.id).next?-1:1).forEach(q=>{if(out.length<n&&!used.has(q.id)&&!(q.cid&&cu.has(q.cid))){out.push(q);used.add(q.id);if(q.cid)cu.add(q.cid)}})}
return inter(out)}
function pickO(i){const q=A.cq;if(q.ty=="multi")A.sel=A.sel.includes(i)?A.sel.filter(x=>x!=i):[...A.sel,i];else A.sel=[i];R()}

/* ---- per-question meta (verified, star, tags, mnemonic) stored in S.qx so built-in questions can carry it too ---- */
const qx=id=>S.qx[id]||{};
function qxSet(id,p){S.qx[id]={...qx(id),...p};save()}
const isVer=q=>!!qx(q.id).vf;
/* ---- revision queues ---- */
function riskScore(id){const m=mem(id),v=S.mv[id]||{};return(m.conf==2&&m.rep==0?4:0)+(m.mist||0)*1.5+(v.fails||0)+(m.lap||0)*3+(m.rep==0&&m.last>=addD(-3)?2:0)+(m.pri||0)}
function queues(){const t=day(),L={due:[],recent:[],difficult:[],mastered:[],risk:[]};
 Q.forEach(q=>{const m=mem(q.id);if(!m.att)return;const c=cls(q,t);
  if(c=="due"||c=="mis")L.due.push(q);
  if(m.rep==0&&m.last>=addD(-3))L.recent.push(q);
  if(m.att>=2&&(m.cor/m.att<.6||m.ease<=1.8||(m.mist||0)>=2))L.difficult.push(q);
  if(m.int>=21)L.mastered.push(q);
  if(riskScore(q.id)>=4)L.risk.push(q)});
 L.risk.sort((a,b)=>riskScore(b.id)-riskScore(a.id));return L}
/* forgetting-curve retention estimate R=e^(-t/S): a learning model, not a measurement */
function retention(id){const m=mem(id);if(!m.att)return null;const t=(Date.now()-(m.lt||new Date(m.last).getTime()))/DAY,s=Math.max(.5,(m.int||1)*(m.ease||2.5)/2.5);return Math.exp(-t/s)}
