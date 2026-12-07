/* رفيقي — braindump.js | «فضفضة دماغك» Brain-to-Action (v5)
 * رحلة متكاملة مستقلة من 5 شاشات بملء الشاشة:
 *   1) فضفضة حرة (كتابة أو صوت) — من غير ترتيب ولا أسئلة.
 *   2) تحليل هادئ — 3 رسائل قصيرة بالتتابع.
 *   3) خريطة أفكار — دائرة «أفكاري» ومجموعات: الدراسة، المواعيد،
 *      الحياة اليومية، المهام، مشاعري، + «مش متأكد» — كل فكرة قابلة
 *      للتعديل والنقل والحذف، ورفيقي يسأل بدل ما يفترض.
 *   4) اقتراح خطوة أولى واحدة فقط — «يلا نبدأ ❤️» أو «اختار حاجة تانية».
 *   5) تنفيذ وتركيز — المهمة الحالية فقط + مؤقت اختياري + إيقاف مؤقت
 *      + «اتشتت ومحتاج أرجع» (يعرض آخر خطوة) + «خلصت الخطوة».
 * القاعدة الصارمة: لا تُضاف أي مهمة قبل أن يدوس المستخدم «يلا نبدأ» بنفسه.
 * التصنيف قائم على القواعد (كلمات مفتاحية) — وأي فكرة غير مؤكدة تروح
 * لمجموعة «مش متأكد» والمستخدم يصنفها بنفسه.
 * الهوية البصرية: أبيض وأخضر فاتح جدًا، أخضر هادئ، وردي هادئ للمشاعر.
 */
(function(){
"use strict";
function S(){ return window.RafiqiStore.state(); }
function esc(x){ return window.RafiqiTasks.escapeHtml(x); }
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
var overlay=null, screen=1, ideas=[], suggestionIdx=0, focusTimer=null, focusLeft=300, focusPaused=false, currentTask=null;

var GROUPS=[
  {id:"study",  label:"📚 الدراسة",        cls:"g-study"},
  {id:"appt",   label:"📅 المواعيد",       cls:"g-appt"},
  {id:"daily",  label:"🏠 الحياة اليومية", cls:"g-daily"},
  {id:"tasks",  label:"✅ المهام",         cls:"g-tasks"},
  {id:"feel",   label:"💗 مشاعري",        cls:"g-feel"},
  {id:"unsure", label:"❓ مش متأكد",      cls:"g-unsure"}
];
function groupLabel(id){ var g=GROUPS.find(function(x){return x.id===id;}); return g?g.label:id; }

/* تصنيف فكرة واحدة — قواعد كلمات مفتاحية، و«مش متأكد» عند الشك */
function classifyIdea(text){
  var t=(text||"");
  if(/حاسس|متوتر|مشتت|ضغط|قلق|تعبان|زهقان|خايف|مضغوط|حزين|محبط/.test(t)) return "feel";
  if(/امتحان|موعد|الخميس|الجمعة|السبت|الأحد|الاثنين|الثلاثاء|الأربعاء|بكرة|غدًا|الساعة|مناقشة/.test(t)) return "appt";
  if(/مذاكر|محاضر|بحث|درس|واجب|كتاب|مراجعة|فصل/.test(t)) return "study";
  if(/بيت|سوق|أكل|شراء|شاحن|غسيل|ترتيب البيت|احتياجات/.test(t)) return "daily";
  if(/لازم|عايز أ|أريد|أعمل|أخلص|أجهز|أشتري/.test(t)) return "tasks";
  return "unsure";
}
function splitIdeas(text){
  return (text||"").split(/[،,؛;.\n]+/).map(function(x){return x.trim();}).filter(function(x){return x.length>1;});
}
function analyze(text){
  ideas=splitIdeas(text).map(function(t,i){
    return {id:"bd-"+Date.now()+"-"+i, text:t, group:classifyIdea(t)};
  });
  if(!ideas.length) ideas=[{id:"bd-0", text:text.trim(), group:"unsure"}];
  suggestionIdx=0;
}

function open(){
  close();
  screen=1; ideas=[];
  overlay=document.createElement("div"); overlay.className="bd-journey"; overlay.id="bd-journey";
  document.body.appendChild(overlay);
  render();
}
function close(){
  if(focusTimer){ clearInterval(focusTimer); focusTimer=null; }
  if(overlay){ overlay.remove(); overlay=null; }
}
function head(title,sub){
  return "<div class='row' style='justify-content:space-between'><h2 style='margin:0'>"+title+"</h2>"
   +"<button class='btn ghost' onclick='RafiqiBrainDump.close()'>✕ إغلاق</button></div>"
   +(sub?"<p class='muted'>"+sub+"</p>":"");
}
function render(){
  if(!overlay) return;
  if(screen===1) renderDump();
  else if(screen===2) renderAnalyze();
  else if(screen===3) renderMap();
  else if(screen===4) renderSuggest();
  else renderFocus();
}
function renderDump(){
  overlay.innerHTML="<div class='bd-card'>"
   +head("فضفض دماغك ❤️","رفيقي · مساعدك الذكي — مش لازم ترتب أفكارك... احكي كل اللي في دماغك، وأنا هساعدك ننظمه سوا.")
   +"<label>احكيلي اللي شاغل بالك (اختياري)</label>"
   +"<textarea id='bd-text' style='min-height:130px' placeholder='اكتب أفكارك هنا حتى لو مش مترتبة...'></textarea>"
   +"<div class='row' style='margin-top:10px'><button class='btn green' id='bd-mic'>🎤 اضغط واتكلم بدل الكتابة</button></div>"
   +"<p class='muted'>تقدر تتكلم أو تكتب أو تستخدم الطريقتين — مفيش استبيان، ومفيش أسئلة كتير، ومفيش إجبار على الكتابة.</p>"
   +"<div class='row' style='justify-content:center;margin-top:14px'><button class='btn green' id='bd-go' style='padding:14px 28px;font-size:18px'>ابدأ تنظيم أفكاري ▶</button></div></div>";
  document.getElementById("bd-mic").addEventListener("click",function(){
    var ta=document.getElementById("bd-text");
    if(window.RafiqiVoice) window.RafiqiVoice.dictation(this,ta);
  });
  document.getElementById("bd-go").addEventListener("click",function(){
    var t=document.getElementById("bd-text").value.trim();
    if(!t){ if(window.RafiqiApp) window.RafiqiApp.say("اكتب أو اتكلم بأي كلام في بالك — حتى لو مش مترتب. أنا معاكي. 💛"); return; }
    var s=S(); s.brainDump.push({text:t,at:new Date().toISOString()}); window.RafiqiStore.save();
    rec("braindump","فضفضة دماغك",t.slice(0,80));
    analyze(t); screen=2; render();
  });
}
function renderAnalyze(){
  overlay.innerHTML="<div class='bd-card'>"
   +head("رفيقي بيحلل أفكارك 🌿","ثواني بسيطة — وهنرتب كل حاجة سوا.")
   +"<div class='bd-analyze'><div class='bd-pulse'>🧠</div><div id='bd-msgs' style='text-align:right'></div></div>"
   +"<div class='row' style='justify-content:center;margin-top:14px'><button class='btn green' id='bd-to-map' style='display:none'>شوف خريطة أفكاري ▶</button></div></div>";
  var msgs=["فهمت الأفكار اللي شاركتها.","بفصل المهام عن المواعيد والمشكلات.","برتب المعلومات عشان نختار أول خطوة."];
  var box=document.getElementById("bd-msgs");
  msgs.forEach(function(m,i){
    setTimeout(function(){
      if(!overlay || screen!==2) return;
      box.innerHTML+="<p>✅ "+m+"</p>";
      if(i===msgs.length-1){
        var b=document.getElementById("bd-to-map");
        if(b){ b.style.display=""; b.addEventListener("click",function(){ screen=3; render(); }); }
        setTimeout(function(){ if(overlay && screen===2){ screen=3; render(); } },1200);
      }
    }, 900*(i+1));
  });
}
function renderMap(){
  var html="<div class='bd-card'>"+head("خريطة أفكاري 🗺","دي أفكارك منظمة — عدّل أي مجموعة، أو انقل فكرة لمكان تاني، أو احذفها.")
   +"<div class='bd-map'><div class='bd-center'>💭<br>أفكاري</div><div class='bd-groups'>"
   +GROUPS.map(function(g){
     var items=ideas.filter(function(x){return x.group===g.id;});
     return "<div class='bd-group "+g.cls+"'><b>"+g.label+"</b>"
      +(items.length?items.map(function(it){
        return "<div class='bd-idea'>"+esc(it.text)
         +"<div class='row' style='margin-top:4px'>"
         +"<button class='btn small ghost' onclick=\"RafiqiBrainDump.editIdea('"+it.id+"')\">تعديل</button>"
         +"<select onchange=\"RafiqiBrainDump.moveIdea('"+it.id+"',this.value)\"><option value=''>انقل لـ…</option>"
         +GROUPS.map(function(gg){return "<option value='"+gg.id+"'"+(gg.id===g.id?" selected":"")+">"+gg.label+"</option>";}).join("")+"</select>"
         +"<button class='btn small danger' onclick=\"RafiqiBrainDump.delIdea('"+it.id+"')\">حذف</button></div></div>";
      }).join(""):"<p class='muted'>مفيش أفكار هنا.</p>")+"</div>";
   }).join("")+"</div></div>"
   +"<p class='muted'>لو رفيقي مش متأكد من تصنيف فكرة، حطها في «مش متأكد» — صنّفها بنفسك من قائمة النقل.</p>"
   +"<div class='row' style='justify-content:center;margin-top:14px'><button class='btn green' id='bd-to-suggest'>تمام، اختار معايا أول خطوة ▶</button></div></div>";
  overlay.innerHTML=html;
  document.getElementById("bd-to-suggest").addEventListener("click",function(){ screen=4; suggestionIdx=0; render(); });
}
function editIdea(id){
  var it=ideas.find(function(x){return x.id===id;}); if(!it) return;
  var v=prompt("عدّل الفكرة:", it.text);
  if(v!==null && v.trim()){ it.text=v.trim(); render(); }
}
function moveIdea(id,group){
  if(!group) return;
  var it=ideas.find(function(x){return x.id===id;}); if(!it) return;
  it.group=group; render();
}
function delIdea(id){
  ideas=ideas.filter(function(x){return x.id!==id;}); render();
}
function actionable(){
  /* أفكار تنفيذية (دراسة/مهام/مواعيد) أولًا، وبعدها أي فكرة تانية */
  var order=["study","tasks","appt","daily"];
  var out=[];
  order.forEach(function(g){ ideas.forEach(function(it){ if(it.group===g) out.push(it); }); });
  ideas.forEach(function(it){ if(out.indexOf(it)===-1) out.push(it); });
  return out;
}
function renderSuggest(){
  var list=actionable();
  if(!list.length){ overlay.innerHTML="<div class='bd-card'>"+head("رفيقي يختار معايا","")+"<p>مفيش أفكار تنفيذية في الخريطة — ارجعي للفضفضة وضيفي فكرة عملية واحدة.</p><div class='row' style='justify-content:center'><button class='btn' onclick='RafiqiBrainDump.backToDump()'>ارجع للفضفضة</button></div></div>"; return; }
  var it=list[Math.min(suggestionIdx,list.length-1)];
  var step=firstStep(it);
  overlay.innerHTML="<div class='bd-card'>"+head("رفيقي يختار معايا 💛","")
   +"<div class='bd-suggest'><p style='font-size:19px;line-height:1.9'>«رتبنا أفكارك سوا. شايف إن عندنا حاجة مهمة نبدأ بيها، تحب نبدأ؟»</p>"
   +"<div class='bd-step-card'><b style='font-size:21px'>"+esc(it.text)+"</b><br><span class='muted'>"+groupLabel(it.group)+" • 10 دقائق كبداية مقترحة</span><br><span>"+esc(step)+"</span></div>"
   +"<div class='row' style='justify-content:center;margin-top:16px'>"
   +"<button class='btn green' id='bd-start' style='padding:14px 28px;font-size:18px'>يلا نبدأ ❤️</button>"
   +"<button class='btn ghost' id='bd-other'>اختار حاجة تانية</button></div>"
   +"<p class='muted'>أنتِ صاحبة القرار النهائي — رفيقي بيقترح بس، ومفيش حاجة بتتضاف لجدولك من غير موافقتك.</p></div></div>";
  document.getElementById("bd-start").addEventListener("click",function(){
    /* الموافقة الصريحة: دلوقتي بس تتضاف المهمة لجدولك */
    var t=window.RafiqiTasks.addTask({title:it.text, priority: it.group==="study"?"high":"medium", estMin:10, steps:[step]});
    rec("braindump","بدأ أول خطوة من فضفضة",it.text);
    currentTask=t; focusLeft=300; focusPaused=false;
    screen=5; render();
  });
  document.getElementById("bd-other").addEventListener("click",function(){
    suggestionIdx=(suggestionIdx+1)%list.length; render();
  });
}
function firstStep(it){
  var t=it.text||"";
  if(/مذاكر|محاضر|درس|مراجعة|كتاب/.test(t)) return "هنفتح الكتاب ونحدد أول جزء فقط — صفحة واحدة، 5 دقائق.";
  if(/بحث|مشروع/.test(t)) return "هنفتح الملف ونكتب العنوان وأول سطرين بس.";
  if(/امتحان|موعد/.test(t)) return "هنجهز اللي محتاجينه للموعد في 10 دقائق — ورقة وقلم وخطة صغيرة.";
  if(/بيت|سوق|شراء|شاحن/.test(t)) return "هنعمل أصغر جزء بس — حاجة واحدة من القايمة.";
  return "هنبدأ بأصغر جزء فيها — دقيقتين بس، وبعدها نرتاح لو تحبي.";
}
function renderFocus(){
  var t=currentTask;
  overlay.innerHTML="<div class='bd-card bd-focus'>"+head("وضع التنفيذ والتركيز 🎯","خطوة واحدة بس — دي أبسط شاشة في التطبيق كله.")
   +(t?("<h2 style='font-size:26px'>"+esc(t.title)+"</h2><p class='muted'>"+esc(firstStep({text:t.title}))+"</p>"):"<h2>لا مهمة حالية</h2>")
   +"<div class='timer' id='bd-clock'>05:00</div>"
   +"<p class='muted' id='bd-focus-state'>مؤقت اختياري — دوسي إيقاف مؤقت لو احتجتي.</p>"
   +"<div class='row' style='justify-content:center;margin-top:14px'>"
   +"<button class='btn ghost' id='bd-pause'>⏸ إيقاف مؤقت</button>"
   +"<button class='btn' id='bd-distracted'>😵‍💫 اتشتت ومحتاج أرجع</button>"
   +"<button class='btn green' id='bd-done'>خلصت الخطوة ❤️</button></div>"
   +"<p class='muted' id='bd-last-step' style='display:none;margin-top:12px'></p></div>";
  startFocusTimer();
  document.getElementById("bd-pause").addEventListener("click",function(){
    focusPaused=!focusPaused;
    this.textContent=focusPaused?"▶ كمّلي":"⏸ إيقاف مؤقت";
    var st=document.getElementById("bd-focus-state");
    if(st) st.textContent=focusPaused?"واقفة مؤقتًا — خدي نفس.":"مؤقت شغال — خطوة واحدة بس.";
  });
  document.getElementById("bd-distracted").addEventListener("click",function(){
    focusPaused=true;
    var b=document.getElementById("bd-pause"); if(b) b.textContent="▶ كمّلي";
    var last=document.getElementById("bd-last-step");
    if(last){ last.style.display="block"; last.innerHTML="آخر خطوة كنتِ بتعمليها: <b>"+esc(t?firstStep({text:t.title}):"—")+"</b> — ارجعي لها بهدوء، دقيقة واحدة بس. 💛"; }
    if(window.RafiqiApp) window.RafiqiApp.say("اتشتتِ؟ عادي جدًا. آخر خطوة كانت قدامك فوق — ارجعي لها بهدوء، دقيقة واحدة بس.");
  });
  document.getElementById("bd-done").addEventListener("click",function(){
    if(focusTimer){ clearInterval(focusTimer); focusTimer=null; }
    if(t) window.RafiqiTasks.completeTask(t.id);
    rec("braindump","خلص خطوة من فضفضة",t?t.title:"");
    overlay.innerHTML="<div class='bd-card' style='text-align:center'>"+head("خلصت أول خطوة 🎉","")
     +"<div class='stars'>⭐⭐⭐</div><p style='font-size:19px'>برافو! عملتِ أول خطوة فعلية — وده أصعب جزء. أهلاً بعودتك دايمًا، نكمل من مكان ما وقفنا.</p>"
     +"<div class='row' style='justify-content:center'><button class='btn green' onclick='RafiqiBrainDump.close()'>تمام، ارجع للوحة 🌸</button></div></div>";
  });
}
function startFocusTimer(){
  if(focusTimer) clearInterval(focusTimer);
  focusLeft=300;
  var clock=document.getElementById("bd-clock");
  focusTimer=setInterval(function(){
    if(!overlay) { clearInterval(focusTimer); focusTimer=null; return; }
    if(focusPaused) return;
    focusLeft--;
    if(clock){ var m=Math.floor(Math.max(0,focusLeft)/60), s=Math.max(0,focusLeft)%60; clock.textContent=String(m).padStart(2,"0")+":"+String(s).padStart(2,"0"); }
    if(focusLeft<=0){
      clearInterval(focusTimer); focusTimer=null;
      var st=document.getElementById("bd-focus-state");
      if(st) st.textContent="خلصت الـ 5 دقائق 🎉 — تحبي تكملي ولا كفاية كده؟";
    }
  },1000);
}
function backToDump(){ screen=1; render(); }
window.RafiqiBrainDump={open:open,close:close,editIdea:editIdea,moveIdea:moveIdea,delIdea:delIdea,backToDump:backToDump,classifyIdea:classifyIdea,analyze:analyze};
})();
