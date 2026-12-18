/* js/app.js — boot */
window.addEventListener("error",e=>console.error("window error",e.message));
(async()=>{await loadStore();seedCards();await mtLoad();try{publishNexoraDailyStatus()}catch(e){}mtBoot();regViews();ap();R();document.body.classList.remove("exam-on");seedAuto();intro();ntInit();try{XCUI.boot()}catch(e){console.error(e)}document.addEventListener("visibilitychange",()=>{if(!document.hidden){ntInit();if(V=="home")R()}})})();
