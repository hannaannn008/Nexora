/* js/nav-back.js - Stage 3.5 / N2: Android Back button + edge-swipe go to the PREVIOUS SCREEN instead of closing the app.
   Works through the history API (Capacitor's default Android back calls webView.goBack() while history exists; at the
   root it exits the app). Nothing in the existing navigation code is changed: R() is wrapped, every screen change is
   detected from the app's own state (V, open paper, analysis section/subsection, Arena tab, Stats tab) and recorded.
   Overlays (search panel, question viewer) register as LAYERS: Back closes the top layer first.
   Exam mode keeps its own guard (mock-arena.js): while an exam is on screen this module does nothing.  */
(function(){
if(window.NB)return;
const SID=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const NB=window.NB={sid:SID,pos:-1,snaps:{},layers:{},cur:null,restoring:false,pend:null,defer:false,armT:null,exitArmed:false,log:[]};
const g=(f,d)=>{try{return f()}catch(e){return d}};
function snap(){return{V:g(()=>V,"home"),MTA:g(()=>MTA,null),MTAT:g(()=>MTAT,"ov"),id:g(()=>AN.id,null),sec:g(()=>AN.sec,"sum"),sub:g(()=>JSON.parse(JSON.stringify(AN.sub||{})),{}),leg:g(()=>AN.leg,null),EAT:g(()=>EAT,"avail"),ci:g(()=>window.CIS?{v:CIS.v,open:CIS.open,sec:CIS.sec}:null,null),AT:g(()=>AT,"ses"),y:window.scrollY||0}}
function key(s){s=s||snap();let k=s.V;if(s.V=="mta")k+="|"+s.MTA+"|"+s.sec+"|"+((s.sub||{})[s.sec]||"");else if(s.V=="qpanel")k+="|"+s.MTA;else if(s.V=="mt"){k+="|"+s.EAT;if(s.EAT=="chap"&&s.ci)k+="|"+s.ci.v+"|"+(s.ci.open||"")}else if(s.V=="ana")k+="|"+s.AT;return k}
function st(p,t){return{nb:p,sid:SID,t:t}}
function hpush(p,t){if(NB.manual)return;try{history.pushState(st(p,t),"")}catch(e){}}
function trim(p){for(const q in NB.snaps)if(+q>p)delete NB.snaps[q];for(const q in NB.layers)if(+q>p)delete NB.layers[q]}
function closeOpenLayers(above){for(const q in NB.layers){const L=NB.layers[q];if(L.open&&+q>above){L.open=false;try{L.close()}catch(e){}}}}
function pushScreen(){closeOpenLayers(-1);clearTimeout(NB.armT);NB.exitArmed=false;const p=NB.pos+1;trim(p-1);hpush(p,"s");NB.pos=p;NB.snaps[p]=snap();NB.cur=key(NB.snaps[p]);NB.log.push("push "+p+" "+NB.cur)}
NB.sync=function(){
 if(NB.pos<0){NB.cur=key();try{history.replaceState(st(0,"g"),"");}catch(e){}hpush(1,"s");NB.pos=1;NB.snaps[1]=snap();return}
 const k=key();
 if(NB.restoring){NB.restoring=false;NB.cur=k;NB.snaps[NB.pos]=snap();return}
 if(k===NB.cur){const o=NB.snaps[NB.pos];if(o&&!NB.layers[NB.pos]){const s=snap();s.y=o.y;NB.snaps[NB.pos]=s}return}
 if(NB.pend){NB.defer=true;NB.cur=k;return}            /* a history.back() for a closing layer is still in flight */
 pushScreen()};
NB.settle=function(){NB.pend=null;if(NB.defer){NB.defer=false;pushScreen()}};
/* ---- layers (overlays) ---- */
NB.openLayer=function(close){const p=NB.pos+1;trim(p-1);hpush(p,"l");NB.pos=p;NB.layers[p]={close:close,open:true};NB.log.push("layer "+p);return p};
NB.closeLayer=function(p){const L=NB.layers[p];if(!L||!L.open)return;L.open=false;try{L.close()}catch(e){}
 if(NB.manual){delete NB.layers[p];if(NB.pos===p)NB.pos=p-1;return}
 if(NB.pos===p){clearTimeout(NB.pend);NB.pend=setTimeout(NB.settle,600);try{history.back()}catch(e){NB.settle()}}};
NB.layerOpen=function(){return Object.values(NB.layers).some(l=>l.open)};
NB.toast=function(t){let e=document.getElementById("nbtoast");if(!e){e=document.createElement("div");e.id="nbtoast";e.setAttribute("role","status");document.body.appendChild(e)}e.textContent=t;e.classList.add("on");clearTimeout(NB._tt);NB._tt=setTimeout(()=>e.classList.remove("on"),2300)};
function apply(s){V=s.V;BN=50;if(V=="home")A=null;
 if(V=="mta"||V=="qpanel"){MTA=s.MTA;try{MTAT=s.MTAT;AN.id=s.id;AN.sec=s.sec;AN.sub=JSON.parse(JSON.stringify(s.sub||{}));AN.leg=s.leg}catch(e){}}
 if(V=="mt"){try{EAT=s.EAT;if(s.ci&&window.CIS){CIS.v=s.ci.v;CIS.open=s.ci.open;CIS.sec=s.ci.sec||"ov"}}catch(e){}}
 if(V=="ana"){try{AT=s.AT}catch(e){}}
 if(V=="arena"&&!A)V="home"}
window.addEventListener("popstate",function(e){
 if(document.body.classList.contains("exam-on"))return;     /* the exam has its own back guard */
 const s=e.state;
 if(!s||s.sid!==SID||s.nb==null){try{history.go(-1)}catch(x){}return}   /* foreign/stale entry (exam guard, old session): skip it */
 const p=s.nb,dir=p<NB.pos?-1:1;
 if(NB.pend){clearTimeout(NB.pend);NB.pend=null;NB.pos=p;if(NB.defer){NB.defer=false;pushScreen()}return}   /* our own back() for a closed layer */
 if(s.t=="l"){const L=NB.layers[p];if(L&&L.open){NB.pos=p;return}try{history.go(dir)}catch(x){}return}   /* stale (closed) layer entry: skip */
 if(p!==NB.pos)closeOpenLayers(p);
 if(s.t=="g"){NB.pos=0;
   NB.exitArmed=true;NB.toast("Press Back again to exit");clearTimeout(NB.armT);
   NB.armT=setTimeout(()=>{NB.exitArmed=false;if(NB.pos===0){hpush(1,"s");NB.pos=1;NB.snaps[1]=snap();NB.cur=key(NB.snaps[1])}},2400);return}
 NB.pos=p;const sn=NB.snaps[p];
 if(sn&&key(sn)===NB.cur){const y=sn.y;if(window.scrollY!==y)scrollTo(0,y);return}   /* a layer closed: screen unchanged */
 NB.restoring=true;apply(sn||{V:"home"});R();const y=sn?sn.y:0;setTimeout(()=>{try{scrollTo(0,y)}catch(x){}},0);
 clearTimeout(NB.armT);NB.exitArmed=false},true);
/* wrap the renderer: every screen change flows through R() */
const R0=window.R;
if(typeof R0=="function"){window.R=function(){const r=R0.apply(this,arguments);try{NB.sync()}catch(e){console.error("nav-back",e)}return r}}
window.addEventListener("scroll",function(){const o=NB.snaps[NB.pos];if(o&&!NB.layers[NB.pos])o.y=window.scrollY||0},{passive:true});

/* ---- MANUAL MODE (native Android): the Capacitor "backButton" event is handled by back-guard.js and the app walks its OWN screen stack, so the
   WebView's history list (which can skip or lose entries, and exits the app when it runs out) is never trusted. Same snapshots, same layers. ---- */
NB.manual=false;
function popTo(p){while(p>1&&(!NB.snaps[p]||NB.layers[p]))p--;if(p<1)p=1;closeOpenLayers(p);NB.pos=p;const sn=NB.snaps[p];
 if(sn&&key(sn)===NB.cur){const y=sn.y;if(window.scrollY!==y)scrollTo(0,y);return}
 NB.restoring=true;apply(sn||{V:"home"});R();const y=sn?sn.y:0;setTimeout(()=>{try{scrollTo(0,y)}catch(x){}},0);clearTimeout(NB.armT);NB.exitArmed=false}
/* one step back: closes the top overlay first, else the previous screen. Returns "layer" | "screen" | "root" (nothing earlier: the caller decides) */
NB.goBack=function(){
 let hi=-1;for(const q in NB.layers)if(NB.layers[q].open&&+q>hi)hi=+q;
 if(NB.manual){if(hi>=0){NB.closeLayer(hi);return"layer"}if(NB.pos>1){popTo(NB.pos-1);return"screen"}return"root"}
 if(hi>=0||NB.pos>1){try{history.back()}catch(e){}return hi>=0?"layer":"screen"}return"root"};
NB.canFwd=function(){let p=NB.pos+1;return NB.pos>=1&&!!NB.snaps[p]&&!NB.layers[p]};
NB.goFwd=function(){if(!NB.canFwd())return false;if(NB.manual){popTo(NB.pos+1);return true}try{history.forward()}catch(e){return false}return true};
NB.exitStep=function(exit){if(NB.exitArmed){try{exit&&exit()}catch(e){}return true}NB.exitArmed=true;NB.toast("Press Back again to exit");clearTimeout(NB.armT);NB.armT=setTimeout(()=>{NB.exitArmed=false},2400);return false};
const css=document.createElement("style");css.textContent="#nbtoast{position:fixed;left:50%;bottom:calc(86px + env(safe-area-inset-bottom,0px));transform:translate(-50%,12px);background:rgba(10,14,26,.94);color:#fff;border:1px solid var(--bd,#334);padding:10px 16px;border-radius:999px;font-size:14px;z-index:9999;opacity:0;pointer-events:none;transition:opacity .18s,transform .18s}#nbtoast.on{opacity:1;transform:translate(-50%,0)}@media (prefers-reduced-motion:reduce){#nbtoast{transition:none}}";
document.head.appendChild(css);
})();
