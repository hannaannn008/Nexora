/* js/s4-replay.js - Stage 4 module 2 (B1): EXAM REPLAY THEATER (engine + clip export).
   Idea (idea list B1): play your exam back like a film - scrub the whole 180 minutes, see where you were, what the palette looked like,
   how the score moved, find the "danger zone" and save a shareable clip.
   HONESTY (master rules 5, 6, 8):
     - Every event, time and answer state is MEASURED from the recorded visit log, answer history and mark events (exam clock, pauses excluded).
     - The running score is CALCULATED with the paper's answer key and marking scheme (hindsight: the app knows the key, you did not).
     - A "danger zone" is a RULE, not a diagnosis: the 10-minute stretch where most active time went to questions that finished without marks.
       The app never claims to know what you were thinking in it.
   Read-only: nothing here modifies a stored attempt. The same player core runs in the app and inside the exported clip (no duplicated calculator). */
/* pure player core - uses ONLY its argument, because its source text is embedded verbatim in exported clips.
   D = {end, alloc, q:[{n,s,fv,h:[[t,marks,answered]],mk:[t],mkEnd}], segs:[[t0,t1,n]]} */
function s4rCore(D){
 var by={};D.q.forEach(function(q){by[q.n]=q});
 function segAt(t){var lo=0,hi=D.segs.length-1,r=-1;while(lo<=hi){var m=(lo+hi)>>1;if(D.segs[m][0]<=t){r=m;lo=m+1}else hi=m-1}return r}
 function qAt(q,t){var a=0,m=0,h=q.h,k;for(k=0;k<h.length;k++){if(h[k][0]<=t){a=h[k][2];m=a?h[k][1]:0}else break}
  var mk=0;for(k=0;k<q.mk.length;k++){if(q.mk[k]<=t){mk=1;break}}if(!mk&&q.mkEnd&&t>=D.end)mk=1;
  return{v:q.fv!=null&&q.fv<=t?1:0,a:a,m:m,mk:mk}}
 function at(t){t=Math.max(0,Math.min(D.end,t));var cells=[],score=0,ans=0,mk=0,vis=0;
  D.q.forEach(function(q){var s=qAt(q,t);cells.push(s);score+=s.m;if(s.a)ans++;if(s.mk)mk++;if(s.v)vis++});
  var i=segAt(t),g=i>=0?D.segs[i]:null,open=g&&t<g[1]?g:null,cur=open?by[open[2]]:null,onQ=0,visitNo=0;
  if(cur){D.segs.forEach(function(x){if(x[2]==cur.n&&x[0]<=t){onQ+=Math.min(x[1],t)-x[0];visitNo++}})}
  return{t:t,left:Math.max(0,D.alloc-t),cells:cells,score:score,ans:ans,mk:mk,vis:vis,cur:cur?cur.n:null,sub:cur?cur.s:null,onQ:onQ,visitNo:visitNo,done:t>=D.end}}
 return{at:at,segAt:segAt,by:by}
}
const S4R={
 VER:"1.0.0",
 /* every threshold is printed on screen */
 DZ:{WIN:10,MINSHARE:.7,MINMS:6*6e4,MAXN:3,MINEND:20*6e4,MINANS:3},
 SPEEDS:[30,60,120,300],
 core:s4rCore,
 fmt(ms){ms=Math.max(0,Math.round(ms/1000));const h=Math.floor(ms/3600),m=Math.floor(ms%3600/60),s=ms%60;return(h?h+":"+String(m).padStart(2,"0"):m)+":"+String(s).padStart(2,"0")},
 min(ms){return Math.round(ms/6e4*10)/10},
 /* compact, privacy-light data for the player (no question text, no images, no typed answers, no settings, no keys) */
 data(N,opt){opt=opt||{};const a=N.a,Q=N.Q.map(x=>{const mk=(x.ev||[]).filter(e=>e[1]=="m").map(e=>e[0]),h=(x.hist||[]).map(z=>[z.t,z.v==null?0:mtMarks(N.d,x.q,mtCorrect(x.q,z.v)),z.v==null?0:1]);
   const q={n:x.n,s:x.s,o:x.status[0],fv:x.fv!=null?x.fv:(N.A.segs.find(s=>s.n==x.n)||{}).t0,h,mk,mkEnd:!!(x.marked&&!mk.length)};if(opt.chapters)q.c=x.q.ch||"";return q});
  return{end:N.end,alloc:a.alloc,name:a.name,date:a.ts,subs:N.d.subjects.slice(),q:Q,segs:N.A.segs.filter(s=>s.t1>s.t0).map(s=>[s.t0,Math.min(s.t1,N.end),s.n]),pz:(a.pauses||[]).map(p=>[p.at==null?0:p.at,p.d||0]),score:a.score,max:a.max}},
 /* ---------- danger zones, longest drought, longest stay (all rule-based, all from measured time) ---------- */
 analyze(N){if(N._s4r)return N._s4r;const C=S4R.DZ,out={ok:false,why:"",zones:[]};
  try{
   const segs=N.A.segs.filter(s=>s.t1>s.t0);
   if(!segs.length||!(N.a.log||[]).length){out.why="This attempt has no recorded visit log, so there is nothing to replay (insufficient data).";return N._s4r=out}
   if(N.end<C.MINEND){out.why="Only "+S4R.min(N.end)+" minutes of exam clock were recorded; the replay needs at least "+(C.MINEND/6e4)+" to look for danger zones (insufficient data).";return N._s4r=out}
   const Q=Object.fromEntries(N.Q.map(x=>[x.n,x])),B=Math.ceil(N.end/6e4),nm=Array(B).fill(0),tot=Array(B).fill(0),per=(a,b,f)=>{for(let m=Math.floor(a/6e4);m<=Math.floor((b-1)/6e4)&&m<B;m++){const lo=Math.max(a,m*6e4),hi=Math.min(b,(m+1)*6e4);if(hi>lo)f(m,hi-lo)}};
   segs.forEach(s=>{const x=Q[s.n];if(!x||x.q.noans)return;const a=Math.min(s.t0,N.end),b=Math.min(s.t1,N.end);per(a,b,(m,ms)=>{tot[m]+=ms;if(x.status!="correct")nm[m]+=ms})});
   const D=S4R.data(N),core=S4R.core(D),W=Math.min(C.WIN,B),cand=[];
   for(let s=0;s+W<=B;s++){let n=0,t=0;for(let k=s;k<s+W;k++){n+=nm[k];t+=tot[k]}cand.push({a:s*6e4,b:Math.min(N.end,(s+W)*6e4),nm:n,tot:t,share:t?n/t:0})}
   cand.sort((x,y)=>y.nm-x.nm||x.a-y.a);const zones=[];
   cand.forEach(c=>{if(zones.length>=C.MAXN||c.nm<C.MINMS||c.share<C.MINSHARE)return;if(zones.some(z=>c.a<z.b&&c.b>z.a))return;zones.push(c)});
   zones.sort((x,y)=>x.a-y.a);
   /* windows that touch are one continuous bad stretch: merge them and recompute from the same per-minute data */
   for(let i=zones.length-1;i>0;i--){if(zones[i].a<=zones[i-1].b){zones[i-1].b=Math.max(zones[i-1].b,zones[i].b);zones.splice(i,1)}}
   zones.forEach(z=>{let n=0,t=0;for(let k=Math.floor(z.a/6e4);k<Math.ceil(z.b/6e4)&&k<B;k++){n+=nm[k];t+=tot[k]}z.nm=n;z.tot=t;z.share=t?n/t:0});
   const ranked=zones.slice().sort((x,y)=>y.nm-x.nm);
   zones.forEach((z,i)=>{z.rank=ranked.indexOf(z)+1;const by={};segs.forEach(s=>{const x=Q[s.n];if(!x)return;const a=Math.max(s.t0,z.a),b=Math.min(s.t1,z.b);if(b>a){const o=by[s.n]=by[s.n]||{n:s.n,s:x.s,ch:x.q.ch||"—",ms:0,status:x.status};o.ms+=b-a}});
    z.qs=Object.values(by).sort((p,q)=>q.ms-p.ms);z.top=z.qs.slice(0,5);z.answers=N.Q.reduce((c,x)=>c+(x.hist||[]).filter(h=>h.v!=null&&h.t>=z.a&&h.t<z.b).length,0);
    z.d0=core.at(z.a).score;z.d1=core.at(z.b).score;z.delta=z.d1-z.d0;z.lost=IC.sum(z.qs.filter(q=>q.status=="wrong").map(q=>Q[q.n].max-Q[q.n].marks));z.dom=z.qs[0]||null;
    z.subjects=[...new Set(z.qs.filter(q=>q.ms>=30000).map(q=>q.s))]});
   const ac=[0];N.Q.forEach(x=>(x.hist||[]).forEach(h=>{if(h.v!=null)ac.push(h.t)}));ac.push(N.end);ac.sort((x,y)=>x-y);let dr=null;
   if(ac.length-2>=C.MINANS)for(let i=1;i<ac.length;i++){const g=ac[i]-ac[i-1];if(!dr||g>dr.ms)dr={a:ac[i-1],b:ac[i],ms:g}}
   let st=null;segs.forEach(s=>{const ms=s.t1-s.t0;if(!st||ms>st.ms){const x=Q[s.n];st={n:s.n,s:x?x.s:"",ch:x?x.q.ch||"—":"",a:s.t0,b:s.t1,ms,status:x?x.status:""}}});
   const worst=cand[0]||null;
   Object.assign(out,{ok:true,D,zones,worst,drought:dr,stay:st,B,end:N.end,answered:ac.length-2,W,noMarksMs:IC.sum(nm),activeMs:IC.sum(tot)});
  }catch(e){out.ok=false;out.why="The replay could not be prepared: "+e.message;IC.logIssue("replay: "+e.message)}
  return N._s4r=out},
 /* the film's caption track: the existing Decision-Replay events (visits, answers, changes, marks, clears, subject switches, pauses) */
 events(N){const L=IC.time.replay(N),Q=Object.fromEntries(N.Q.map(x=>[x.n,x]));return L.map(e=>{let g="•",tag="";
   if(e.k=="visit")g="→";else if(e.k=="switch")g="⇄";else if(e.k=="answer"){g="✎";tag=e.ok?" ✔ right":" ✘ wrong"}else if(e.k=="change"){g="↻";tag=e.ok?" ✔ right now":" ✘ wrong now"}else if(e.k=="mark"){g="⚑"}else if(e.k=="clear"){g="⌫"}else if(e.k=="pause")g="⏸";
   return{t:e.t,n:e.n,k:e.k,g,txt:e.txt+tag}})},
 /* a standalone, offline replay clip (HTML). Contains question numbers, subjects, times and outcomes only. */
 clip(N,from,to,opt){opt=opt||{};const D=S4R.data(N,opt),R=S4R.analyze(N),a=Math.max(0,Math.min(from,N.end)),b=Math.max(a+1000,Math.min(to,N.end)),
   zones=(R.ok?R.zones:[]).map(z=>[z.a,z.b]),J=JSON.stringify({...D,zones,from:a,to:b}).replace(/</g,"\\u003c").replace(/\u2028/g,"\\u2028").replace(/\u2029/g,"\\u2029"),
   title=(D.name||"Exam replay")+" · replay clip "+S4R.fmt(a)+"–"+S4R.fmt(b);
  return`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>:root{--bg:#0b1020;--tx:#e8ecf7;--mu:#9aa6c4;--bd:#2a3556;--ok:#34d399;--no:#f87171;--a:#7dd3fc;--wn:#fbbf24}
@media(prefers-color-scheme:light){:root{--bg:#fff;--tx:#10162a;--mu:#55607f;--bd:#c9d0e4;--ok:#0a8f5b;--no:#c0392b;--a:#0369a1;--wn:#b45309}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.45 system-ui,sans-serif;padding:14px;max-width:760px;margin:0 auto}
h1{font-size:18px;margin:0 0 4px}.s{color:var(--mu);font-size:12.5px}.row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.box{border:1px solid var(--bd);border-radius:12px;padding:10px 12px;flex:1 1 120px;min-width:0}
.big{font-size:28px;font-weight:800}.pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(34px,1fr));gap:4px;margin:10px 0}.c{border:1px solid var(--bd);border-radius:8px;text-align:center;font-size:11px;padding:3px 0;min-height:36px}
.c b{display:block;font-size:13px}.c.cur{border:3px solid var(--a)}button{min-height:44px;min-width:44px;border-radius:10px;border:1px solid var(--bd);background:transparent;color:var(--tx);font:inherit;cursor:pointer}
input[type=range]{width:100%;min-height:36px}svg{width:100%;height:auto;display:block}.k{font-size:12px;color:var(--mu)}</style></head><body>
<h1>${esc(D.name||"Exam replay")}</h1><div class="s">Replay clip · ${esc(S4R.fmt(a))} – ${esc(S4R.fmt(b))} of ${esc(S4R.fmt(D.end))} exam clock · made with Nexora. Shows question numbers, subjects, times and outcomes only - no question text, no typed answers, no settings.</div>
<div class="row"><div class="box"><div class="s">Exam clock left</div><div class="big" id="clk">-</div></div><div class="box"><div class="s">Open question</div><div class="big" id="cur">-</div><div class="s" id="sub"></div></div><div class="box"><div class="s">Running score (with the answer key)</div><div class="big" id="sc">-</div></div></div>
<div class="s" id="cnt"></div><div class="pal" id="pal" role="img" aria-label="Question palette at the replay position"></div>
<svg id="strip" viewBox="0 0 1000 150" role="img" aria-label="Timeline of the exam"></svg>
<div class="row"><button id="pp" aria-label="Play or pause">▶ Play</button><label class="k">Speed <select id="sp" style="min-height:44px"><option>30</option><option>60</option><option selected>120</option><option>300</option></select>×</label><span class="k" id="el"></span></div>
<input type="range" id="rg" aria-label="Replay position" min="0" step="1000"><div class="k">● answered · ○ visited, not answered · ◐ marked · ▣ answered and marked · · not visited · bold border = open now. Timeline: solid = right, hatched = wrong, outlined = no answer; ⚠ = danger zone (the 10 minutes where most active time went to questions that finished without marks - a rule, not a diagnosis).</div>
<script>var D=${J};var core=(${s4rCore.toString()})(D);
(function(){var $=function(i){return document.getElementById(i)},t=D.from,play=0,sp=120,last=0,T;function f(ms){ms=Math.max(0,Math.round(ms/1000));var h=Math.floor(ms/3600),m=Math.floor(ms%3600/60),s=ms%60;return(h?h+":"+(m<10?"0":"")+m:m)+":"+(s<10?"0":"")+s}
var pal=$("pal"),cells=D.q.map(function(q){var d=document.createElement("div");d.className="c";pal.appendChild(d);return d});
var svg="<defs><pattern id=h width=8 height=8 patternUnits=userSpaceOnUse patternTransform=rotate(45)><rect width=4 height=8 fill=#f87171 /></pattern></defs>",lh=38,L={};D.subs.forEach(function(s,i){L[s]=i});
D.zones.forEach(function(z,i){svg+="<rect x="+z[0]/D.end*1000+" y=0 width="+(z[1]-z[0])/D.end*1000+" height=120 fill=#fbbf24 opacity=.18 stroke=#fbbf24 stroke-dasharray=6 /><text x="+z[0]/D.end*1000+" y=134 font-size=22 fill=#fbbf24>⚠ "+(i+1)+"</text>"});
var O={};D.q.forEach(function(q){O[q.n]=q});D.segs.forEach(function(g){var q=O[g[2]];if(!q)return;var x=g[0]/D.end*1000,w=Math.max(1.4,(g[1]-g[0])/D.end*1000),y=L[q.s]*lh+4,c=q.o=="c"?"#34d399":q.o=="w"?"#f87171":"#9aa6c4";svg+=q.o=="w"?"<rect x="+x+" y="+y+" width="+w+" height=28 fill=url(#h) stroke=#f87171 />":q.o=="c"?"<rect x="+x+" y="+y+" width="+w+" height=28 fill="+c+" />":"<rect x="+x+" y="+y+" width="+w+" height=28 fill=none stroke="+c+" />"});
D.pz.forEach(function(p){svg+="<line x1="+p[0]/D.end*1000+" x2="+p[0]/D.end*1000+" y1=0 y2=120 stroke=#9aa6c4 stroke-dasharray=4 /><text x="+p[0]/D.end*1000+" y=18 font-size=22 fill=#9aa6c4>⏸</text>"});
svg+="<line id=cur2 x1=0 x2=0 y1=0 y2=120 stroke=#7dd3fc stroke-width=3 />";$("strip").innerHTML=svg;
function paint(){var s=core.at(t);$("clk").textContent=f(s.left);$("cur").textContent=s.cur?"Q"+s.cur:(s.done?"submitted":"-");$("sub").textContent=s.sub?s.sub+(s.visitNo>1?" · visit "+s.visitNo:"")+" · "+f(s.onQ)+" on it":"";$("sc").textContent=s.score;
$("cnt").textContent="Answered "+s.ans+" · marked "+s.mk+" · visited "+s.vis+" of "+D.q.length+" · elapsed "+f(t);$("el").textContent=f(t)+" elapsed";
s.cells.forEach(function(c,i){var q=D.q[i],sym=c.a&&c.mk?"▣":c.a?"●":c.mk?"◐":c.v?"○":"·",d=cells[i];d.innerHTML="<b>"+q.n+"</b>"+sym;d.className="c"+(s.cur==q.n?" cur":"")});
$("cur2").setAttribute("x1",t/D.end*1000);$("cur2").setAttribute("x2",t/D.end*1000);$("rg").value=t}
$("rg").min=D.from;$("rg").max=D.to;$("rg").oninput=function(){t=+this.value;paint()};$("sp").onchange=function(){sp=+this.value};
$("pp").onclick=function(){if(play){play=0;clearInterval(T);this.textContent="▶ Play";return}if(t>=D.to)t=D.from;play=1;last=Date.now();this.textContent="⏸ Pause";T=setInterval(function(){var n=Date.now();t=Math.min(D.to,t+(n-last)*sp);last=n;paint();if(t>=D.to){play=0;clearInterval(T);$("pp").textContent="▶ Play"}},100)};
$("strip").onclick=function(e){var r=this.getBoundingClientRect();t=Math.max(D.from,Math.min(D.to,(e.clientX-r.left)/r.width*D.end));paint()};paint()})();
</script></body></html>`},
 clipName(N,tag){const slug=String(N.a.name).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,32)||"exam";return"nexora-replay-"+slug+"-"+tag+"-"+day()+".html"}
};
