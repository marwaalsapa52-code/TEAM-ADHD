/* رفيقي — voice.js | v8 — قراءة صوتية كاملة + إملاء صوتي + بحث بالصوت
 * القراءة: صوت عصبي/طبيعي متظبّط «على هيئة بني آدم» — أطبيعي صوت
 * (Neural/Natural أو أصوات Google العربية) أولًا، والأصوات الآلية القديمة
 * (مثل Microsoft Hoda) لآخر اختيار؛ سرعة أهدى 0.92 ونبرة أدفى 1.05،
 * ووقفات طبيعية بين الجمل (450ms بعد نهاية الجملة، 220ms بعد الفاصلة).
 * تقسيم النص لأجزاء ≤120 حرف، تُقال ورا بعض لحد آخر كلمة، من غير قص.
 * حزمة صوت بشري (v5): أي تسجيل جاهز في مجلد audio/ بنفس الأسماء
 * الموثقة في audio/README.md يتشغّل هو بدل النطق الآلي، وأي جملة
 * مالهاش تسجيل ترجع للنطق الآلي المتظبّط للجملة دي بس.
 * الإملاء (v8 — مثل البرنامج الحي): زر الميكروفون يطلب إذن الميكروفون
 * فعليًا عند الضغطة (getUserMedia) قبل بدء التعرّف على الكلام. لو الإذن
 * مقفول، تظهر لوحة تفعيل كبيرة بخطوات يدوية واضحة بدل الصمت، وفيها زر
 * «فعّل الميكروفون» بيطلب الإذن فعليًا من ضغطة جديدة. كل أزرار الصوت
 * (المحادثة، «اتكلمي عن يومك»، خانات الكتابة) بتعدّي من هنا.
 * يحتاج Chrome/Edge + ميكروفون + سماح بالإذن. أي مشكلة تظهر برسالة عربية واضحة.
 * (v5: لا توجد أي بطاقة إعدادات صوت في البرنامج — الاختيار داخلي فقط.)
 */
(function(){
"use strict";
var speaking=false, chunks=[], idx=0, bar=null, timer=null, packAudio=null, micPanelEl=null;
function hasTTS(){ return "speechSynthesis" in window; }
/* اختيار الصوت: الأقرب لصوت الإنسان أولًا، والآلي القديم آخرًا */
function pickVoice(){
  var vs=window.speechSynthesis.getVoices()||[];
  var ar=vs.filter(function(v){return (v.lang||"").toLowerCase().indexOf("ar")===0;});
  if(!ar.length) return vs[0]||null;
  function score(v){
    var n=(v.name||"").toLowerCase();
    if(/natural|neural/.test(n)) return 0;              /* عصبي/طبيعي محسّن — الأول */
    if(/google/.test(n)) return 1;                       /* أصوات Google العربية */
    if(/microsoft.*(zariyah|salma|fatouma|amira)/.test(n)) return 2; /* عصبية حديثة */
    if(/hoda/.test(n)) return 9;                         /* قديم آلي — لآخر اختيار */
    return 5;
  }
  ar.sort(function(a,b){ return score(a)-score(b); });
  return ar[0];
}
function pauseAfter(chunk){
  var t=(chunk||"").trim();
  if(/[.!؟?]$/.test(t)) return 450;   /* وقفة طبيعية بعد نهاية الجملة */
  if(/[،,؛:]$/.test(t)) return 220;   /* وقفة أقصر بعد الفاصلة */
  return 250;
}
function splitText(text){
  var parts=(text||"").replace(/\s+/g," ").trim().split(/(?<=[.!؟?،؛:])\s+/);
  var out=[];
  parts.forEach(function(p){
    while(p.length>120){ var cut=p.lastIndexOf(" ",120); if(cut<40) cut=120; out.push(p.slice(0,cut).trim()); p=p.slice(cut).trim(); }
    if(p) out.push(p);
  });
  return out;
}
function showBar(label){
  hideBar();
  bar=document.createElement("div"); bar.className="read-bar";
  bar.innerHTML='<span id="read-label">'+label+'</span><button class="btn small" id="read-stop">⏹ وقّف القراءة</button>';
  document.body.appendChild(bar);
  document.getElementById("read-stop").addEventListener("click",stopReading);
}
function hideBar(){ if(bar){bar.remove(); bar=null;} }
function speakChunk(){
  if(!speaking) return;
  if(idx>=chunks.length){ stopReading(); return; }
  var u=new SpeechSynthesisUtterance(chunks[idx]);
  var v=pickVoice(); if(v) u.voice=v; u.lang="ar-EG"; u.rate=0.92; u.pitch=1.05;
  var lbl=document.getElementById("read-label");
  if(lbl) lbl.textContent="بقرأ لك: جزء "+(idx+1)+" من "+chunks.length;
  var advanced=false;
  var pause=pauseAfter(chunks[idx]);
  u.onend=function(){ if(advanced) return; advanced=true; idx++; setTimeout(speakChunk,pause); };
  u.onerror=function(){ if(advanced) return; advanced=true; idx++; setTimeout(speakChunk,pause); };
  window.speechSynthesis.speak(u);
  /* مؤقّت متابعة: لو الصوت علّق، نصحّيه ونكمّل الجزء التالي */
  clearTimeout(timer);
  timer=setTimeout(function(){
    if(speaking && !window.speechSynthesis.speaking && !advanced){ advanced=true; idx++; speakChunk(); }
  }, 20000);
}
function readAloud(text, onDone){
  if(!hasTTS()){ toast("المتصفح ده مش قادر ينطق النص بصوت عالٍ على الجهاز ده — جرّبي Chrome أو Edge."); return false; }
  stopReading();
  chunks=splitText(text); idx=0;
  if(!chunks.length){ toast("مفيش نص يُقرأ في الصفحة دي."); return false; }
  speaking=true;
  showBar("بقرأ لك: جزء 1 من "+chunks.length);
  /* نستنى تحميل الأصوات قبل أول جملة عشان متضيعش */
  var voices=window.speechSynthesis.getVoices();
  if(voices.length===0){
    var tries=0;
    var iv=setInterval(function(){
      tries++;
      if(window.speechSynthesis.getVoices().length>0 || tries>20){ clearInterval(iv); setTimeout(speakChunk,300); }
    },100);
  } else setTimeout(speakChunk,300);
  window._readDone=onDone||null;
  return true;
}
function stopReading(){
  speaking=false; clearTimeout(timer);
  if(packAudio){ try{packAudio.pause();}catch(e){} packAudio=null; }
  if(hasTTS()) window.speechSynthesis.cancel();
  hideBar();
  if(window._readDone){ var f=window._readDone; window._readDone=null; f(); }
}
/* حزمة صوت بشري (v5): جرّب تشغيل ملف صوتي جاهز (مثلًا audio/film-scene-1.mp3).
 * لو الملف موجود يتشغّل هو بدل النطق الآلي؛ لو مش موجود (404 أو file://)
 * نرجع للنطق الآلي المتظبّط من غير أي توقف. ترجع true لو بدأ الملف،
 * وfalse لو هنحتاج النطق الآلي. */
function tryVoicePack(file, fallbackText, onDone){
  if(!file) return false;
  try{
    var a=new Audio(file);
    packAudio=a; speaking=true;
    showBar("بيسمعك بصوت مسجّل 🎙");
    var settled=false;
    a.onended=function(){ if(settled) return; settled=true; packAudio=null; stopReading(); if(onDone) onDone(); };
    a.onerror=function(){ if(settled) return; settled=true; packAudio=null; stopReading(); readAloud(fallbackText, onDone); };
    a.play().catch(function(){ if(settled) return; settled=true; packAudio=null; stopReading(); readAloud(fallbackText, onDone); });
    return true;
  }catch(e){ return false; }
}
function readPage(){
  var text="";
  var main=document.querySelector("main");
  if(main) text=main.innerText||"";
  text=text.replace(/\s+\n/g,"\n").trim();
  if(!text){ toast("مفيش نص يُقرأ."); return; }
  readAloud(text);
}

/* ---------- v8 — إذن الميكروفون الحقيقي + لوحة التفعيل ---------- */
/* يطلب إذن الميكروفون فعليًا (نافذة سماح/حظر من المتصفح) ويرجع:
 * "granted" | "denied" | "unavailable" | "busy" — وبعد الإذن يوقف المسار فورًا
 * (إحنا محتاجين الإذن بس، والتسجيل نفسه بيتم عبر Web Speech API). */
function requestMic(){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve("unavailable");
  return navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    try{ stream.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
    return "granted";
  }).catch(function(err){
    var n=(err&&err.name)||"";
    if(n==="NotAllowedError"||n==="SecurityError") return "denied";
    if(n==="NotFoundError"||n==="OverconstrainedError") return "unavailable";
    if(n==="NotReadableError") return "busy";
    return "denied";
  });
}
function hideMicPanel(){ if(micPanelEl){ micPanelEl.remove(); micPanelEl=null; } }
/* لوحة تفعيل الميكروفون: بتظهر ثابتة لما الإذن يكون محجوبًا — خطوات يدوية
 * واضحة + زر «فعّل الميكروفون» بيطلب الإذن فعليًا من ضغطة جديدة. */
function showMicPanel(onGranted){
  hideMicPanel();
  micPanelEl=document.createElement("div"); micPanelEl.className="mic-panel"; micPanelEl.id="mic-panel";
  micPanelEl.innerHTML='<div class="mic-panel-card">'
    +'<p style="text-align:center;font-size:20px;font-weight:800;margin:0 0 4px">🎙️ الميكروفون لسه مش مفعّل</p>'
    +'<p class="muted" style="text-align:center">رفيقي محتاج إذن الميكروفون عشان يسمعك ويحوّل كلامك لنص — الخطوات دي بتحل المشكلة في دقيقة:</p>'
    +'<ol style="line-height:2;text-align:right">'
    +'<li>دوس الزر اللي تحت — المتصفح هيطلب إذن الميكروفون، دوس <b>«سماح»</b>.</li>'
    +'<li>لو مظهرتش نافذة أو دوست «حظر» قبل كده: دوس علامة القفل 🔒 أو «إعدادات الموقع» اللي جنب عنوان الصفحة فوق في المتصفح، واختار «الميكروفون» وبعدين «سماح»، وبعدين دوس زر التفعيل تاني.</li>'
    +'<li>لو فاتح رفيقي من جوه تطبيق تاني (مش من متصفح نفسه)، التطبيق ممكن يكون حاجب الميكروفون — افتح رفيقي في متصفح Chrome أو Edge مباشرة.</li>'
    +'<li>ولو لسه مقفول، اتأكد من إعدادات الهاتف أو الكمبيوتر إن المتصفح مسموح له يستخدم الميكروفون.</li>'
    +'</ol>'
    +'<div class="row" style="justify-content:center;margin-top:10px">'
    +'<button class="btn green" id="mic-activate-btn">🎙️ فعّل الميكروفون وابدأ التسجيل</button>'
    +'<button class="btn ghost" id="mic-panel-close">مش دلوقتي — هكتب بدل الصوت</button>'
    +'</div></div>';
  document.body.appendChild(micPanelEl);
  document.getElementById("mic-panel-close").addEventListener("click",hideMicPanel);
  document.getElementById("mic-activate-btn").addEventListener("click",function(){
    var b=this; b.textContent="بطلب الإذن…"; b.disabled=true;
    requestMic().then(function(res){
      if(res==="granted"){
        hideMicPanel();
        toast("تمام! الميكروفون اتفعّل ✅ دوس زر الميكروفون تاني واتكلم.");
        if(onGranted) onGranted();
      } else if(res==="unavailable"){
        b.textContent="🎙️ فعّل الميكروفون وابدأ التسجيل"; b.disabled=false;
        toast("مفيش ميكروفون متاح على الجهاز ده — اكتب بدل الصوت، وهيشتغل عادي.");
      } else if(res==="busy"){
        b.textContent="🎙️ فعّل الميكروفون وابدأ التسجيل"; b.disabled=false;
        toast("الميكروفون مشغول في تطبيق تاني — اقفله وجرب تاني.");
      } else {
        b.textContent="🎙️ فعّل الميكروفون وابدأ التسجيل"; b.disabled=false;
        toast("الإذن لسه مقفول — اتبع الخطوة 2 فوق (علامة القفل جنب العنوان ← الميكروفون ← سماح)، وبعدين دوس زر التفعيل تاني.");
      }
    });
  });
}

/* إملاء صوتي في خانة — يشتغل لحد ما تدوسي نفس الزر للإيقاف.
 * v8: بيطلب إذن الميكروفون فعليًا أولًا؛ لو مقفول تظهر لوحة التفعيل. */
function dictation(btn, target){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ toast("المتصفح ده مش بيدعم التسجيل الصوتي — جرّبي Chrome أو Edge، واسمحي بالميكروفون."); return; }
  if(btn._rec){ btn._rec.stop(); return; }
  requestMic().then(function(res){
    if(res==="denied"){ showMicPanel(function(){ dictation(btn,target); }); return; }
    if(res==="unavailable"){ toast("مفيش ميكروفون متاح على الجهاز ده — اكتب بدل الصوت."); return; }
    if(res==="busy"){ toast("الميكروفون مشغول في تطبيق تاني — اقفله وجرب تاني."); return; }
    startDictation(btn,target,SR);
  });
}
function startDictation(btn, target, SR){
  var r=new SR(); r.lang="ar-EG"; r.continuous=true; r.interimResults=true;
  var base=target.value?target.value+" ":"";
  btn._rec=r; btn.classList.add("recording"); btn.textContent="⏹ وقّف — بسمعك";
  toast("اتكلم دلوقتي… أنا بسمعك 🎤");
  r.onresult=function(e){
    var final="", interim="";
    for(var i=e.resultIndex;i<e.results.length;i++){
      if(e.results[i].isFinal) final+=e.results[i][0].transcript;
      else interim+=e.results[i][0].transcript;
    }
    target.value=base+final+interim;
  };
  r.onerror=function(ev){
    stopRec(btn);
    if(ev.error==="not-allowed"||ev.error==="service-not-allowed")
      showMicPanel(function(){ dictation(btn,target); });
    else if(ev.error==="no-speech")
      toast("مسمعتش صوت واضح — قرّبي من الميكروفون وجربي تاني.");
    else if(ev.error==="network")
      toast("الإملاء الصوتي محتاج إنترنت — اتأكدي من الاتصال وجربي تاني.");
    else
      toast("تعذّر التسجيل الصوتي — جرّبي الكتابة بدلًا منه.");
  };
  r.onend=function(){ stopRec(btn); };
  try{ r.start(); }catch(e){ stopRec(btn); toast("تعذّر بدء التسجيل — جرّبي تاني."); }
}
function stopRec(btn){
  if(btn._rec){ try{btn._rec.stop();}catch(e){} btn._rec=null; }
  btn.classList.remove("recording"); btn.textContent="🎤 تسجيل صوتي";
}
/* بحث وتنقّل بالصوت: قولي اسم القسم فيروح له — بإذن ميكروفون حقيقي أولًا. */
function voiceNavigate(){
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){ toast("المتصفح ده مش بيدعم البحث الصوتي — جرّبي Chrome أو Edge."); return; }
  requestMic().then(function(res){
    if(res==="denied"){ showMicPanel(function(){ voiceNavigate(); }); return; }
    if(res!=="granted"){ toast("الميكروفون مش متاح دلوقتي — استخدم القائمة الجانبية للتنقل."); return; }
    var r=new SR(); r.lang="ar-EG";
    toast("قولي اسم القسم: مهامي، تركيزي، مشاعري، حياتي، تقدّمي، الإشعارات…");
    r.onresult=function(e){
      var t=e.results[0][0].transcript||"";
      var map={"مهام":"sec-tasks","مهامي":"sec-tasks","تركيز":"sec-focus","التركيز":"sec-focus","مشاعر":"sec-feelings","مشاعري":"sec-feelings","حياة":"sec-life","حياتي":"sec-life","تقدم":"sec-progress","تقدّمي":"sec-progress","إشعار":"notifications","الإشعارات":"notifications","رئيسية":"top","الواجهة":"top"};
      var sec=null, view=null;
      Object.keys(map).forEach(function(k){ if(t.indexOf(k)!==-1){ if(map[k]==="notifications") view="notifications"; else if(map[k]==="top") view="home"; else sec=map[k]; } });
      if(window.RafiqiApp){
        if(view) window.RafiqiApp.showView(view);
        else if(sec) window.RafiqiApp.goSection(sec);
        else window.RafiqiApp.showView("home");
        window.RafiqiApp.say("فتحت لك قسم «"+t+"» ✅");
      }
    };
    r.onerror=function(ev){
      if(ev.error==="not-allowed"||ev.error==="service-not-allowed") showMicPanel(function(){ voiceNavigate(); });
      else toast("مسمعتش صوت واضح — جرّبي تاني.");
    };
    try{ r.start(); }catch(e){ toast("تعذّر بدء البحث الصوتي."); }
  });
}
function toast(msg){
  var old=document.querySelector(".toast"); if(old) old.remove();
  var d=document.createElement("div"); d.className="toast"; d.textContent=msg;
  document.body.appendChild(d);
  setTimeout(function(){ if(d.parentNode) d.remove(); },6000);
}
window.RafiqiVoice={readAloud:readAloud,readPage:readPage,stopReading:stopReading,dictation:dictation,voiceNavigate:voiceNavigate,toast:toast,hasTTS:hasTTS,tryVoicePack:tryVoicePack,requestMic:requestMic,showMicPanel:showMicPanel,hideMicPanel:hideMicPanel};
/* زر ميكروفون تلقائي بجانب كل خانة كتابة (نص/مساحة نص) */
document.addEventListener("DOMContentLoaded",function(){
  document.querySelectorAll("input[type=text], textarea").forEach(function(field){
    if(field.id==="search-input") return; /* البحث له زر بحث صوتي خاص به */
    if(field.closest(".input-mic")) return; /* متغلّفة أصلًا (مثل خانة المحادثة) */
    var wrap=document.createElement("span"); wrap.className="input-mic";
    field.parentNode.insertBefore(wrap,field); wrap.appendChild(field);
    var b=document.createElement("button"); b.type="button"; b.className="mic-btn"; b.textContent="🎤 تسجيل صوتي";
    b.addEventListener("click",function(){ dictation(b,field); });
    wrap.appendChild(b);
  });
});
})();
