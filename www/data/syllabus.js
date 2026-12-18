/* data/syllabus.js — JEE Main syllabus map (maintainable: edit chapters/topics/keywords here).
   Structure: [chapter, [subtopics], [extra keywords used to match your question bank]]
   Based on the NTA JEE Main syllabus layout; if NTA revises it, update this file only. */
const SYL_VER="NTA structure, reviewed 2026-11";
const SYL={
Physics:[
["Units and Measurements",["SI units & dimensions","Dimensional analysis","Significant figures","Errors in measurement","Least count, vernier & screw gauge"],["dimension","units","error","measurement"]],
["Kinematics",["Motion in a straight line","Equations of motion","Relative velocity","Projectile motion","Uniform circular motion","Graphs of motion"],["kinematic","projectile","motion in a plane"]],
["Laws of Motion",["Newton's laws","Free-body diagrams","Friction","Inclined plane & connected bodies","Circular motion dynamics","Pseudo forces"],["newton","friction","force"]],
["Work, Energy and Power",["Work-energy theorem","Conservative forces & potential energy","Power","Elastic & inelastic collisions","Vertical circle"],["work","energy","power","collision"]],
["Rotational Motion",["Centre of mass","Torque & angular momentum","Moment of inertia","Parallel & perpendicular axis theorems","Rolling motion","Equilibrium of rigid bodies"],["rotation","inertia","torque","angular momentum","rolling"]],
["Gravitation",["Universal law of gravitation","Gravitational field & potential","Acceleration due to gravity","Orbital & escape velocity","Kepler's laws","Satellites"],["gravit","orbital","satellite","kepler"]],
["Properties of Solids and Liquids",["Elasticity & Hooke's law","Young's, bulk & shear modulus","Pressure & Pascal's law","Viscosity & Stokes' law","Surface tension & capillarity","Bernoulli's theorem","Thermal expansion","Calorimetry & heat transfer"],["elastic","fluid","viscos","surface tension","bernoulli","calorimetry","heat transfer","thermal properties"]],
["Thermodynamics",["Thermal equilibrium & zeroth law","First law","Isothermal, adiabatic, isobaric, isochoric processes","Second law & entropy","Carnot engine & refrigerator"],["thermodynamic","carnot","heat engine"]],
["Kinetic Theory of Gases",["Ideal gas equation","Degrees of freedom & equipartition","Specific heats","Mean free path","RMS speed"],["kinetic theory","gas laws"]],
["Oscillations and Waves",["Simple harmonic motion","Spring-mass & pendulum","Energy in SHM","Wave motion","Superposition & standing waves","Beats","Doppler effect","Sound waves & organ pipes"],["oscillation","shm","wave","sound","doppler"]],
["Electrostatics",["Coulomb's law","Electric field & potential","Gauss's law","Electric dipole","Capacitors & dielectrics","Combination of capacitors"],["electrostatic","capacit","coulomb","electric field","gauss"]],
["Current Electricity",["Ohm's law & resistivity","Kirchhoff's laws","Cells, EMF & internal resistance","Wheatstone & meter bridge","Potentiometer","Heating effect of current"],["current electric","circuit","resist","kirchhoff"]],
["Magnetic Effects of Current and Magnetism",["Biot-Savart law","Ampere's law","Force on moving charge","Force between currents","Torque on a loop & galvanometer","Magnetic properties of materials","Earth's magnetism"],["magnet","biot","ampere","cyclotron"]],
["Electromagnetic Induction and Alternating Currents",["Faraday's & Lenz's laws","Motional EMF","Self & mutual inductance","AC circuits (LCR)","Resonance & power factor","Transformer"],["induction","alternating","lcr","transformer","inductance"]],
["Electromagnetic Waves",["Displacement current","EM spectrum","Properties of EM waves"],["em wave","electromagnetic wave"]],
["Optics",["Reflection & mirrors","Refraction & lenses","Total internal reflection & prism","Optical instruments","Interference (YDSE)","Diffraction","Polarisation"],["optic","lens","mirror","interference","diffraction","ydse","polaris","ray optics","wave optics"]],
["Dual Nature of Matter and Radiation",["Photoelectric effect","Einstein's equation","de Broglie wavelength","Davisson-Germer experiment"],["photoelectric","de broglie","dual nature"]],
["Atoms and Nuclei",["Bohr model","Hydrogen spectrum","Nuclear binding energy","Radioactivity & decay law","Fission & fusion"],["atom","nucle","radioactiv","bohr"]],
["Electronic Devices",["Semiconductors","p-n junction & diode","Zener diode & rectifier","Transistor","Logic gates"],["semiconductor","diode","transistor","logic gate"]],
["Experimental Skills",["Vernier callipers & screw gauge","Simple pendulum","Young's modulus experiment","Specific heat & viscosity experiments","Ohm's law & metre bridge experiments","Optics experiments"],["experimental","practical"]]],
Chemistry:[
["Some Basic Concepts of Chemistry",["Mole concept","Stoichiometry","Laws of chemical combination","Concentration terms","Empirical & molecular formula"],["mole","stoichiometr","basic concepts"]],
["Atomic Structure",["Bohr model & hydrogen spectrum","Quantum numbers","Orbitals & shapes","Aufbau, Pauli, Hund","de Broglie & Heisenberg"],["atomic structure","quantum"]],
["Chemical Bonding and Molecular Structure",["Ionic & covalent bonding","VSEPR & shapes","Hybridisation","Molecular orbital theory","Hydrogen bonding","Dipole moment"],["bonding","molecular structure","vsepr","hybridi"]],
["Chemical Thermodynamics",["First law & enthalpy","Hess's law","Entropy & Gibbs energy","Spontaneity","Bond enthalpy"],["thermochem","enthalpy","gibbs"]],
["Solutions",["Concentration & Raoult's law","Colligative properties","Ideal & non-ideal solutions","Van't Hoff factor"],["solution","colligative","raoult"]],
["Equilibrium",["Law of mass action & Kc, Kp","Le Chatelier's principle","Ionic equilibrium & pH","Buffer & solubility product","Acids & bases"],["equilibri","ionic equilibrium","buffer","ph "]],
["Redox Reactions and Electrochemistry",["Oxidation number & balancing","Galvanic cells & EMF","Nernst equation","Electrolysis & Faraday's laws","Conductance & Kohlrausch's law"],["redox","electrochem","nernst"]],
["Chemical Kinetics",["Rate law & order","Integrated rate equations","Half-life","Arrhenius equation","Collision theory"],["kinetic","rate of reaction","arrhenius"]],
["Classification of Elements and Periodicity",["Periodic table trends","Ionisation enthalpy","Electron gain enthalpy","Electronegativity","Atomic & ionic radii"],["periodic","classification of elements"]],
["p-Block Elements",["Group 13 & 14","Group 15 (N, P)","Group 16 (O, S)","Group 17 halogens","Group 18 noble gases","Oxoacids & oxides"],["p-block","p block","group 1"]],
["d- and f-Block Elements",["Electronic configuration & properties","Oxidation states & colour","KMnO4 & K2Cr2O7","Lanthanoids & actinoids"],["d-block","f-block","d block","transition","lanthan"]],
["Coordination Compounds",["Werner's theory & nomenclature","Isomerism","Crystal field theory","Magnetic behaviour & colour","Organometallics & applications"],["coordination","complex","ligand","cft"]],
["Purification and Characterisation of Organic Compounds",["Crystallisation, distillation, chromatography","Qualitative analysis (Lassaigne)","Quantitative analysis (Dumas, Kjeldahl)"],["purification","characterisation","lassaigne"]],
["Basic Principles of Organic Chemistry (GOC)",["Nomenclature & isomerism","Inductive, resonance, hyperconjugation","Reaction intermediates","Electrophiles & nucleophiles","Acidity & basicity trends","Stereochemistry (R/S, E/Z)"],["goc","organic basic","isomer","nomenclature","stereochem","general organic"]],
["Hydrocarbons",["Alkanes","Alkenes: addition reactions","Alkynes","Aromatic hydrocarbons & EAS","Markovnikov & peroxide effect"],["hydrocarbon","alkene","alkane","alkyne","benzene","addition reaction"]],
["Organic Compounds Containing Halogens",["Haloalkanes: SN1/SN2/E1/E2","Haloarenes","Named reactions (Finkelstein, Swarts, Sandmeyer)"],["halogen","haloalkane","haloarene","sn1","sn2"]],
["Organic Compounds Containing Oxygen",["Alcohols (Lucas test)","Phenols (Reimer-Tiemann, Kolbe)","Ethers","Aldehydes & ketones (Aldol, Cannizzaro)","Carboxylic acids & derivatives","Reduction (LiAlH4, NaBH4, DIBAL-H)"],["oxygen","alcohol","phenol","ether","aldehyde","ketone","carboxylic","reagent","reduction","oxidation"]],
["Organic Compounds Containing Nitrogen",["Amines (Hinsberg, carbylamine)","Diazonium salts","Hoffmann bromamide","Nitro compounds & cyanides"],["nitrogen","amine","diazonium","hoffmann","hofmann"]],
["Biomolecules and Polymers",["Carbohydrates","Amino acids & proteins","Vitamins & nucleic acids","Polymers","Chemistry in everyday life"],["biomolecule","polymer","protein","carbohydrate","vitamin"]],
["Principles of Practical Chemistry",["Titrations","Salt analysis (cations & anions)","Functional group tests","Enthalpy & kinetics experiments"],["practical","salt analysis","titration"]]],
Mathematics:[
["Sets, Relations and Functions",["Sets & Venn diagrams","Relations & types","Functions: domain, range","Inverse & composite functions","Types of functions"],["set","relation","function"]],
["Complex Numbers and Quadratic Equations",["Algebra of complex numbers","Argand plane & polar form","De Moivre & roots of unity","Quadratic equations & roots","Nature of roots, inequalities"],["complex","quadratic"]],
["Matrices and Determinants",["Types of matrices","Operations & transpose","Determinants & properties","Adjoint & inverse","Systems of linear equations"],["matri","determinant"]],
["Permutations and Combinations",["Fundamental principle","Permutations","Combinations","Arrangements with repetition","Circular & distributions"],["permutation","combination"]],
["Binomial Theorem",["Binomial expansion","General & middle term","Binomial coefficients properties","Multinomial"],["binomial"]],
["Sequences and Series",["AP, GP, HP","Means (AM, GM, HM)","Sum of special series","Arithmetico-geometric series"],["sequence","series","progression"]],
["Limits, Continuity and Differentiability",["Limits & standard forms","L'Hospital rule","Continuity","Differentiability","Differentiation techniques"],["limit","continuity","differentiab","derivative"]],
["Application of Derivatives",["Tangents & normals","Rate of change","Monotonicity","Maxima & minima","Rolle's & Lagrange's mean value theorem"],["application of derivative","maxima","minima","monoton"]],
["Integral Calculus",["Indefinite integrals & methods","Definite integrals & properties","Area under curves","Standard integrals"],["integra","area under"]],
["Differential Equations",["Order & degree","Variable separable","Homogeneous","Linear first order"],["differential equation"]],
["Coordinate Geometry",["Straight lines","Circles","Parabola","Ellipse","Hyperbola","Locus"],["coordinate","conic","circle","parabola","ellipse","hyperbola","straight line"]],
["Three Dimensional Geometry",["Direction cosines & ratios","Lines in space","Planes","Angle & distance formulas"],["three dimension","3d","plane","line in space"]],
["Vector Algebra",["Vectors & operations","Dot product","Cross product","Scalar triple product"],["vector"]],
["Statistics and Probability",["Mean, median, variance","Probability basics","Conditional probability & Bayes","Binomial distribution","Random variables"],["statistic","probability"]],
["Trigonometry",["Identities & ratios","Trigonometric equations","Inverse trigonometric functions","Heights & distances","Properties of triangles"],["trigonomet","inverse trig"]],
["Mathematical Reasoning",["Statements & truth tables","Logical connectives","Tautology & contradiction"],["reasoning","logic"]]]
};
const SYLN=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
/* map a question to a syllabus chapter/topic (heuristic; user overrides in S.sylx win) */
function sylMatch(q){
 const o=S.sylx&&S.sylx[q.id];if(o&&SYL[q.s]){const c=SYL[q.s].find(x=>x[0]==o.ch);if(c)return{ch:c[0],tp:o.tp||null,manual:1}}
 const L=SYL[q.s];if(!L)return null;const c=SYLN(q.ch),t=SYLN(q.tp),qq=SYLN(q.q);let best=null,bs=0;
 L.forEach(([name,tops,kw])=>{const n=SYLN(name);let sc=0;
  if(c==n)sc=10;else if(c&&(n.includes(c)||c.includes(n)))sc=6;
  const w=c.split(" ").filter(x=>x.length>3),nw=n.split(" ");sc+=w.filter(x=>nw.some(y=>y.startsWith(x.slice(0,5))||x.startsWith(y.slice(0,5)))).length*1.5;
  kw.forEach(k=>{if(c.includes(k))sc+=3;else if(t.includes(k))sc+=1.5;else if(qq.includes(k))sc+=.4});
  if(sc>bs){bs=sc;best=[name,tops]}});
 if(!best||bs<2)return null;
 let tp=null,ts=0;best[1].forEach(x=>{const n=SYLN(x),ws=n.split(" ").filter(y=>y.length>3);let sc=0;if(t&&(n.includes(t)||t.includes(n)))sc=5;ws.forEach(y=>{if(t.includes(y.slice(0,5)))sc+=1.5;else if(qq.includes(y.slice(0,5)))sc+=.3});if(sc>ts){ts=sc;tp=x}});
 return{ch:best[0],tp:ts>=1.5?tp:null}}
