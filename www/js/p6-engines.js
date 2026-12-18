/* js/p6-engines.js — Part 6 "Intelligence Lab" engines. Local, deterministic, offline; no AI is used or required.
   READ-ONLY with respect to existing data: it never edits attempts, recall memory, the vault or papers.
   The only thing it can create is a derived test (through the app's own mtMkRetest), which never modifies the source papers.
   Evidence kinds follow IC.KINDS: measured | calculated | inferred | estimated | confirmed. */
const P6={
 VER:"p6-1.0",SUBJ:["Physics","Chemistry","Mathematics"],
 /* ---------- INFERRED prerequisite links: to | prerequisite | why. Curriculum-based, NOT measured from your data. ---------- */
 EDGES:`Kinematics|Units and Measurements|Dimensional checks apply to every kinematic formula
Kinematics|Limits, Continuity and Differentiability|Velocity and acceleration are derivatives
Kinematics|Trigonometry|Projectile and incline problems resolve components with sin/cos
Laws of Motion|Kinematics|Acceleration and relative motion feed every force problem
Laws of Motion|Vector Algebra|Forces are resolved and added as vectors
Work, Energy and Power|Laws of Motion|Work is force acting through a displacement
Work, Energy and Power|Integral Calculus|Work done by a variable force is an integral
Work, Energy and Power|Vector Algebra|Work is a dot product
Rotational Motion|Work, Energy and Power|Rotational energy and energy conservation
Rotational Motion|Laws of Motion|Torque is the rotational form of force
Rotational Motion|Vector Algebra|Torque and angular momentum are cross products
Rotational Motion|Integral Calculus|Moments of inertia are derived by integration
Gravitation|Laws of Motion|Gravity is applied through Newton's laws and circular motion
Gravitation|Work, Energy and Power|Gravitational potential energy and escape velocity
Gravitation|Rotational Motion|Angular-momentum conservation underlies Kepler's second law
Properties of Solids and Liquids|Laws of Motion|Pressure, viscosity and elasticity are force-per-area ideas
Properties of Solids and Liquids|Work, Energy and Power|Bernoulli's theorem is energy conservation
Thermodynamics|Properties of Solids and Liquids|Heat, calorimetry and thermal expansion are introduced there
Thermodynamics|Work, Energy and Power|The first law is energy conservation including heat
Thermodynamics|Integral Calculus|Work in a gas process is the integral of P dV
Kinetic Theory of Gases|Thermodynamics|Temperature, heat and ideal-gas processes
Oscillations and Waves|Laws of Motion|SHM arises from a restoring force
Oscillations and Waves|Trigonometry|Phase and wave equations use sine and cosine
Oscillations and Waves|Work, Energy and Power|Energy exchange in SHM
Oscillations and Waves|Differential Equations|SHM is the solution of a second-order equation
Electrostatics|Vector Algebra|Fields and forces are vectors
Electrostatics|Work, Energy and Power|Potential and potential energy
Electrostatics|Integral Calculus|Field and potential of distributions are integrals
Current Electricity|Electrostatics|Potential difference and charge flow
Magnetic Effects of Current and Magnetism|Current Electricity|Magnetic fields are produced by currents
Magnetic Effects of Current and Magnetism|Vector Algebra|F = qv×B uses the cross product
Magnetic Effects of Current and Magnetism|Rotational Motion|Torque on a current loop
Electromagnetic Induction and Alternating Currents|Magnetic Effects of Current and Magnetism|Induction is changing magnetic flux
Electromagnetic Induction and Alternating Currents|Current Electricity|Circuit analysis for LCR circuits
Electromagnetic Induction and Alternating Currents|Trigonometry|Phasors and rms values
Electromagnetic Waves|Electromagnetic Induction and Alternating Currents|Maxwell's ideas build on induction
Electromagnetic Waves|Oscillations and Waves|General wave properties
Optics|Electromagnetic Waves|Light as an electromagnetic wave
Optics|Trigonometry|Snell's law, prisms and fringe geometry
Optics|Oscillations and Waves|Interference and diffraction need superposition
Dual Nature of Matter and Radiation|Optics|Photon and wave descriptions of light
Dual Nature of Matter and Radiation|Electrostatics|Stopping potential and energies in volts
Atoms and Nuclei|Dual Nature of Matter and Radiation|Quantisation and de Broglie ideas
Atoms and Nuclei|Atomic Structure|The Bohr model is shared with Chemistry
Atoms and Nuclei|Electrostatics|Coulomb force governs the orbits
Electronic Devices|Current Electricity|Diode and transistor circuits
Electronic Devices|Atomic Structure|Energy bands come from atomic energy levels
Experimental Skills|Units and Measurements|Least count, errors and significant figures
Experimental Skills|Current Electricity|Many experiments are circuits
Experimental Skills|Optics|Lens and mirror experiments
Atomic Structure|Some Basic Concepts of Chemistry|Moles and quantities
Classification of Elements and Periodicity|Atomic Structure|Periodic trends follow electron configuration
Chemical Bonding and Molecular Structure|Atomic Structure|Orbitals and electron configuration
Chemical Bonding and Molecular Structure|Classification of Elements and Periodicity|Electronegativity and size trends
Chemical Thermodynamics|Some Basic Concepts of Chemistry|Stoichiometry for enthalpy calculations
Chemical Thermodynamics|Thermodynamics|First-law ideas shared with Physics
Solutions|Some Basic Concepts of Chemistry|Concentration units
Solutions|Chemical Thermodynamics|Vapour pressure and spontaneity of mixing
Equilibrium|Chemical Thermodynamics|Delta-G and the equilibrium constant
Equilibrium|Some Basic Concepts of Chemistry|Stoichiometry and quantities
Redox Reactions and Electrochemistry|Equilibrium|The Nernst equation links E and K
Redox Reactions and Electrochemistry|Chemical Thermodynamics|Delta-G = -nFE
Redox Reactions and Electrochemistry|Current Electricity|Conductance and cell circuits
Chemical Kinetics|Equilibrium|Rate versus equilibrium reasoning
Chemical Kinetics|Integral Calculus|Integrated rate laws
p-Block Elements|Chemical Bonding and Molecular Structure|Structures and hybridisation
p-Block Elements|Classification of Elements and Periodicity|Group trends
d- and f-Block Elements|Atomic Structure|d and f electron configurations
d- and f-Block Elements|Classification of Elements and Periodicity|Periodic trends
d- and f-Block Elements|Redox Reactions and Electrochemistry|Oxidation states and oxidising agents
Coordination Compounds|d- and f-Block Elements|Transition-metal ions are the central atoms
Coordination Compounds|Chemical Bonding and Molecular Structure|Hybridisation and crystal-field ideas build on bonding
Basic Principles of Organic Chemistry (GOC)|Chemical Bonding and Molecular Structure|Electronic effects need bonding and hybridisation
Hydrocarbons|Basic Principles of Organic Chemistry (GOC)|Mechanism fundamentals
Organic Compounds Containing Halogens|Hydrocarbons|Alkyl halides derive from hydrocarbons
Organic Compounds Containing Halogens|Basic Principles of Organic Chemistry (GOC)|SN1 and SN2 rely on GOC
Organic Compounds Containing Oxygen|Organic Compounds Containing Halogens|Alcohols and ethers are made from halides
Organic Compounds Containing Oxygen|Basic Principles of Organic Chemistry (GOC)|Carbonyl reactivity
Organic Compounds Containing Nitrogen|Organic Compounds Containing Oxygen|Amines from amides and carbonyl chemistry
Biomolecules and Polymers|Organic Compounds Containing Oxygen|Carbohydrate chemistry
Biomolecules and Polymers|Organic Compounds Containing Nitrogen|Amino acids and proteins
Purification and Characterisation of Organic Compounds|Basic Principles of Organic Chemistry (GOC)|Isomerism and functional groups
Purification and Characterisation of Organic Compounds|Some Basic Concepts of Chemistry|Empirical-formula calculations
Principles of Practical Chemistry|Equilibrium|Titrations and salt analysis
Principles of Practical Chemistry|Coordination Compounds|Qualitative analysis of cations
Complex Numbers and Quadratic Equations|Sets, Relations and Functions|Number systems and functions
Complex Numbers and Quadratic Equations|Trigonometry|Polar form and Euler's formula
Matrices and Determinants|Sets, Relations and Functions|Notation and functions
Permutations and Combinations|Sets, Relations and Functions|Counting principles
Binomial Theorem|Permutations and Combinations|Coefficients are combinations
Sequences and Series|Sets, Relations and Functions|Sequences are functions on integers
Sequences and Series|Complex Numbers and Quadratic Equations|AP/GP problems reduce to quadratic equations
Limits, Continuity and Differentiability|Sets, Relations and Functions|Domains and function behaviour
Limits, Continuity and Differentiability|Trigonometry|Standard trigonometric limits
Limits, Continuity and Differentiability|Sequences and Series|Series expansions
Application of Derivatives|Limits, Continuity and Differentiability|Derivative rules
Integral Calculus|Application of Derivatives|Integration is the reverse of differentiation
Integral Calculus|Limits, Continuity and Differentiability|Definite integrals are limits of sums
Differential Equations|Integral Calculus|Solving needs integration
Coordinate Geometry|Complex Numbers and Quadratic Equations|Conics and discriminants
Coordinate Geometry|Trigonometry|Angles between lines
Vector Algebra|Trigonometry|The dot product involves the angle
Vector Algebra|Coordinate Geometry|Position vectors
Vector Algebra|Matrices and Determinants|The scalar triple product is a determinant
Three Dimensional Geometry|Vector Algebra|Lines and planes are vector objects
Three Dimensional Geometry|Coordinate Geometry|Direction cosines extend 2-D ideas
Statistics and Probability|Permutations and Combinations|Counting outcomes
Statistics and Probability|Binomial Theorem|Binomial distribution
Statistics and Probability|Sets, Relations and Functions|Events are sets
Trigonometry|Sets, Relations and Functions|Functions and inverse functions
Mathematical Reasoning|Sets, Relations and Functions|Logic mirrors set operations`,
 ST_TXT:{nodata:"○ No data",weak:"⚠ Weak",dev:"◐ Developing",strong:"✔ Strong"},
 st:{gsel:null,gsub:"Physics",nowMin:60,sim:{},gen:{n:30,focus:"weak",fam:"unseen",ty:"all",skill:"accuracy",mix:"equal",seed:1},q:""},
 acts:[],sacts:[],_g:null,_d:null,_tw:null,
 /* ---------- small helpers ---------- */
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
 f0:v=>v==null||!isFinite(v)?"—":Math.round(v)+"",
 f1:v=>v==null||!isFinite(v)?"—":(Math.round(v*10)/10)+"",
 strip:h=>String(h==null?"":h).replace(/<[^>]*>/g," ").replace(/&[a-z]+;/g," ").replace(/\s+/g," ").trim(),
 reg(fn,sticky){const b=sticky?P6.acts:P6.sacts;b.push(fn);return(sticky?"P6.run(":"P6.srun(")+(b.length-1)+")"},
 run(i){try{P6.acts[i]&&P6.acts[i]()}catch(e){IC.logIssue("p6 action "+e.message);alert("That action could not run: "+e.message)}},
 srun(i){try{P6.sacts[i]&&P6.sacts[i]()}catch(e){IC.logIssue("p6 action "+e.message);alert("That action could not run: "+e.message)}},
 rng(seed){let a=seed|0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
 seedOf(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0},
 /* attempts honouring the user's "exclude interrupted mocks" setting */
 atts(){return IC.strictFilter(IC.all())},
 timed(L){return L.filter(N=>N.cond.kind=="full"||N.cond.kind=="part")},
 /* map any chapter label to an official syllabus chapter name, or null (never guessed silently) */
 canon(s,ch,tp){if(!ch||ch=="—")return null;const g=P6.graph();if((SYL[s]||[]).some(c=>c[0]==ch))return ch;if(g.names.has(ch))return ch;
  try{const m=sylMatch({s,ch,tp:tp||"",q:"",id:"x"});if(m&&m.ch&&g.names.has(m.ch))return m.ch}catch(e){}return null},
 /* ---------- dependency graph (inferred) ---------- */
 graph(){if(P6._g)return P6._g;const pre=new Map(),dep=new Map(),why=new Map(),bad=[],subj=new Map(),names=new Set(),order=[];
  P6.SUBJ.forEach(s=>(SYL[s]||[]).forEach(c=>{names.add(c[0]);subj.set(c[0],s);order.push(c[0])}));
  P6.EDGES.split("\n").forEach(l=>{const p=l.split("|").map(x=>x.trim());if(p.length<3)return;const[to,from,r]=p;if(!names.has(to)||!names.has(from)){bad.push(l);return}
   if(!pre.has(to))pre.set(to,[]);pre.get(to).push(from);if(!dep.has(from))dep.set(from,[]);dep.get(from).push(to);why.set(from+">"+to,r)});
  return P6._g={pre,dep,why,bad,subj,names,order}},
 anc(ch,depth){const g=P6.graph(),out=[],seen=new Set([ch]);let fr=[{c:ch,via:[]}];for(let d=1;d<=depth;d++){const nx=[];fr.forEach(({c,via})=>(g.pre.get(c)||[]).forEach(p=>{if(seen.has(p))return;seen.add(p);const o={c:p,d,via:[...via,c]};out.push(o);nx.push({c:p,via:o.via})}));fr=nx}return out},
 desc(ch){const g=P6.graph(),seen=new Set(),st=[ch];while(st.length){const c=st.pop();(g.dep.get(c)||[]).forEach(x=>{if(!seen.has(x)){seen.add(x);st.push(x)}})}return[...seen]},
 hasCycle(){const g=P6.graph(),col=new Map();const dfs=c=>{col.set(c,1);for(const p of g.pre.get(c)||[]){if(col.get(p)==1)return true;if(!col.get(p)&&dfs(p))return true}col.set(c,2);return false};for(const c of g.names)if(!col.get(c)&&dfs(c))return true;return false},
 /* ---------- unified chapter evidence (mock + recall + vault) ---------- */
 score(r){const m=r.mock,e=r.rec,ma=m.att>=IC.MIN.chapter?m.cor/m.att*100:null,ra=e.seen>=IC.MIN.chapter?e.ok/e.seen*100:null;let v=null,src="no usable data";
  if(ma!=null&&ra!=null){v=.65*ma+.35*ra;src="mock accuracy 65% + recall 35%"}else if(ma!=null){v=ma;src="mock accuracy only"}else if(ra!=null){v=ra;src="recall accuracy only"}
  const n=m.att+e.seen;return{v,ma,ra,n,src,lvl:IC.lvl(n,IC.MIN.chapter),st:v==null?"nodata":v<50?"weak":v<75?"dev":"strong"}},
 data(){const L=P6.atts();const key=[IC.hash(L.map(n=>n.key).join(";")),S.att.length,Object.keys(S.mem).length,Q.length,Object.keys(S.mv).length,(S.rt||[]).length,IC.pref("exclInt")].join("|");
  if(P6._d&&P6._d.k==key)return P6._d;
  const g=P6.graph(),C=new Map();g.order.forEach(n=>C.set(n,{ch:n,s:g.subj.get(n),mock:{n:0,att:0,cor:0,wrong:0,un:0,neg:0,lost:0,tms:[],famA:0,famC:0,newA:0,newC:0,per:[]},rec:{items:0,seen:0,ok:0,mast:0,stable:0,weak:0},vault:0}));
  let unmapped=0;
  L.forEach(N=>{const per={};N.Q.forEach(x=>{if(x.q.noans)return;const c=P6.canon(x.s,x.q.ch,x.q.tp);if(!c){unmapped++;return}const r=C.get(c).mock;r.n++;
    if(x.has){r.att++;r.tms.push(x.t);const p=per[c]=per[c]||{att:0,cor:0};p.att++;if(x.status=="correct"){r.cor++;p.cor++}else r.wrong++;
     if(x.familiar){r.famA++;if(x.status=="correct")r.famC++}else{r.newA++;if(x.status=="correct")r.newC++}}else r.un++;
    r.neg+=x.neg;r.lost+=x.max-x.marks});Object.keys(per).forEach(c=>C.get(c).mock.per.push({ts:N.a.ts,att:per[c].att,cor:per[c].cor}))});
  Q.forEach(q=>{if(q.gen)return;const m=mem(q.id);let c=P6.canon(q.s,q.ch,q.tp);if(!c){try{const sm=sylMatch(q);c=sm&&sm.ch}catch(e){}}if(!c||!C.has(c))return;const r=C.get(c).rec;r.items++;
   if(m.att){r.seen++;if(m.cor/m.att>=.5)r.ok++;else r.weak++;if((m.int||0)>=21)r.mast++;if((m.int||0)>=7)r.stable++}});
  Object.values(S.mv||{}).forEach(v=>{const sn=v.snap||{},c=P6.canon(sn.s,sn.ch,sn.tp);if(c&&C.has(c))C.get(c).vault+=v.fails||1});
  C.forEach(r=>{r.sc=P6.score(r);r.impact=P6.desc(r.ch).length});
  return P6._d={k:key,C,L,unmapped}},
 /* weak chapters whose cause may lie in a weak prerequisite; ranked by downstream impact */
 causes(ch){const D=P6.data(),g=P6.graph();return P6.anc(ch,2).map(o=>{const r=D.C.get(o.c),near=o.via[o.via.length-1];return{...o,r,sc:r.sc,why:o.d==1?(g.why.get(o.c+">"+ch)||""):("Indirect: "+o.c+" → "+near+" → "+ch+" ("+(g.why.get(o.c+">"+near)||"")+")")}})},
 foundations(){const D=P6.data(),out=[];D.C.forEach(r=>{if(r.sc.st!="weak"||r.sc.n<6)return;const cs=P6.causes(r.ch).filter(x=>x.sc.st=="weak");out.push({r,pri:(100-r.sc.v)*(1+r.impact/5),weakPre:cs,impact:r.impact})});return out.sort((a,b)=>b.pri-a.pri)},
 /* ---------- exam readiness (multi-factor, gated geometric mean; NOT a plain average) ---------- */
 RW:{unseen:.22,syl:.20,ret:.15,cov:.13,speed:.10,neg:.10,cons:.10},
 readiness(){const D=P6.data(),T=P6.timed(D.L),comps=[],add=(id,label,val,n,kind,mean,how)=>comps.push({id,label,val:val==null?null:P6.clamp(val,0,100),n,kind,mean,how});
  const items=T.flatMap(N=>N.Q.filter(x=>!x.q.noans&&x.has));
  const un=items.filter(x=>!x.familiar),unA=un.length>=10?un:null;
  add("unseen","Unseen-question accuracy",unA?IC.mean(unA.map(x=>x.status=="correct"?100:0)):(items.length>=10?IC.mean(items.map(x=>x.status=="correct"?100:0)):null),unA?unA.length:items.length,unA?"measured":"calculated","Accuracy on questions you had not seen in an earlier attempt — the best proxy for exam-day performance.",unA?"Correct ÷ attempted, using only answers to questions with no earlier attempt, across timed full/part mocks.":"Too few first-time questions, so all attempted answers in timed mocks are used (familiarity may inflate this).");
  let seenCh=0;D.C.forEach(r=>{if(r.mock.att+r.rec.seen>=IC.MIN.chapter)seenCh++});const anyData=D.C.size&&[...D.C.values()].some(r=>r.mock.att+r.rec.seen>0);
  add("cov","Chapter evidence coverage",anyData?seenCh/D.C.size*100:null,seenCh,"calculated","Share of syllabus chapters in which you have at least "+IC.MIN.chapter+" scored answers (mocks + recall).","Chapters with ≥"+IC.MIN.chapter+" answered questions ÷ all "+D.C.size+" syllabus chapters.");
  const rt=(S.rt||[]).slice(-6).flatMap(x=>x.items||[]);let rv=null,rn=0,rk="measured",rh="Result of your retention checks (last 6): share of previously mastered items recalled correctly.";
  if(rt.length>=10){rv=rt.filter(x=>x.ok).length/rt.length*100;rn=rt.length}else{let seen=0,st=0;D.C.forEach(r=>{seen+=r.rec.seen;st+=r.rec.stable});if(seen>=20){rv=st/seen*100;rn=seen;rk="estimated";rh="Fewer than 10 retention-check items exist, so the share of seen recall items now scheduled 7+ days apart (the app's own \"stable\" level) is used as a proxy. Run a retention check for a measured value."}}
  add("ret","Retention",rv,rn,rk,"How well recalled material is still remembered after delays.",rh);
  const ts=items.map(x=>x.t).filter(t=>t>0),med=IC.median(ts),allow=T.length?IC.median(T.map(N=>N.a.alloc/Math.max(1,N.nq))):null;
  add("speed","Speed vs allowed pace",ts.length>=10&&med>0&&allow?Math.min(100,allow/med*100):null,ts.length,"calculated","Allowed time per question ÷ your median time on answered questions (100 = at or under pace).","Median of time spent on answered questions compared with paper duration ÷ number of questions.");
  const gain=IC.sum(T.flatMap(N=>N.Q.map(x=>x.marks>0?x.marks:0))),neg=IC.sum(T.flatMap(N=>N.Q.map(x=>x.neg)));
  add("neg","Negative-marking control",items.length>=20&&gain>0?100*(1-neg/gain):null,items.length,"calculated","How little of your earned marks is given back as negative marks.","100 × (1 − negative marks ÷ marks earned), over timed mocks. Needs ≥20 answered questions so skipping everything cannot score 100.");
  const sc=T.slice(-5).map(N=>N.a.max?N.a.score/N.a.max*100:0),m5=IC.mean(sc),sd5=IC.sd(sc);
  add("cons","Mock consistency",sc.length>=3&&m5>0?100*(1-Math.min(1,2*sd5/m5)):null,sc.length,"calculated","How stable your score is across recent timed mocks.","100 × (1 − 2 × coefficient of variation) over the last up-to-5 timed mocks; needs ≥3 mocks.");
  let sylOk=0;D.C.forEach(r=>{if(r.rec.items>0&&r.rec.seen/r.rec.items>=.6)sylOk++});
  add("syl","Syllabus completion",Q.some(q=>!q.gen)?sylOk/D.C.size*100:null,sylOk,"calculated","Share of syllabus chapters where you have worked through ≥60% of your own question bank.","Chapters with ≥60% of bank questions attempted ÷ all "+D.C.size+" syllabus chapters. Measures your bank, not the official paper.");
  const av=comps.filter(c=>c.val!=null);let overall=null,lim=null;
  if(av.length>=4){const W=IC.sum(av.map(c=>P6.RW[c.id]));overall=Math.exp(IC.sum(av.map(c=>P6.RW[c.id]*Math.log(Math.max(1,c.val))))/W);lim=av.slice().sort((a,b)=>a.val-b.val)[0]}
  /* per-subject view */
  const subj=P6.SUBJ.map(s=>{const it=items.filter(x=>x.s==s),parts=[];const u=it.filter(x=>!x.familiar);
   if((u.length>=5?u:it).length>=5){const z=u.length>=5?u:it;parts.push({l:"accuracy",v:IC.mean(z.map(x=>x.status=="correct"?100:0)),n:z.length})}
   const ch=[...D.C.values()].filter(r=>r.s==s),cv=ch.filter(r=>r.sc.v!=null);if(ch.length&&cv.length)parts.push({l:"chapter strength",v:IC.mean(cv.map(r=>r.sc.v)),n:cv.length});
   if(ch.length&&ch.some(r=>r.mock.att+r.rec.seen>0))parts.push({l:"coverage",v:ch.filter(r=>r.mock.att+r.rec.seen>=IC.MIN.chapter).length/ch.length*100,n:ch.length});
   const g2=IC.sum(T.flatMap(N=>N.Q.filter(x=>x.s==s).map(x=>x.marks>0?x.marks:0))),n2=IC.sum(T.flatMap(N=>N.Q.filter(x=>x.s==s).map(x=>x.neg)));if(it.length>=10&&g2>0)parts.push({l:"negative-marking control",v:100*(1-n2/g2),n:it.length});
   const v=parts.length>=3?Math.exp(IC.mean(parts.map(p=>Math.log(Math.max(1,P6.clamp(p.v,0,100)))))):null;return{s,v,parts,low:parts.length?parts.slice().sort((a,b)=>a.v-b.v)[0]:null}});
  return{comps,avail:av.length,overall,lim,subj,nT:T.length,key:D.k}},
 /* ---------- digital twin: statistical profile + seeded bootstrap simulation ---------- */
 twinProfile(){const D=P6.data(),T=P6.timed(D.L);if(T.length<2)return{ok:false,n:T.length,why:"The twin needs at least 2 timed full or part mocks; you have "+T.length+". Practice sessions and retests are never mixed in."};
  const subj=P6.SUBJ.map(s=>{const it=T.flatMap(N=>N.Q.filter(x=>x.s==s&&!x.q.noans)),a=it.filter(x=>x.has),cor=a.filter(x=>x.status=="correct"),mins=IC.sum(a.map(x=>x.t))/6e4;
   const band=[0,1,2].map(b=>{const z=a.filter(x=>x.band==b);return{n:z.length,acc:z.length>=5?z.filter(x=>x.status=="correct").length/z.length*100:null}});
   return{s,n:it.length,att:a.length,acc:a.length?cor.length/a.length*100:null,rate:it.length?a.length/it.length*100:null,med:IC.median(a.map(x=>x.t).filter(t=>t>0)),neg:IC.sum(it.map(x=>x.neg)),mpm:mins>0?IC.sum(a.map(x=>x.marks))/mins:null,band}});
  return{ok:true,n:T.length,subj,qn:IC.sum(T.map(N=>N.Q.length)),T}},
 STRATS:[{id:"base",name:"Your pattern (baseline)",cap:0,minT:0,note:"Resamples your own recorded results, in paper order, under the paper's time limit."},
  {id:"cap4",name:"Hard cap: abandon any question at 4 min",cap:240e3,minT:0,note:"Any question that took longer than 4 min is dropped (scores 0, time stops at 4 min) — including ones you eventually got right."},
  {id:"cap3",name:"Hard cap: abandon any question at 3 min",cap:180e3,minT:0,note:"Same rule at 3 min."},
  {id:"noguess",name:"No answers committed in under 20 s",cap:0,minT:20e3,note:"Answers you gave in under 20 s are treated as skipped — lucky correct ones are lost too."}],
 simulate(runs){const tp=P6.twinProfile();if(!tp.ok)return tp;runs=runs||2000;const T=tp.T,last=T[T.length-1],d=last.d;
  const key=["tw",IC.hash(T.map(N=>N.key).join(";")),runs].join("|");if(P6._tw&&P6._tw.k==key)return P6._tw.v;
  const pool={};T.forEach(N=>N.Q.forEach(x=>{if(x.q.noans)return;const k=x.s+"|"+(x.ty=="num"?"num":"mcq");(pool[k]=pool[k]||[]).push({st:x.status,t:x.t||0,has:x.has});}));
  const struct=last.Q.filter(x=>!x.q.noans),alloc=last.a.alloc,rg=P6.rng(P6.seedOf(key));
  const mk=q=>d.marks[q.ty=="num"?"num":"mcq"];
  const one=S0=>{let clk=0,sc=0;for(const q of struct){const k=q.s+"|"+(q.ty=="num"?"num":"mcq"),pl=pool[k]&&pool[k].length>=5?pool[k]:(pool[q.s+"|mcq"]||[]).concat(pool[q.s+"|num"]||[]);if(!pl||!pl.length)continue;
    const p=pl[Math.floor(rg()*pl.length)];let t=p.t,st=p.st;
    if(S0.cap&&t>S0.cap){t=S0.cap;st="unattempted"}
    if(S0.minT&&p.has&&t<S0.minT)st="unattempted";
    if(clk+t>alloc)break;clk+=t;const m=mk(q);sc+=st=="correct"?m[0]:st=="wrong"?m[1]:0}return sc};
  const res=P6.STRATS.map(S0=>{const r=[];for(let i=0;i<runs;i++)r.push(one(S0));r.sort((a,b)=>a-b);return{...S0,p10:IC.quant(r,.1),p50:IC.quant(r,.5),p90:IC.quant(r,.9),mean:IC.mean(r)}});
  const v={ok:true,res,runs,n:T.length,max:last.a.max,lvl:IC.lvl(T.length,2)=="insufficient"?"low":T.length>=5?"moderate":"low"};P6._tw={k:key,v};return v},
 /* ---------- adaptive mock generator (assembles tests from questions you already hold; invents nothing) ---------- */
 pool(){const fam=new Set();S.mt.forEach(a=>{const d=mtGet(a.tid);if(!d)return;Object.keys(a.qs||{}).forEach(n=>{const r=a.qs[n];if(!r||!r.vis)return;const q=d.questions.find(z=>String(z.n)==String(n));if(q)fam.add(q.root+":"+q.on)})});
  const out=[];mtAll().filter(d=>!d.derived).forEach(d=>d.questions.forEach(q=>{if(q.noans||q.bonus||q.a==null||q.a==="")return;out.push({tid:d.id,n:q.n,s:q.s,ty:q.ty=="num"?"num":"mcq",ch:P6.canon(q.s,q.ch,q.tp),rawCh:q.ch||"—",tp:q.tp||"—",df:(()=>{try{return qdf(q)}catch(e){return null}})(),fam:fam.has(q.root+":"+q.on),paper:d.name,key:d.id+":"+q.n})}));return out},
 genBuild(cfg){const D=P6.data(),pl=P6.pool(),notes=[];cfg=cfg||P6.st.gen;let cand=pl.filter(p=>cfg.ty=="all"||p.ty==cfg.ty);
  if(cfg.fam=="unseen"){const u=cand.filter(p=>!p.fam);if(u.length>=Math.min(cfg.n,cand.length*.5)||u.length>=cfg.n)cand=u;else{notes.push("Only "+u.length+" never-attempted questions exist, so familiar ones fill the rest (shown separately below).")}}
  else if(cfg.fam=="familiar")cand=cand.filter(p=>p.fam);
  const rg=P6.rng(P6.seedOf(["gen",cfg.n,cfg.focus,cfg.fam,cfg.ty,cfg.mix,cfg.seed,pl.length].join("|")));
  const weight=p=>{const r=p.ch&&D.C.get(p.ch),v=r&&r.sc.v!=null?r.sc.v:null;const w=v==null?.5:(100-v)/100;
   const fw=cfg.focus=="weak"?.15+w*1.7:cfg.focus=="strong"?.15+(1-w)*1.7:1;return(fw+(cfg.fam!="familiar"&&!p.fam?.15:0))*(p.fam&&cfg.fam=="unseen"?.25:1)};
  const subjOf=cfg.mix=="weakest"?(()=>{const rd=P6.readiness().subj,v=rd.map(x=>x.v==null?60:x.v),inv=v.map(x=>101-x),sm=IC.sum(inv);return P6.SUBJ.map((s,i)=>Math.round(cfg.n*inv[i]/sm))})():P6.SUBJ.map(()=>Math.round(cfg.n/3));
  const pick=[],used=new Set();let diff=cfg.n-IC.sum(subjOf);subjOf[0]+=diff;
  P6.SUBJ.forEach((s,i)=>{let need=subjOf[i];const sc=cand.filter(p=>p.s==s&&!used.has(p.key));
   while(need>0&&sc.length){const ws=sc.map(p2=>weight(p2)),tot=IC.sum(ws);let r=rg()*tot,j=0;for(;j<sc.length-1;j++){r-=ws[j];if(r<=0)break}const p=sc.splice(j,1)[0];used.add(p.key);pick.push(p);need--}
   if(need>0)notes.push(s+": only "+(subjOf[i]-need)+" matching question"+(subjOf[i]-need==1?"":"s")+" available (wanted "+subjOf[i]+").")});
  /* top up from other familiarity if short */
  if(pick.length<cfg.n&&cfg.fam=="unseen"){const rest=pl.filter(p=>(cfg.ty=="all"||p.ty==cfg.ty)&&!used.has(p.key)&&p.fam);while(pick.length<cfg.n&&rest.length){const j=Math.floor(rg()*rest.length);const p=rest.splice(j,1)[0];used.add(p.key);pick.push(p)}}
  pick.sort((a,b)=>P6.SUBJ.indexOf(a.s)-P6.SUBJ.indexOf(b.s)||(a.ty==b.ty?0:a.ty=="mcq"?-1:1));
  const ok=pick.filter(p=>{const d=mtGet(p.tid),q=d&&d.questions.find(z=>z.n==p.n);return q&&q.a!=null&&q.a!==""});
  const chs={};ok.forEach(p=>{const k=p.ch||"(unmapped chapter)";const o=chs[k]=chs[k]||{ch:k,n:0,fam:0,sc:p.ch&&D.C.get(p.ch)?D.C.get(p.ch).sc:null};o.n++;if(p.fam)o.fam++});
  const per=cfg.skill=="speed"?1.9:cfg.skill=="pressure"?1.55:2.4,mins=Math.max(10,Math.round(ok.length*per));
  return{picks:ok,dropped:pick.length-ok.length,chs:Object.values(chs).sort((a,b)=>b.n-a.n),notes,mins,poolN:pl.length,famN:ok.filter(p=>p.fam).length,sub:P6.SUBJ.map(s=>ok.filter(p=>p.s==s).length),mcq:ok.filter(p=>p.ty=="mcq").length,num:ok.filter(p=>p.ty=="num").length}},
 genCreate(){const b=P6.genBuild();if(!b.picks.length)return alert("No question matches these settings. Import a paper in Exam Arena or relax the filters.");const cfg={...P6.st.gen},F={weak:"Weak-chapter focus",balanced:"Balanced",strong:"Strength maintenance"}[cfg.focus];
  const name="Adaptive · "+F+" · "+b.picks.length+"Q · "+day();mtMkRetest(name,b.picks.map(p=>[p.tid,p.n]),{shuf:false});
  const e=S.mtl[S.mtl.length-1];if(e&&e.name==name){e.dur=b.mins;e.adaptive={ver:P6.VER,cfg,ts:Date.now(),src:"assembled from papers already in the app; not newly written; not an official paper"};delete MTC[e.id];save()}},
 /* ---------- "what should I study now?" (single local recommendation) ---------- */
 now(min){min=min||P6.st.nowMin;const out=[],D=P6.data(),c=counts(),L=P6.atts();
  if(mtResume())out.push({sc:100,est:5,ic:"⏱",t:"Resume your exam in progress",why:"An unfinished exam is saved; finishing it keeps your analysis complete.",kind:"measured",act:()=>mtContinue()});
  const due=c.due+c.mis;if(due>0)out.push({sc:60+Math.min(30,due/3),est:Math.min(45,Math.max(5,Math.round(due*.5))),ic:"🧠",t:"Clear "+due+" recall item"+(due==1?"":"s")+(c.mis?" ("+c.mis+" previously mistaken)":""),why:"Spaced-repetition items scheduled for today. Reviewing on time protects retention at the lowest cost.",kind:"measured",act:()=>start("due",Q.filter(q=>["Due","Weak"].includes(stat(q.id))))});
  const rts=S.mtl.filter(e=>e.parent&&!S.mt.some(a=>a.tid==e.id));if(rts.length){const e=rts[rts.length-1],d=mtGet(e.id);out.push({sc:55,est:Math.max(10,e.dur||30),ic:"↻",t:"Take pending retest: "+(d?d.name:e.name),why:"A retest you created is still unattempted; correction is only confirmed once you answer it.",kind:"measured",act:()=>{EAT="retest";go("mt")}})}
  const f=P6.foundations()[0];if(f)out.push({sc:50+Math.min(15,f.impact),est:25,ic:"🕸",t:"Revise "+f.r.ch+" ("+f.r.s+")",why:"Scored "+P6.f0(f.r.sc.v)+"% ("+f.r.sc.src+", n="+f.r.sc.n+") and "+f.impact+" later chapter"+(f.impact==1?"":"s")+" build on it."+(f.weakPre.length?" Weak prerequisite also found: "+f.weakPre[0].c+".":""),kind:"inferred",act:()=>{const l=Q.filter(q=>q.s==f.r.s&&(q.ch==f.r.ch||((()=>{try{return sylMatch(q)}catch(e){return null}})()||{}).ch==f.r.ch));l.length?start("chapter",l):P6.openGraph(f.r.ch)}});
  const last=L.length?L[L.length-1].a.ts:null,age=last?Math.floor((Date.now()-last)/DAY):null,dl=Math.floor((new Date(S.set.date+"T00:00:00")-Date.now())/DAY);
  if(!mtResume()&&(age==null||age>=7))out.push({sc:dl<=45?58:44,est:190,ic:"🏁",t:"Take a full timed mock",why:(age==null?"You have no recorded mock yet.":"Your last mock was "+age+" days ago.")+(dl>0?" Exam in "+dl+" days.":""),kind:"measured",act:()=>{EAT="avail";go("mt")}});
  if(!out.length)out.push({sc:10,est:15,ic:"🗂",t:"Review a flashcard set",why:"Nothing is due and no weakness is flagged. Light flashcard revision keeps recall warm.",kind:"measured",act:()=>go("cards")});
  const fit=out.filter(o=>o.est<=min),rest=out.filter(o=>o.est>min);return{list:[...fit.sort((a,b)=>b.sc-a.sc),...rest.sort((a,b)=>a.est-b.est)],fitN:fit.length,min}},
 openGraph(ch){P6.st.gsel=ch;const s=P6.graph().subj.get(ch);if(s)P6.st.gsub=s;go("p6graph")},
 practiceCh(r){const l=Q.filter(q=>q.s==r.s&&(q.ch==r.ch||((()=>{try{return sylMatch(q)}catch(e){return null}})()||{}).ch==r.ch));if(l.length)start("chapter",l);else alert("No questions for “"+r.ch+"” in your bank yet.")},
 /* ---------- search + predefined analysis questions + commands ---------- */
 cmds(){return[
  {t:"Start equation recall",k:"start equation recall session morning afternoon night practice train",ic:"🧠",f:()=>{const d=sessData(hd()),x=d.find(y=>!y.done)||d[0];(new Function(x.act))()}},
  {t:"Start a mock",k:"start mock exam test jee arena paper",ic:"🏁",f:()=>{EAT="avail";go("mt")}},
  {t:"Retest wrong questions",k:"retest wrong mistakes unattempted again",ic:"↻",f:()=>{EAT="retest";go("mt")}},
  {t:"Open the last exam report",k:"last exam report analysis result mock",ic:"📊",f:()=>{const a=S.mt.slice().sort((x,y)=>x.ts-y.ts).pop();if(!a)return alert("No completed mock yet.");MTA=a.id;MTAT="ov";go("mta")}},
  {t:"Show today's mission (what to study now)",k:"today mission study now plan next what should",ic:"🎯",f:()=>go("p6now")},
  {t:"Find recurring mistakes",k:"recurring repeated mistakes errors find",ic:"🔁",f:()=>{P6.st.q="recurring mistakes";go("p6s")}},
  {t:"Resume exam in progress",k:"resume continue exam",ic:"⏱",f:()=>{if(!mtResume())return alert("No exam is in progress.");mtContinue()}},
  {t:"Exam readiness",k:"readiness ready prepared score",ic:"🛡",f:()=>go("p6ready")},
  {t:"Digital twin",k:"twin simulate strategy profile",ic:"🧬",f:()=>go("p6twin")},
  {t:"Knowledge graph",k:"graph prerequisite dependency chapters connected",ic:"🕸",f:()=>go("p6graph")},
  {t:"Adaptive mock generator",k:"generate adaptive custom test builder weak",ic:"🧪",f:()=>go("p6gen")},
  {t:"Weakness radar",k:"weakness radar focus",ic:"📡",f:()=>go("radar")},
  {t:"Study planner",k:"study planner plan deadline",ic:"🗺",f:()=>go("planner")},
  {t:"Backup & restore",k:"backup restore save export",ic:"💾",f:()=>go("backup")},
  {t:"Settings",k:"settings theme options",ic:"⚙",f:()=>go("settings")}]},
 ask(q){const s=q.toLowerCase(),L=P6.atts(),D=P6.data();
  const sj=/phys/.test(s)?"Physics":/chem/.test(s)?"Chemistry":/math|maths/.test(s)?"Mathematics":null;
  if(/(why|where|how).*(los|lost|lose|losing).*(mark)/.test(s)||/lost marks|losing marks/.test(s)){
   const it=L.flatMap(N=>N.Q.filter(x=>!x.q.noans&&(!sj||x.s==sj)));if(it.length<IC.MIN.acc)return{title:"Why am I losing marks"+(sj?" in "+sj:"")+"?",kind:"calculated",n:it.length,lines:["Insufficient data: need at least "+IC.MIN.acc+" scored questions."],rows:[]};
   const wr=it.filter(x=>x.status=="wrong"),un=it.filter(x=>x.status=="unattempted"),w1=IC.sum(wr.map(x=>x.max-x.marks)),neg=IC.sum(wr.map(x=>x.neg)),u1=IC.sum(un.map(x=>x.max)),tot=w1+u1;
   const byCh={};it.forEach(x=>{if(x.status=="correct")return;const k=x.s+" · "+(x.q.ch||"(no chapter)");byCh[k]=(byCh[k]||0)+(x.max-x.marks)});const top=Object.entries(byCh).sort((a,b)=>b[1]-a[1]).slice(0,5);
   return{title:"Why am I losing marks"+(sj?" in "+sj:"")+"?",kind:"calculated",n:it.length,lines:["Total marks not gained across "+L.length+" attempt(s): <b>"+P6.f0(tot)+"</b>.","Wrong answers cost <b>"+P6.f0(w1)+"</b> (of which <b>"+P6.f0(neg)+"</b> is negative marking); unattempted questions cost <b>"+P6.f0(u1)+"</b>.","Largest single source: "+(w1>=u1?"wrong answers":"questions left unattempted")+" — but this says <i>where</i> marks went, not why you chose to skip or err."],rows:top.map(([k,v])=>({t:k,s:P6.f0(v)+" marks not gained"}))}}
  if(/recurr|repeat/.test(s)){let R=[];try{R=IC.err.records()}catch(e){}R=R.filter(r=>r.recurring&&(!sj||r.s==sj));
   const w=/calc/.test(s)?"calc":/sign/.test(s)?"sign":/unit/.test(s)?"unit":/concept/.test(s)?"concept":/formula/.test(s)?"formula":/read/.test(s)?"read":null;
   if(w)R=R.filter(r=>r.cat6&&((r.cat6.cat||"")+" "+(r.cat6.sub||"")).toLowerCase().includes(w));
   return{title:"Recurring mistakes"+(w?" — "+w:"")+(sj?" in "+sj:""),kind:"inferred",n:R.length,lines:[R.length?R.length+" question"+(R.length==1?"":"s")+" missed in 2 or more attempts. Categories are rule-based guesses unless you confirmed them.":"None found"+(w?" for this category":"")+". A mistake counts as recurring after being wrong in at least two attempts."],rows:R.slice(0,12).map(r=>({t:r.s+" · "+r.ch+" · "+r.tp,s:"wrong "+r.wrongN+"× · "+(r.cat6?r.cat6.cat+(r.cat6.sub?" / "+r.cat6.sub:""):"unclassified")+(r.confirmed?" (you confirmed)":" (probable)"),a:()=>go("vault")}))}}
  if(/improv|progress|better|gain/.test(s)){const rows=[];D.C.forEach(r=>{if(sj&&r.s!=sj)return;const pts=r.mock.per.filter(p=>p.att>=2).map(p=>p.cor/p.att*100);if(pts.length<2)return;const sl=IC.slope(pts);if(sl&&sl.slope>0)rows.push({r,d:pts[pts.length-1]-pts[0],n:pts.length,sl:sl.slope})});rows.sort((a,b)=>b.d-a.d);
   return{title:"Which chapters improved?",kind:"calculated",n:rows.length,lines:[rows.length?"Chapters whose mock accuracy rose between your first and latest appearances (≥2 attempts with ≥2 answers each). The app does not yet record which revision caused this, so “after revision” cannot be confirmed.":"No chapter has two comparable attempts yet."],rows:rows.slice(0,10).map(o=>({t:o.r.ch+" ("+o.r.s+")",s:"+"+P6.f0(o.d)+" points over "+o.n+" attempts",a:()=>P6.openGraph(o.r.ch)}))}}
  if(/weak|worst|struggl/.test(s)){const rows=[...D.C.values()].filter(r=>r.sc.v!=null&&(!sj||r.s==sj)).sort((a,b)=>a.sc.v-b.sc.v).slice(0,8);return{title:"Weakest chapters"+(sj?" in "+sj:""),kind:"calculated",n:rows.length,lines:[rows.length?"Lowest blended score (mock 65% + recall 35%, ≥"+IC.MIN.chapter+" answers).":"No chapter has enough answers yet."],rows:rows.map(r=>({t:r.ch+" ("+r.s+")",s:P6.f0(r.sc.v)+"% · n="+r.sc.n+" · "+P6.ST_TXT[r.sc.st],a:()=>P6.openGraph(r.ch)}))}}
  if(/slow|time sink|time/.test(s)){const rows=[...D.C.values()].filter(r=>r.mock.att>=3&&(!sj||r.s==sj)).map(r=>({r,med:IC.median(r.mock.tms),tot:IC.sum(r.mock.tms)})).sort((a,b)=>b.tot-a.tot).slice(0,8);return{title:"Where time goes"+(sj?" in "+sj:""),kind:"measured",n:rows.length,lines:[rows.length?"Chapters ranked by total time spent on answered questions.":"Not enough timed answers yet."],rows:rows.map(o=>({t:o.r.ch+" ("+o.r.s+")",s:(o.tot/6e4).toFixed(0)+" min total · median "+IC.fmtMs(o.med)+" per answer · accuracy "+P6.f0(o.r.mock.cor/o.r.mock.att*100)+"%",a:()=>P6.openGraph(o.r.ch)}))}}
  return null},
 search(q){q=(q||"").trim();const s=q.toLowerCase(),words=s.split(/\s+/).filter(Boolean),hit=t=>words.every(w=>t.includes(w)),G=[];if(!q)return{groups:[],answer:null};
  const ans=P6.ask(q);const cm=P6.cmds().filter(c=>hit((c.t+" "+c.k).toLowerCase())).slice(0,5);if(cm.length)G.push({g:"Quick actions",items:cm.map(c=>({ic:c.ic,t:c.t,s:"command",a:c.f}))});
  const g=P6.graph(),D=P6.data(),ch=[];g.order.forEach(n=>{const subs=((SYL[g.subj.get(n)]||[]).find(c=>c[0]==n)||[0,[]])[1];const txt=(n+" "+subs.join(" ")).toLowerCase();if(hit(txt)){const r=D.C.get(n);ch.push({ic:"▦",t:n,s:g.subj.get(n)+" · "+P6.ST_TXT[r.sc.st]+(r.sc.v!=null?" "+P6.f0(r.sc.v)+"%":"")+" · opens graph",a:()=>P6.openGraph(n)})}});if(ch.length)G.push({g:"Chapters",items:ch.slice(0,6)});
  const qs=[];for(const x of Q){if(x.gen)continue;const tx=(x.id+" "+(x.ch||"")+" "+(x.tp||"")+" "+P6.strip(x.q)+" "+(x.sum||"")).toLowerCase();if(hit(tx)){qs.push({ic:"❓",t:P6.strip(x.q).slice(0,110)||x.id,s:x.s+" · "+x.ch+" · "+stat(x.id),a:()=>start("search",[x])});if(qs.length>=8)break}}if(qs.length)G.push({g:"Questions",items:qs});
  let cd=[];try{cd=cardsAll().filter(c=>hit((c.q+" "+c.a+" "+c.ch+" "+(c.tags||[]).join(" ")).toLowerCase())).slice(0,6)}catch(e){}if(cd.length)G.push({g:"Formulas & flashcards",items:cd.map(c=>({ic:"🗂",t:P6.strip(c.q).slice(0,100),s:c.s+" · "+c.ch+" → "+P6.strip(c.a).slice(0,40),a:()=>{try{CF.lib="all";CF.sub="all";CF.tag="";CF.star=false;CF.vf="all";CF.q=q}catch(e){}go("cards")}}))});
  const mv=Object.entries(S.mv||{}).filter(([id,v])=>{const sn=v.snap||{};return hit((id+" "+(sn.ch||"")+" "+(sn.tp||"")+" "+P6.strip(sn.q)+" "+(v.cat||"")+" "+(v.note||"")).toLowerCase())}).slice(0,6);if(mv.length)G.push({g:"Mistakes",items:mv.map(([id,v])=>({ic:"🔒",t:P6.strip((v.snap||{}).q||id).slice(0,100),s:((v.snap||{}).s||"")+" · "+((v.snap||{}).ch||"")+" · failed "+(v.fails||1)+"×",a:()=>go("vault")}))});
  const mk=mtAll().filter(d=>hit((d.name+" "+(d.date||"")+" "+(d.exam||"")+" "+(d.shift||"")).toLowerCase())).slice(0,5);if(mk.length)G.push({g:"Mocks",items:mk.map(d=>({ic:"📝",t:d.name,s:(d.derived?"retest":"paper")+" · "+d.questions.length+" questions",a:()=>{EAT=d.derived?"retest":"avail";go("mt")}}))});
  const rp=S.mt.filter(a=>hit((a.name+" "+new Date(a.ts).toLocaleDateString()+" "+a.score+" report analysis").toLowerCase())).slice(-5).reverse();if(rp.length)G.push({g:"Reports",items:rp.map(a=>({ic:"📊",t:"Report: "+a.name,s:new Date(a.ts).toLocaleDateString()+" · "+a.score+"/"+a.max,a:()=>{MTA=a.id;MTAT="ov";go("mta")}}))});
  const rc=(IC.store().rec||[]).filter(r=>hit(JSON.stringify(r).toLowerCase())).slice(0,4);if(rc.length)G.push({g:"Recommendations",items:rc.map(r=>({ic:"💡",t:P6.strip(r.txt||r.text||r.title||r.id).slice(0,100),s:"recommendation",a:()=>go("ana")}))});
  return{groups:G,answer:ans}}
};
