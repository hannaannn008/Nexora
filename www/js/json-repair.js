/* Nexora — tolerant JSON parsing for pasted AI output.
   Fixes: raw line breaks/tabs inside strings, code fences, smart quotes used as
   delimiters, trailing commas, BOM, text before/after the JSON.
   Never changes the meaning of valid JSON: valid input is parsed untouched. */
(function(){
function locate(txt,pos){let line=1,col=1;for(let i=0;i<pos&&i<txt.length;i++){if(txt[i]==="\n"){line++;col=1}else col++}return{line,col}}
function errPos(e,txt){const m=/position (\d+)/.exec(e&&e.message||"");return m?+m[1]:-1}
function repair(src){
  let t=String(src==null?"":src).replace(/^\uFEFF/,"").trim();const fixes=[];
  const f=t.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);if(f){t=f[1].trim();fixes.push("removed code fence")}else if(/^```/.test(t)){t=t.replace(/^```(?:json)?/i,"").trim();fixes.push("removed code fence")}
  const a=t.search(/[\[{]/);if(a>0){t=t.slice(a);fixes.push("removed text before JSON")}
  const z=Math.max(t.lastIndexOf("]"),t.lastIndexOf("}"));if(z>=0&&z<t.length-1){t=t.slice(0,z+1);fixes.push("removed text after JSON")}
  let out="",inStr=false,closer="",ctl=0,smart=0;
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(inStr){
      if(c==="\\"){out+=c+(t[i+1]||"");i++;continue}
      if(c===closer){inStr=false;out+='"';continue}
      if(c==='"'&&closer!=='"'){out+='\\"';continue}
      if(c==="\n"){out+="\\n";ctl++;continue}
      if(c==="\r"){if(t[i+1]==="\n")i++;out+="\\n";ctl++;continue}
      if(c==="\t"){out+="\\t";ctl++;continue}
      if(c.charCodeAt(0)<32){out+="\\u"+("0000"+c.charCodeAt(0).toString(16)).slice(-4);ctl++;continue}
      out+=c;continue
    }
    if(c==='"'){inStr=true;closer='"';out+=c;continue}
    if(c==="\u201C"||c==="\u201D"){inStr=true;closer=c==="\u201C"?"\u201D":"\u201D";out+='"';smart++;continue}
    out+=c
  }
  if(ctl)fixes.push("escaped "+ctl+" raw line break/tab character"+(ctl>1?"s":"")+" inside text");
  if(smart)fixes.push("converted "+smart+" curly quote"+(smart>1?"s":"")+" used as string delimiters");
  const tc=out.replace(/,(\s*[\]}])/g,"$1");if(tc!==out){fixes.push("removed trailing comma(s)");out=tc}
  return{text:out,fixes}
}
/* parse(txt) -> {ok:true,value,fixes[]} | {ok:false,message,line,col,snippet} */
function parse(src){
  const raw=String(src==null?"":src);
  try{return{ok:true,value:JSON.parse(raw),fixes:[]}}catch(e0){}
  const r=repair(raw);
  try{return{ok:true,value:JSON.parse(r.text),fixes:r.fixes}}catch(e){
    const p=errPos(e,r.text),L=p>=0?locate(r.text,p):{line:0,col:0};
    const ln=p>=0?r.text.split("\n")[L.line-1]||"":"";
    const s=Math.max(0,(L.col||1)-40);
    return{ok:false,message:e.message,line:L.line,col:L.col,snippet:p>=0?ln.slice(s,s+90):"",fixes:r.fixes}
  }
}
function explain(res){
  if(res.ok)return"";
  return"Invalid JSON: "+res.message.replace(/ in JSON at position.*$/,"")+(res.line?" (near line "+res.line+", column "+res.col+(res.snippet?': "…'+res.snippet+'…"':"")+")":"")+". Auto-repair could not fix this; check for a missing comma, quote or bracket at that spot."
}
window.NXJSON={parse,repair,explain};
})();
