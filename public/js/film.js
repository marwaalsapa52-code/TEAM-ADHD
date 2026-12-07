/* رفيقي — film.js | الفيلم التعريفي القصير (6 مشاهد) عند أول دخول
 * الشرح يغطي كل الكلام المكتوب في كل مشهد بالترتيب، مش العناوين بس.
 * المشهد ينتقل للي بعده تلقائيًا بعد انتهاء قراءة شرحه (أو بعد وقت قراءة
 * محسوب على طول النص لو مفيش صوت)، والانتقال بيد المستخدم كمان بزر «التالي».
 * زر التشغيل/الإيقاف ⏸/▶ شغّال فعلًا ومربوط بالصوت والتقدم معًا:
 *   ⏸ يوقف صوت الشرح وتقدّم المشاهد فورًا، و ▶ يعيد تشغيل المشهد الحالي.
 * (v4: الزر ده كان ناقص في v3 — كان فيه بس زر «اسمع الشرح كامل».)
 */
(function(){
"use strict";
var SCENES=[
 {title:"أهلاً بك في رفيقي", text:"رفيقي رفيقك الهادي لتنظيم يومك خطوة صغيرة واحدة في كل مرة — من غير لوم ومن غير زحمة. هو مش مجرد تطبيق، هو رفيق يومي بيساعدك تنظمي وقتك ومهامك ومذاكرتك، ويرجعك لشغلك لما تتشتتي."},
 {title:"اختاري مين بيستخدم رفيقي", text:"أول خطوة: اختاري الفئة العمرية — طفل من 6 لـ 12 سنة، أو مراهق من 13 لـ 17، أو بالغ من 18 سنة وفوق — واكتبي اسمك. الألوان وحجم الأزرار وطريقة الكلام بتتظبط على الفئة اللي اخترتيها."},
 {title:"وضع الخطوات — حاجة واحدة بس", text:"رفيقي بيمشي معاكي خطوة واحدة بس في كل مرة: الأول حالتك وطاقتك، وبعدين تسجلي مهمة واحدة، وبعدين تشوفي مهمتك الجاية. الخطوة اللي بعدها مش بتظهر إلا لما تخلصي الحالية أو تدوسي تخطي دلوقتي — عشان دماغك متتلخبطش."},
 {title:"سجّلي مهامك بثلاث طرق", text:"تقدري تكتبي المهمة بنفسك، أو تقولي لرفيقي يومك بكلامك وهو يقترح المهام، أو تسجليها بصوتك. ولو المهمة كبيرة، دوسي زر كسّرها وهيقسمها لخطوات صغيرة جدًا. ومهم: رفيقي عمره ما بيضيف مهمة من نفسه — لازم توافق عليها الأول."},
 {title:"اتكلمي مع رفيقي", text:"لو مش عارفة تبدأي، أو دماغك مشوشة، أو يومك اتلخبط — دوسي زر اتكلم مع رفيقي. هيفتح لك شاشة محادثة كبيرة، اسأليه وهيرد عليك بخطوة واحدة صغيرة، ولو تحبي اسمعي رده بصوت عالٍ."},
 {title:"تركيز وهدوء واحتفال", text:"جلسة التركيز فيها دايرة بتفرغ شوية بشوية مع صوت مطر هادي. ولو اتضغطتي، دوسي زر طوارئ الهدوء لتمرين تنفس دقيقة واحدة. وكل مهمة تخلصيها، رفيقي بيحتفل بيكي بالنجوم — ولو فوّتي يوم، بيقولك أهلًا بعودتك، من غير أي عقاب."}
];
var idx=0, open=false, overlay=null, playing=true, fallbackTimer=null;

function estimateReadMs(full){
  /* وقت قراءة احتياطي لو مفيش صوت: ~13 حرف في الثانية، بحد أدنى 8 ثوانٍ وأقصى 60 */
  return Math.min(60000, Math.max(8000, Math.round(full.length/13)*1000));
}
function clearFallback(){ if(fallbackTimer){ clearTimeout(fallbackTimer); fallbackTimer=null; } }
function scheduleFallback(full){
  clearFallback();
  fallbackTimer=setTimeout(function(){ onSceneDone(); }, estimateReadMs(full));
}
function onSceneDone(){
  /* انتهى شرح المشهد: انتقلي للي بعده تلقائيًا — بس لو الفيلم لسه شغّال ومش واقف */
  if(!open || !playing) return;
  next();
}
function render(){
  var s=SCENES[idx];
  overlay=document.createElement("div"); overlay.className="modal";
  overlay.innerHTML='<div class="modal-card"><p class="step-num">مشهد '+(idx+1)+' من '+SCENES.length+'</p>'
   +"<h2>"+s.title+"</h2><p>"+s.text+"</p>"
   +'<div class="film-dots">'+SCENES.map(function(_,i){return "<i class='"+(i===idx?"on":"")+"'></i>";}).join("")+"</div>"
   +'<p class="film-status" id="film-status">▶ الشرح الصوتي شغّال: كل مشهد بيتقال كلامه المكتوب كله بالترتيب.</p>'
   +'<div class="row" style="justify-content:center">'
   +'<button class="btn" id="film-play" aria-label="إيقاف الفيلم مؤقتًا">⏸ إيقاف مؤقت</button>'
   +'<button class="btn" id="film-hear">🔊 اسمع الشرح كامل</button>'
   +'<button class="btn green" id="film-next">'+(idx===SCENES.length-1?"ابدأ مع رفيقي 🌸":"التالي ▶")+'</button>'
   +'<button class="btn ghost" id="film-skip">تخطي الفيلم</button></div></div>';
  document.body.appendChild(overlay);
  document.getElementById("film-play").addEventListener("click",togglePlay);
  document.getElementById("film-hear").addEventListener("click",function(){ resumeNarration(); });
  document.getElementById("film-next").addEventListener("click",function(){ next(); });
  document.getElementById("film-skip").addEventListener("click",function(){ closeFilm(); });
  updatePlayButton();
  startNarration();
}
function updatePlayButton(){
  var b=document.getElementById("film-play");
  var st=document.getElementById("film-status");
  if(!b) return;
  if(playing){
    b.textContent="⏸ إيقاف مؤقت";
    b.setAttribute("aria-label","إيقاف الفيلم مؤقتًا");
    if(st) st.textContent="▶ الشرح الصوتي شغّال: كل مشهد بيتقال كلامه المكتوب كله بالترتيب.";
  } else {
    b.textContent="▶ تشغيل الفيلم";
    b.setAttribute("aria-label","تشغيل الفيلم");
    if(st) st.textContent="⏸ الفيلم واقف — دوسي ▶ تشغيل الفيلم عشان يكمّل من نفس المشهد.";
  }
}
function startNarration(){
  /* يشغّل شرح المشهد الحالي (صوت لو متاح، وإلا مؤقّت وقت قراءة)، وينتقل تلقائيًا عند انتهائه.
   * v5 — حزمة صوت بشري: لو فيه تسجيل جاهز للمشهد (audio/film-scene-N.mp3)
   * يتشغّل هو بدل النطق الآلي؛ لو مش موجود نرجع للنطق الآلي المتظبّط. */
  var s=SCENES[idx];
  var full=s.title+". "+s.text;
  if(!playing) return;
  if(window.RafiqiVoice && window.RafiqiVoice.tryVoicePack){
    var started=window.RafiqiVoice.tryVoicePack("audio/film-scene-"+(idx+1)+".mp3", full, function(){ onSceneDone(); });
    if(started) return;
  }
  if(window.RafiqiVoice && window.RafiqiVoice.hasTTS()){
    var ok=window.RafiqiVoice.readAloud(full, function(){ onSceneDone(); });
    if(ok===false){ scheduleFallback(full); }
  } else {
    scheduleFallback(full);
  }
}
function resumeNarration(){
  /* زر «اسمع الشرح كامل» أو ▶ : شغّلي شرح المشهد الحالي من الأول */
  playing=true; updatePlayButton();
  startNarration();
}
function togglePlay(){
  if(playing){
    /* ⏸ : وقّفي الصوت والتقدّم فورًا — من غير ما المشهد يتقدّم */
    playing=false; clearFallback();
    if(window.RafiqiVoice){
      /* ألغي رد انتهاء القراءة قبل إيقافها، عشان الإيقاف نفسه ما ينتقلش للمشهد اللي بعده */
      try{ window._readDone=null; }catch(e){}
      window.RafiqiVoice.stopReading();
    }
    updatePlayButton();
  } else {
    /* ▶ : شغّلي المشهد الحالي من الأول وارجّعي التقدّم التلقائي */
    playing=true; updatePlayButton();
    startNarration();
  }
}
function next(){
  clearFallback();
  if(window.RafiqiVoice){ try{ window._readDone=null; }catch(e){} window.RafiqiVoice.stopReading(); }
  if(idx<SCENES.length-1){ idx++; closeOverlay(); render(); }
  else closeFilm();
}
function closeOverlay(){ if(overlay){ overlay.remove(); overlay=null; } }
function closeFilm(){
  playing=false; clearFallback();
  if(window.RafiqiVoice){ try{ window._readDone=null; }catch(e){} window.RafiqiVoice.stopReading(); }
  closeOverlay(); open=false;
  try{ localStorage.setItem("rafiqi-film-seen","1"); }catch(e){}
  /* v8 — بعد الفيلم مباشرة: شاشة الترحيب «أهلاً بك في رفيقي» (المرحلة 2 من 16)
     لو المستخدم لسه ما أكملش رحلة الدخول — وبعدها اختيار الطريقة. */
  if(window.RafiqiApp && window.RafiqiApp.afterFilm) window.RafiqiApp.afterFilm();
}
function openFilm(){
  if(open) return; open=true; idx=0; playing=true; render();
}
function maybeAutoOpen(){
  try{ if(!localStorage.getItem("rafiqi-film-seen")) setTimeout(openFilm,600); }catch(e){}
}
window.RafiqiFilm={open:openFilm,close:closeFilm,maybeAutoOpen:maybeAutoOpen,SCENES:SCENES};
document.addEventListener("DOMContentLoaded",maybeAutoOpen);
})();
