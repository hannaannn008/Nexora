/* Minimal one-way, local Android bridge: publish the three daily recall slots to JARVIS. */
function nexoraDailyStatus(dateKey){
 const d=dateKey||day(),rows=S.ses.filter(x=>x.d===d&&["morning","afternoon","night"].includes(x.slot));
 const slots={morning:rows.some(x=>x.slot==="morning"),afternoon:rows.some(x=>x.slot==="afternoon"),night:rows.some(x=>x.slot==="night")};
 return{date:d,sessionsCompleted:Object.values(slots).filter(Boolean).length,morningDone:slots.morning,afternoonDone:slots.afternoon,nightDone:slots.night};
}
function publishNexoraDailyStatus(){
 const C=window.Capacitor,plugin=C&&C.Plugins&&C.Plugins.NexoraStatus;
 if(!plugin||typeof plugin.publishDailyStatus!=="function")return Promise.resolve({available:false});
 return plugin.publishDailyStatus(nexoraDailyStatus()).catch(()=>({available:true,published:false}));
}
/* Only full-length, timed, uninterrupted, explicitly classified real PYQs are eligible. */
function buildNexoraPerformanceSummary(attempts,chapterRows){
 const eligible=(attempts||[]).filter(n=>n&&n.cond&&n.cond.kind==="full"&&n.cond.paperType==="real_pyq"&&!n.cond.interrupted&&n.a&&Number.isFinite(+n.a.score)&&Number.isFinite(+n.a.max)&&+n.a.max>0).sort((a,b)=>(a.a.ts||0)-(b.a.ts||0));
 if(!eligible.length)return null;
 const recent=eligible.slice(-3),latest=recent[recent.length-1];
 const average=recent.reduce((t,n)=>t+(+n.a.score/+n.a.max*100),0)/recent.length;
 const subjects=["Physics","Chemistry","Mathematics"].map(subject=>{
  let score=0,max=0,correct=0,attempted=0;
  recent.forEach(n=>{const x=n.A&&n.A.sub&&n.A.sub[subject];if(!x)return;score+=+x.score||0;max+=+x.max||0;correct+=+x.cor||0;attempted+=(+x.cor||0)+(+x.inc||0)});
  return{subject,marksPercent:max?Math.round(score/max*1000)/10:null,accuracyPercent:attempted?Math.round(correct/attempted*1000)/10:null};
 });
 const weakest=(chapterRows||[]).filter(r=>r&&r.n>0&&!r.unclassified&&!r.thin&&r.prio!=null).sort((a,b)=>(b.prio||0)-(a.prio||0)).slice(0,3).map(r=>({subject:r.s,chapter:r.ch,accuracyPercent:r.acc==null?null:Math.round(r.acc*10)/10,questions:r.n,priority:r.pc}));
 return{schema_version:1,source:"real_pyq_full_length_uninterrupted",real_pyq_count:eligible.length,latest_score:+latest.a.score,latest_max:+latest.a.max,latest_attempt_at_ms:+latest.a.ts||0,average_percent_last3:Math.round(average*10)/10,subjects,weakest_chapters:weakest};
}
async function shareNexoraPerformanceWithJarvis(){
 const attempts=typeof IC!=="undefined"?IC.all():[];
 const chapterRows=typeof CI!=="undefined"?CI.build({}).rows:[];
 const summary=buildNexoraPerformanceSummary(attempts,chapterRows);
 if(!summary){alert("No eligible full-length, uninterrupted real-PYQ mock is available to share.");return{available:true,published:false,reason:"no_eligible_mocks"}}
 if(!confirm("Share only your verified real-PYQ mock score aggregates and weakest chapters with JARVIS? No question text or answers are sent. JARVIS stores this locally and may include it in prompts sent to your configured AI backend when you chat."))return{cancelled:true};
 const C=window.Capacitor,plugin=C&&C.Plugins&&C.Plugins.NexoraStatus;
 if(!plugin||typeof plugin.publishPerformanceSummary!=="function"){alert("Update Nexora to the Sentinel-enabled build first.");return{available:false}}
 try{const result=await plugin.publishPerformanceSummary({summary,userConfirmed:true});alert("Verified PYQ summary shared with JARVIS.");return result}
 catch(e){alert("Could not share the summary. Check that the paired JARVIS build is installed and signed with the same release key.");return{available:true,published:false}}
}
window.NexoraSentinel={status:nexoraDailyStatus,publish:publishNexoraDailyStatus,buildPerformanceSummary:buildNexoraPerformanceSummary,sharePerformance:shareNexoraPerformanceWithJarvis};
