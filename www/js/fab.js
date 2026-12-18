/* js/fab.js - Radial Fast Action Button (Opera-GX-style one-handed navigation) replacing the bottom bar.
   - Reads its six destinations straight from the existing bottom bar (#nv, still rendered, hidden) and clicks those buttons, so routing, labels,
     "current screen" state and every theme stay exactly as before (nothing removed, master rule 1). Setting: Settings > Navigation menu (Radial / Classic bar).
   - Inner arc (5 actions): Back, Close/Home, Search, Start next session, Forward.  Outer arc: Home, Train, Vault, Arena, Stats, More.
   - Gestures: tap to toggle, or press-drag-release (thumb scrubbing) with magnify + tooltip + haptics. Esc / click outside / arrow keys / aria.
   - Polar geometry: x = r*cos(a), y = -r*sin(a); radii and angles are computed in layout() and exposed as CSS custom properties.
   - Performance: only transform/opacity animate; backdrop-filter blur exists only while the menu is open (and never in lite / reduced-motion mode); the
     gooey SVG filter runs only during the ~0.5 s open/close morph and is removed afterwards. */
(function(){
const NS="http://www.w3.org/2000/svg",$=s=>document.querySelector(s);
const ICON={
 back:'<path d="M15 5l-7 7 7 7"/><path d="M8 12h12"/>',fwd:'<path d="M9 5l7 7-7 7"/><path d="M16 12H4"/>',
 close:'<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16.2 16.2L21 21"/>',add:'<path d="M12 5v14M5 12h14"/>'};
const svg=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ACT=[ /* inner arc, left to right */
 {id:"back",l:"Go back",t:"Back",i:ICON.back},{id:"close",l:"Close this view, or go Home",t:"Close / Home",i:ICON.close},
 {id:"search",l:"Search everything",t:"Search",i:ICON.search},{id:"add",l:"Start the next study session",t:"Start session",i:ICON.add},{id:"fwd",l:"Go forward",t:"Forward",i:ICON.fwd}];
const F={open:false,hot:-1,nodes:[],R:null,tipEl:null,idleT:0,busy:0};
window.FAB=F;
const reduced=()=>document.body.classList.contains("nr")||document.body.dataset.fx==="off";
const hapt=k=>{try{if(typeof hap==="function")hap(k||"light");else if(navigator.vibrate)navigator.vibrate(10)}catch(e){}};
const nbOpenLayer=()=>{try{return Object.values(NB.layers).some(l=>l.open)}catch(e){return false}};
const canBack=()=>{try{return NB.pos>1||nbOpenLayer()}catch(e){return true}};
const canFwd=()=>{try{return NB.canFwd()}catch(e){return false}};
const toast=t=>{try{NB.toast(t)}catch(e){}};
function nextSession(){try{const sd=sessData(hd()),n=sd.find(d=>!d.done)||sd[0];if(n&&n.act)new Function(n.act)()}catch(e){console.error("fab",e);try{go("home")}catch(x){}}}
const DO={
 back(){let r="root";try{r=NB.goBack()}catch(e){}if(r==="root")toast("You are at the first screen")},
 fwd(){let ok=false;try{ok=NB.goFwd()}catch(e){}if(!ok)toast("Nothing to go forward to")},
 close(){if(nbOpenLayer()){try{NB.goBack()}catch(e){}}else{try{go("home")}catch(e){}}},
 search(){const b=document.getElementById("s3fab");if(b)b.click();else try{S3.open()}catch(e){}},
 add(){nextSession()}};
/* ---------- build ---------- */
let root,orb,stage,fan,goo,dim,tip,menu;
function el(t,c,h){const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e}
function mount(){
 if(document.getElementById("fab"))return;
 const defs=document.createElementNS(NS,"svg");defs.setAttribute("width","0");defs.setAttribute("height","0");defs.setAttribute("aria-hidden","true");defs.style.cssText="position:absolute;width:0;height:0";
 defs.innerHTML='<defs><filter id="fabGoo"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs>';
 dim=el("div","fab-dim");dim.id="fab-dim";dim.addEventListener("pointerdown",e=>{e.preventDefault();setOpen(false)});
 root=el("div","fab");root.id="fab";root.setAttribute("data-open","0");
 stage=el("div","fab-stage");fan=el("div","fab-fan");goo=el("div","fab-goo");menu=el("div","fab-menu");menu.id="fab-menu";menu.setAttribute("role","menu");menu.setAttribute("aria-label","Quick navigation");
 tip=el("div","fab-tip");tip.setAttribute("aria-hidden","true");F.tipEl=tip;
 orb=el("button","fab-orb",'<i class="fab-pulse"></i><span class="fab-bars" aria-hidden="true"><b></b><b></b><b></b></span>');
 orb.type="button";orb.id="fab-orb";orb.setAttribute("aria-label","Open quick navigation menu");orb.setAttribute("aria-haspopup","menu");orb.setAttribute("aria-expanded","false");orb.setAttribute("aria-controls","fab-menu");
 stage.append(fan,goo,menu,tip);root.append(stage,orb);document.body.append(defs,dim,root);
 bindOrb();document.addEventListener("keydown",onKey);window.addEventListener("resize",()=>{if(F.open)layout()},{passive:true});window.addEventListener("orientationchange",()=>{if(F.open)setOpen(false)});
 let st=0;window.addEventListener("scroll",()=>{if(F.open)return;root.classList.add("idle");clearTimeout(st);st=setTimeout(()=>root.classList.remove("idle"),650)},{passive:true});
 const nv=document.getElementById("nv");if(nv)new MutationObserver(sync).observe(nv,{childList:true});
 sync()}
/* destinations come from the existing bar; rebuilt whenever the bar re-renders */
function sync(){
 const nv=document.getElementById("nv");if(!root||!nv)return;
 const btns=[...nv.querySelectorAll("button")],dis=getComputedStyle(nv).display==="none";
 root.classList.toggle("none",!btns.length||dis);
 const dest=btns.map(b=>{const sp=b.querySelector("span"),ic=sp?sp.textContent:"•",lb=(b.textContent||"").replace(ic,"").trim()||"Screen";return{b,ic,lb,on:b.classList.contains("on")}});
 const key=dest.map(d=>d.lb+d.ic+(d.on?"1":"0")).join("|");if(key===F.key&&F.nodes.length)return;F.key=key;
 menu.innerHTML="";F.nodes=[];
 ACT.forEach((a,i)=>F.nodes.push(mk({ring:"in",kind:"act",id:a.id,label:a.l,tip:a.t,html:svg(a.i)})));
 dest.forEach(d=>F.nodes.push(mk({ring:"out",kind:"dest",b:d.b,label:d.lb+" screen",tip:d.lb,html:`<span class="fab-ic">${d.ic}</span><small>${d.lb}</small>`,on:d.on})));
 F.nodes.forEach(n=>{menu.append(n.el);goo.append(n.blob)});if(F.open)layout()}
function mk(o){const e=el("button","fab-n fab-"+o.ring+(o.on?" cur":""),`<span class="fab-gl">${o.html}</span>`),b=el("i","fab-b fab-b"+o.ring);
 e.type="button";e.setAttribute("role","menuitem");e.setAttribute("aria-label",o.label);e.tabIndex=-1;if(o.on)e.setAttribute("aria-current","page");
 const n={...o,el:e,blob:b,x:0,y:0};e.addEventListener("click",ev=>{ev.stopPropagation();if(F.scrub)return;activate(n)});return n}
/* ---------- geometry: polar -> cartesian ---------- */
function layout(){
 const vw=window.innerWidth,R2=Math.max(92,Math.min(150,vw/2-40)),R1=Math.round(R2*.6),rf=R2+44,inn=F.nodes.filter(n=>n.ring==="in"),out=F.nodes.filter(n=>n.ring==="out");
 const place=(L,r)=>L.forEach((n,i)=>{const a=(L.length>1?180-i*(180/(L.length-1)):90)*Math.PI/180;n.a=a;n.x=Math.round(r*Math.cos(a)*10)/10;n.y=-Math.round(r*Math.sin(a)*10)/10;
  n.el.style.setProperty("--x",n.x);n.el.style.setProperty("--y",n.y);n.blob.style.setProperty("--x",n.x);n.blob.style.setProperty("--y",n.y);
  n.el.style.setProperty("--i",i+(n.ring==="out"?2:0))});
 place(inn,R1);place(out,R2);
 root.style.setProperty("--rf",rf+"px");root.style.setProperty("--wf",rf*2+"px");root.style.setProperty("--hf",rf+30+"px");
 /* state of the two history actions, refreshed every time the menu opens */
 F.nodes.forEach(n=>{if(n.kind!=="act")return;const off=(n.id==="back"&&!canBack())||(n.id==="fwd"&&!canFwd());n.el.classList.toggle("off",off);n.el.setAttribute("aria-disabled",off?"true":"false")});
 F.nodes.filter(n=>n.kind==="dest").forEach(n=>{n.el.classList.toggle("cur",n.b.classList.contains("on"))})}
/* ---------- open / close ---------- */
function setOpen(v,opt){
 v=!!v;if(v===F.open)return;opt=opt||{};
 if(v){if(root.classList.contains("none"))return;sync();layout()}
 F.open=v;F.hot=-1;root.setAttribute("data-open",v?"1":"0");orb.setAttribute("aria-expanded",v?"true":"false");orb.setAttribute("aria-label",v?"Close quick navigation menu":"Open quick navigation menu");
 document.documentElement.classList.toggle("fab-lock",v);dim.classList.toggle("on",v);tip.classList.remove("on");
 F.nodes.forEach(n=>{n.el.classList.remove("hot");n.el.tabIndex=v?0:-1;n.el.setAttribute("tabindex",v?"0":"-1")});
 if(!reduced()){root.classList.add("anim");clearTimeout(F.busy);F.busy=setTimeout(()=>root.classList.remove("anim"),620)}
 if(v)hapt("light")}
const arr=()=>F.nodes.filter(n=>true);
function activate(n){
 if(n.el.classList.contains("off")){hapt("warn");setOpen(false);setTimeout(()=>toast(n.id==="back"?"You are at the first screen":"Nothing to go forward to"),160);return}
 hapt("soft");setOpen(false);
 setTimeout(()=>{try{if(n.kind==="dest")n.b.click();else DO[n.id]()}catch(e){console.error("fab",e)}},reduced()?0:150)}
/* ---------- press / drag / release (thumb scrubbing) ---------- */
function centre(){const r=orb.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}}
function nearest(px,py){const c=centre();let best=-1,bd=1e9;F.nodes.forEach((n,i)=>{if(n.kind==null)return;const r=n.ring==="out"?31:28,d=Math.hypot(px-(c.x+n.x),py-(c.y+n.y));if(d<r+8&&d<bd){bd=d;best=i}});return best}
function setHot(i){if(i===F.hot)return;if(F.hot>=0)F.nodes[F.hot].el.classList.remove("hot");F.hot=i;
 if(i<0){tip.classList.remove("on");return}
 const n=F.nodes[i];n.el.classList.add("hot");hapt("light");
 tip.textContent=n.tip+(n.el.classList.contains("off")?" (not available)":"");tip.classList.add("on");
 const hw=tip.offsetWidth/2,lim=window.innerWidth/2-8-hw,x=Math.max(-lim,Math.min(lim,n.x));tip.style.transform=`translate(calc(${x}px - 50%),${n.y-(n.ring==="out"?50:46)}px)`}
function bindOrb(){let down=false,drag=false,was=false,t0=0,sx=0,sy=0;
 orb.addEventListener("pointerdown",e=>{if(e.button>0)return;down=true;drag=false;was=F.open;t0=performance.now();sx=e.clientX;sy=e.clientY;F.scrub=false;
  try{orb.setPointerCapture(e.pointerId)}catch(x){}if(!was)setOpen(true)});
 orb.addEventListener("pointermove",e=>{if(!down||!F.open)return;if(!drag&&Math.hypot(e.clientX-sx,e.clientY-sy)>10){drag=true;F.scrub=true}if(drag)setHot(nearest(e.clientX,e.clientY))});
 const up=e=>{if(!down)return;down=false;try{orb.releasePointerCapture(e.pointerId)}catch(x){}
  const held=performance.now()-t0>420&&!was;
  if(drag||held){const h=F.hot;if(e.type==="pointercancel"||h<0){setHot(-1);setOpen(false)}else{const n=F.nodes[h];setHot(-1);activate(n)}}
  else if(was)setOpen(false);
  setTimeout(()=>{F.scrub=false},60)};
 orb.addEventListener("pointerup",up);orb.addEventListener("pointercancel",up);
 orb.addEventListener("click",e=>{if(e.detail===0)setOpen(!F.open)});          /* keyboard Enter / Space only: pointer taps are handled above */
 orb.addEventListener("contextmenu",e=>e.preventDefault())}
/* ---------- keyboard ---------- */
function onKey(e){if(!F.open)return;
 if(e.key==="Escape"){e.preventDefault();setOpen(false);orb.focus();return}
 if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();const L=F.nodes,i=L.findIndex(n=>n.el===document.activeElement),d=(e.key==="ArrowLeft"||e.key==="ArrowDown")?-1:1,j=i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length;L[j].el.focus();setHot(j)}
 if(e.key==="Tab"){setOpen(false)}}
/* ---------- on / off (Settings) ---------- */
/* the classic bar is hidden ONLY while the radial menu really exists; if anything failed, the bar stays so navigation can never disappear */
function apply(){let bar=false;try{bar=S.set.nav==="bar"}catch(e){}const on=!bar&&!!root&&!F.error;document.body.classList.toggle("fab-on",on);if(root)root.style.display=on?"":"none";if(!on&&F.open)setOpen(false)}
window.fabApply=apply;
window.setNavStyle=function(v){S.set.nav=v==="bar"?"bar":"fab";try{save()}catch(e){}apply();try{R()}catch(e){}};
function boot(){try{mount()}catch(e){F.error=String(e&&e.message||e);try{console.error("fab",e);IC.logIssue("fab: "+F.error)}catch(x){}}apply();F.ready=!!root&&!F.error}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
/* the app re-renders the bar on every R(): resync + keep the current-screen ring correct */
const R0=window.R;if(typeof R0==="function"){window.R=function(){const r=R0.apply(this,arguments);try{if(root){F.key="";sync();if(F.open)layout()}}catch(e){}return r}}
})();
