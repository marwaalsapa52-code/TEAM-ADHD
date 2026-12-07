/* رفيقي — calm.js | طوارئ الهدوء + وضع التركيز العميق + احتفال بلا عقاب */
(function(){
"use strict";
var calmTimer=null, calmLeft=60;
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
/* زر طوارئ الهدوء: يخفي كل المهام ويعرض تمرين تنفس دقيقة + مهمة تافهة واحدة */
function openCalm(){
  rec("calm","فتح طوارئ الهدوء","تمرين تنفس دقيقة");
  closeCalm();
  var d=document.createElement("div"); d.className="calm-screen"; d.id="calm-screen";
  d.innerHTML="<h2>طوارئ الهدوء 🌿</h2><p>مفيش مهام دلوقتي. خدي نفس عميق مع الدايرة — شهيق وأنت بتكبر، زفير وأنت بتصغر.</p>"
   +'<div class="breath-circle"></div><p id="calm-count" style="font-size:28px;font-weight:700">60 ثانية</p>'
   +"<p>مهمة واحدة تافهة بس لو تحبي: <b>اشربي كوباية مية 💧</b></p>"
   +'<div class="row" style="justify-content:center"><button class="btn green" id="calm-done">عملتها — نرجع بخطوة صغيرة</button><button class="btn ghost" id="calm-close">إغلاق</button></div>';
  document.body.appendChild(d);
  calmLeft=60;
  calmTimer=setInterval(function(){
    calmLeft--;
    var c=document.getElementById("calm-count"); if(c) c.textContent=calmLeft+" ثانية";
    if(calmLeft<=0){ clearInterval(calmTimer); if(c) c.textContent="خلصت الدقيقة 🌸 — برافو، هدّيتي."; }
  },1000);
  document.getElementById("calm-close").addEventListener("click",closeCalm);
  document.getElementById("calm-done").addEventListener("click",function(){
    closeCalm();
    if(window.RafiqiApp) window.RafiqiApp.say("أهلاً بعودتك — نكمل من مكان ما وقفنا، بخطوة واحدة صغيرة. 💛");
  });
}
function closeCalm(){
  if(calmTimer){ clearInterval(calmTimer); calmTimer=null; }
  var d=document.getElementById("calm-screen"); if(d) d.remove();
}
/* v5 — شاشة استراحة قصيرة (5 دقائق) لمسار «مرهق»: راحة أولًا، من غير لوم */
var restTimer=null, restLeft=300;
function openRest(){
  rec("calm","فتح استراحة قصيرة","5 دقائق");
  closeRest();
  var d=document.createElement("div"); d.className="calm-screen"; d.id="rest-screen";
  d.innerHTML="<h2>مرهق؟ حقك ترتاح 😴</h2><p>مفيش مهام دلوقتي. اشرب ماء، وتمدّد دقيقة، وخلّي المؤقت يعدّ.</p>"
   +'<p id="rest-count" style="font-size:44px;font-weight:800">05:00</p>'
   +"<p>بعد الاستراحة نرجع بخطوة واحدة صغيرة — لو تحبي.</p>"
   +'<div class="row" style="justify-content:center"><button class="btn green" id="rest-done">ارتحت — نرجع بخطوة صغيرة</button><button class="btn ghost" id="rest-close">إغلاق</button></div>';
  document.body.appendChild(d);
  restLeft=300;
  restTimer=setInterval(function(){
    restLeft--;
    var c=document.getElementById("rest-count");
    if(c){ var m=Math.floor(restLeft/60), s=restLeft%60; c.textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0"); }
    if(restLeft<=0){ clearInterval(restTimer); if(c) c.textContent="خلصت الاستراحة 🌸 — برافو، ارتاحت."; }
  },1000);
  document.getElementById("rest-close").addEventListener("click",closeRest);
  document.getElementById("rest-done").addEventListener("click",function(){
    closeRest();
    if(window.RafiqiApp) window.RafiqiApp.say("أهلاً بعودتك — نكمل من مكان ما وقفنا، بخطوة واحدة صغيرة. 💛");
  });
}
function closeRest(){
  if(restTimer){ clearInterval(restTimer); restTimer=null; }
  var d=document.getElementById("rest-screen"); if(d) d.remove();
}
/* وضع التركيز العميق: المهمة الحالية فقط بخط كبير، من غير شريط جانبي ولا أزرار */
function openDeepFocus(){
  var t=window.RafiqiTasks.nextTask();
  rec("calm","فتح تركيز عميق",t?t.title:"");
  document.body.classList.add("deep-focus");
  var d=document.createElement("div"); d.className="deep-task"; d.id="deep-task";
  d.innerHTML="<p class='step-num'>وضع التركيز العميق — مهمة واحدة بس</p>"
   +(t?("<h2>"+window.RafiqiTasks.escapeHtml(t.title)+"</h2><p class='muted'>"+window.RafiqiTasks.fmtCairo(t.due)+" • "+t.estMin+" دقيقة</p><p>الخطوة الأولى: افتحي المطلوب واقرئي أول سطر — دقيقتين بس.</p>")
      :"<h2>لا مهام قادمة 🌸</h2><p>سجّلي مهمة واحدة صغيرة وارجعي هنا.</p>")
   +'<div class="row" style="justify-content:center"><button class="btn green" id="deep-start">ابدأي جلسة 15 دقيقة ▶</button><button class="btn ghost" id="deep-exit">اخرج من التركيز العميق</button></div>';
  var main=document.querySelector("main"); main.prepend(d);
  document.getElementById("deep-start").addEventListener("click",function(){
    if(window.RafiqiFocus) window.RafiqiFocus.start(15, t?t.id:null);
  });
  document.getElementById("deep-exit").addEventListener("click",closeDeepFocus);
}
function closeDeepFocus(){
  document.body.classList.remove("deep-focus");
  var d=document.getElementById("deep-task"); if(d) d.remove();
}
/* احتفال بلا عقاب: نجوم + رسالة عودة، وعمرنا ما بنصفّر عدّاد */
function celebrate(text){
  var d=document.createElement("div"); d.className="toast"; d.style.background="#2E7D5B";
  d.innerHTML="<div class='stars'>⭐⭐⭐</div><div>"+text+"</div>";
  document.body.appendChild(d);
  setTimeout(function(){ if(d.parentNode) d.remove(); },4000);
  if(window.RafiqiApp) window.RafiqiApp.say("برافو! 🎉 "+text+" — أهلاً بعودتك دايمًا، نكمل من مكان ما وقفنا.");
}
window.RafiqiCalm={openCalm:openCalm,closeCalm:closeCalm,openDeepFocus:openDeepFocus,closeDeepFocus:closeDeepFocus,celebrate:celebrate,openRest:openRest,closeRest:closeRest};
})();
