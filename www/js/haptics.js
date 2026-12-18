/* js/haptics.js — Capacitor Haptics when available, navigator.vibrate fallback; respects S.set.hap */
function capPlugin(n){try{const C=window.Capacitor;return C&&C.Plugins&&C.Plugins[n]||null}catch(e){return null}}
function isNative(){try{return !!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform())}catch(e){return false}}
function hap(kind){
 if(S.set.hap===false)return;
 try{const H=capPlugin("Haptics");
  if(H){const m={light:()=>H.impact({style:"LIGHT"}),soft:()=>H.impact({style:"MEDIUM"}),success:()=>H.notification({type:"SUCCESS"}),warn:()=>H.notification({type:"WARNING"}),ach:()=>{H.notification({type:"SUCCESS"});setTimeout(()=>H.vibrate({duration:120}),180)},tick:()=>H.selectionChanged&&H.selectionChanged()};(m[kind]||m.light)();return}
  if(navigator.vibrate)navigator.vibrate({light:12,soft:28,success:[18,40,18],warn:[30,30,30],ach:[20,50,20,50,60],tick:6}[kind]||12)}catch(e){}}
