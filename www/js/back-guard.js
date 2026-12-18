/* js/back-guard.js - Android Back button / edge-swipe: go to the PREVIOUS SCREEN, never straight to the launcher.
   On the installed app the Capacitor "backButton" event is caught here (needs the @capacitor/app plugin, now in package.json) and the app walks its own
   screen stack (nav-back.js manual mode) instead of the WebView history, which could skip entries or run out and close the app.
   Order of a back press: exam -> "leave the exam?" dialog | open overlay (search, question viewer, menu) closes | previous screen |
   at the very first screen: "Press Back again to exit", a second press within 2.4 s exits.
   In a normal browser (no Capacitor) nothing changes: the history-based handler in nav-back.js keeps working. */
(function(){
 let tries=0;
 function install(){
  const A=(window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App)||null;
  if(!A||typeof A.addListener!=="function"||!window.NB){if(++tries<15)setTimeout(install,400);return}
  if(NB.guardInstalled)return;NB.guardInstalled=true;NB.manual=true;
  A.addListener("backButton",function(){
   try{
    if(document.body.classList.contains("mw-on")){try{MWS.onBack()}catch(e){}return}
    if(document.body.classList.contains("exam-on")){try{if(typeof X!=="undefined"&&X){XMOD="leave";xRender()}}catch(e){}return}
    const r=NB.goBack();
    if(r==="root")NB.exitStep(()=>{try{A.exitApp()}catch(e){}});
   }catch(e){console.error("back-guard",e)}});
 }
 install();document.addEventListener("DOMContentLoaded",install);
})();
