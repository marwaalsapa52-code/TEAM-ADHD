/* رفيقي — focus.js | مؤقت تركيز 1-120 دقيقة + استراحات + «نكمل من هنا»
 * الجديد: حلقة تفرغ تدريجيًا بدل الأرقام، بومودورو مرن (15 شغل / 5 راحة)،
 * أصوات هادية مولّدة داخل المتصفح (مطر خفيف / ضوضاء بيضاء) — بلا أي ملف صوتي.
 */
(function(){
"use strict";
var timer=null, remaining=0, total=0, focusing=false, mode="focus", plannedMin=0;
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
var audioCtx=null, noiseNode=null, noiseGain=null;
function fmt(sec){var m=Math.floor(sec/60),s=sec%60;return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");}
function start(minutes,taskId){
  stop(); var mins=Math.max(1,Math.min(120,parseInt(minutes,10)||25));
  remaining=mins*60; total=remaining; focusing=true; mode="focus"; plannedMin=mins;
  if(taskId) window.RafiqiTasks.setState(taskId,"in_progress");
  timer=setInterval(tick,1000); updateUI();
  rec("focus","بدأ جلسة تركيز",mins+" دقيقة");
}
function startPomodoro(){
  /* بومودورو مرن: 15 دقيقة شغل، وبعدها استراحة 5 دقائق تلقائيًا */
  window._pomodoro=true;
  start(15);
  if(window.RafiqiApp) window.RafiqiApp.say("بومودورو مرن: 15 دقيقة تركيز، وبعدها استراحة 5 دقائق. الدايرة بتفرغ شوية بشوية — ركّزي على الخطوة بس. ⏱");
}
function startBreak(minutes){
  stop(); remaining=(parseInt(minutes,10)||5)*60; total=remaining; focusing=false; mode="break";
  timer=setInterval(tick,1000); updateUI();
}
function tick(){
  remaining--;
  if(remaining<=0){ stop(); onDone(); } else updateUI();
}
function stop(){ if(timer){clearInterval(timer); timer=null;} focusing=false; stopSound(); updateUI(); }
function onDone(){
  var s=window.RafiqiStore.state();
  if(mode==="focus"){ s.focus.sessions++; s.focus.totalMin+=(plannedMin||1); window.RafiqiStore.save();
    rec("focus","أنهى جلسة تركيز",(plannedMin||1)+" دقيقة");
    if(window._pomodoro){ window._pomodoro=false; startBreak(5); if(window.RafiqiApp) window.RafiqiApp.say("خلصت الـ 15 دقيقة 🎉 استراحة 5 دقائق دلوقتي — وبعدها نكمل لو تحبي."); return; }
  }
  var el=document.getElementById("focus-after");
  if(el) el.style.display="flex";
  if(window.RafiqiApp) window.RafiqiApp.say(mode==="focus"?"برافو! خلصت جلسة التركيز 🎉 تحبي استراحة 5 دقائق، جلسة تانية، ولا كفاية كده؟":"الاستراحة خلصت 🌸 جاهزة نرجع بخطوة صغيرة؟");
  updateUI();
}
function resumeSavedPlace(){
  var s=window.RafiqiStore.state(); if(!s.savedPlace) return;
  var t=s.tasks.find(function(x){return x.id===s.savedPlace.taskId;});
  if(!t){ if(window.RafiqiApp) window.RafiqiApp.say("مكانك المحفوظ مش موجود دلوقتي."); return; }
  start(10,t.id);
  if(window.RafiqiApp) window.RafiqiApp.say("رجعنا لـ «"+t.title+"» — جلسة تركيز 10 دقائق بخطوة واحدة صغيرة. 💪");
}
function isFocusing(){return focusing;}
/* حلقة تفرغ: محيط الدايرة 2πr ≈ 283 (r=45) */
function updateUI(){
  var el=document.getElementById("focus-clock"); if(el) el.textContent=fmt(Math.max(0,remaining));
  var st=document.getElementById("focus-state"); if(st) st.textContent=focusing?"جلسة تركيز جارية…":(mode==="break"?"استراحة…":"جاهز؟");
  var fg=document.getElementById("focus-ring-fg");
  if(fg){ var C=283; var frac=total>0?remaining/total:0; fg.setAttribute("stroke-dashoffset",String(C*(1-frac))); }
}
/* أصوات مولّدة داخل المتصفح — لا ملفات ولا إنترنت */
function startSound(kind){
  stopSound();
  try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    var len=audioCtx.sampleRate*2, buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate), d=buf.getChannelData(0);
    for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
    var src=audioCtx.createBufferSource(); src.buffer=buf; src.loop=true;
    var filter=audioCtx.createBiquadFilter();
    if(kind==="rain"){ filter.type="lowpass"; filter.frequency.value=900; }
    else { filter.type="bandpass"; filter.frequency.value=1200; }
    noiseGain=audioCtx.createGain(); noiseGain.gain.value=0.06;
    src.connect(filter); filter.connect(noiseGain); noiseGain.connect(audioCtx.destination);
    src.start(); noiseNode=src;
  }catch(e){ /* المتصفح لا يدعم الصوت — نكمل من غيره */ }
}
function stopSound(){
  if(noiseNode){ try{noiseNode.stop();}catch(e){} noiseNode=null; }
}
window.RafiqiFocus={start:start,startPomodoro:startPomodoro,startBreak:startBreak,stop:stop,resumeSavedPlace:resumeSavedPlace,isFocusing:isFocusing,fmt:fmt,startSound:startSound,stopSound:stopSound};
})();
