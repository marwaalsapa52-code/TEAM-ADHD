/* رفيقي — tasks.js | مهام: CRUD + دورة حياة 8 حالات + إضافة ثلاثية */
(function(){
"use strict";
var STATES=["not_started","in_progress","paused","saved_place","done","postponed","cancelled","overdue","not_done"];
var STATE_LABEL={not_started:"لم تبدأ",in_progress:"قيد التنفيذ",paused:"متوقفة مؤقتًا",saved_place:"محفوظ مكانها",done:"منجزة ✅",postponed:"مؤجلة",cancelled:"ملغاة",overdue:"فات موعدها ⏰",not_done:"لم تُكمل 🌿"};
/* v5 — أسباب عدم الإكمال (طلب الدكتورة): تُحفظ مع المهمة وتظهر في نتايجي والتقرير وسجل القياس */
var INCOMPLETE_REASONS=["نسيت","كان صعب","اتشتت","مفيش وقت","تعبان","سبب تاني"];
function markNotDone(id,reason){
  var t=updateTask(id,{state:"not_done",incompleteReason:reason||""});
  if(t && window.RafiqiApp) window.RafiqiApp.render();
  return t;
}
function setIncompleteReason(id,reason){
  var s=S(); var t=s.tasks.find(function(x){return x.id===id;}); if(!t) return null;
  t.incompleteReason=reason||"";
  if(t.state==="done"||t.state==="cancelled"){ /* السبب يتسجل حتى لو الحالة اتغيرت بعدين */ }
  else if(t.state!=="not_done"){ t.state="not_done"; }
  window.RafiqiStore.save(); return t;
}
function reasonCounts(){
  var s=S(); var c={};
  s.tasks.forEach(function(t){ if(t.incompleteReason){ c[t.incompleteReason]=(c[t.incompleteReason]||0)+1; } });
  return c;
}
var PRI={high:"عاجلة",medium:"مهمة",low:"يمكن تأجيلها"};
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function fmtCairo(iso){
  try{return new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",weekday:"long",day:"numeric",month:"long",year:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(iso));}
  catch(e){return iso;}
}
function isOverdue(t){ return t.state!=="done"&&t.state!=="cancelled"&&t.due&&new Date(t.due).getTime()<Date.now(); }
function effState(t){ return isOverdue(t)?"overdue":t.state; }
function addTask(data){
  var s=S(); var t={id:window.RafiqiStore.uid("t"),title:data.title,band:data.band||s.profile.ageBand,
    priority:data.priority||"medium",due:data.due||"",estMin:data.estMin||15,state:"not_started",
    steps:data.steps||[],example:false,createdAt:new Date().toISOString()};
  s.tasks.push(t); window.RafiqiStore.save(); rec("tasks","أضاف مهمة جديدة",t.title); return t;
}
function updateTask(id,patch){var s=S();var t=s.tasks.find(function(x){return x.id===id;});if(t){Object.assign(t,patch);window.RafiqiStore.save();}return t;}
function deleteTask(id){var s=S();s.tasks=s.tasks.filter(function(x){return x.id!==id;});window.RafiqiStore.save();}
function setState(id,st){return updateTask(id,{state:st});}
function filterTasks(filter){
  var s=S(); var now=new Date(); var today=now.toISOString().slice(0,10);
  return s.tasks.filter(function(t){
    if(filter==="today") return (t.due||"").slice(0,10)===today;
    if(filter==="overdue") return isOverdue(t);
    if(filter==="very") return t.priority==="high";
    return true;
  });
}
/* الاقتراح الذكي من نص حر — يستخرج مهامًا ولا يضيف شيئًا أبدًا قبل المراجعة */
function suggestFromText(text){
  var parts=(text||"").split(/[،,؛;.\n]+/).map(function(x){return x.trim();}).filter(Boolean);
  var out=[];
  parts.forEach(function(p,i){
    var pri=/مهم|ضروري|لازم|امتحان|محاضرة/.test(p)?"high":(/بكرة|غدًا|غدا/.test(p)?"medium":"low");
    var steps=[];
    if(p.length>12){steps=["افتحي المطلوب واقرئي أول سطر","جهّزي الأدوات","اشتغلي 10 دقائق فقط"];}
    out.push({title:p,priority:pri,due:"",estMin:pri==="high"?60:30,steps:steps,selected:true});
  });
  if(!out.length) out.push({title:text,priority:"medium",due:"",estMin:30,steps:[],selected:true});
  return out.slice(0,8);
}
function addSuggested(list){
  var added=[];
  list.filter(function(x){return x.selected;}).forEach(function(x){added.push(addTask(x));});
  if(added.length) rec("tasks","أضاف مهام مقترحة",added.length+" مهمة");
  return added;
}
function nextTask(){
  var s=S(); var open=s.tasks.filter(function(t){return t.state!=="done"&&t.state!=="cancelled"&&t.due;});
  open.sort(function(a,b){return new Date(a.due)-new Date(b.due);}); return open[0]||null;
}
function countdown(due){
  var ms=new Date(due).getTime()-Date.now(); if(ms<=0) return "فات موعدها";
  var h=Math.floor(ms/3600000), m=Math.round((ms%3600000)/60000);
  if(h>=24) return "بعد "+Math.floor(h/24)+" يوم و"+(h%24)+" ساعة";
  if(h>0) return "بعد "+h+" ساعة و"+m+" دقيقة";
  return "بعد "+m+" دقيقة";
}
function taskCard(t){
  var st=effState(t);
  var ex=t.example?' <span class="pill">مثال</span>':"";
  var reason=t.incompleteReason?'<div class="muted">السبب: <b>'+escapeHtml(t.incompleteReason)+'</b></div>':"";
  return '<div class="task '+(st==="done"?"done":"")+'" data-id="'+t.id+'">'
   +'<div class="t">'+escapeHtml(t.title)+'</div>'
   +'<div class="muted">'+(t.due?("📅 "+fmtCairo(t.due)+" • "+countdown(t.due)):"بدون موعد")+' • ⏱ '+t.estMin+' دقيقة • '+STATE_LABEL[st]+'</div>'
   +reason
   +'<div class="row"><span class="pill '+t.priority+'">'+PRI[t.priority]+'</span>'+ex
   +(t.steps&&t.steps.length?'<span class="pill">'+t.steps.length+' خطوات</span>':"")
   +'</div>'
   +(t.steps&&t.steps.length?'<ol class="muted">'+t.steps.map(function(x){return "<li>"+escapeHtml(x)+"</li>";}).join("")+"</ol>":"")
   +'<div class="row">'
   +'<button class="btn small" onclick="RafiqiTasks.startTask(\''+t.id+'\')">ابدأها الآن</button>'
   +'<button class="btn small green" onclick="RafiqiTasks.breakDownTask(\''+t.id+'\');RafiqiApp.render()">🧩 كسّرها</button>'
   +'<button class="btn small ghost" onclick="RafiqiTasks.completeTask(\''+t.id+'\')">تمت ✅</button>'
   +'<button class="btn small ghost" onclick="RafiqiTasks.savePlace(\''+t.id+'\')">احفظ مكاني</button>'
   +'<button class="btn small ghost" onclick="RafiqiTasks.setState(\''+t.id+'\',\'postponed\')">تأجيل</button>'
   +'<button class="btn small ghost" onclick="RafiqiTasks.askReason(\''+t.id+'\')">مكملتش 🌿</button>'
   +'<button class="btn small danger" onclick="RafiqiTasks.deleteTask(\''+t.id+'\')">حذف</button>'
   +'</div><div id="reason-'+t.id+'" style="margin-top:8px"></div></div>';
}
/* سؤال السبب: يظهر أزرار الأسباب داخل بطاقة المهمة، ويحفظ السبب معها */
function askReason(id){
  var box=document.getElementById("reason-"+id); if(!box) return;
  box.innerHTML="<p class='muted'>إيه اللي حصل؟ اختاري السبب — مفيش لوم، ده عشان نفهم ونحسّن الخطة:</p><div class='row'>"
    +INCOMPLETE_REASONS.map(function(r){return "<button class='btn small ghost' onclick=\"RafiqiTasks.saveReason('"+id+"','"+r+"')\">"+r+"</button>";}).join("")
    +"</div>";
}
function saveReason(id,reason){
  var t=setIncompleteReason(id,reason);
  if(t) rec("tasks","مهمة لم تُكمل — السبب: "+reason,t.title);
  if(t && window.RafiqiApp){ window.RafiqiApp.say("تمام، سجّلت إن «"+t.title+"» مكملتش عشان: "+reason+". مفيش لوم خالص — هناخد ده في الاعتبار في الخطة الجاية. 💛"); window.RafiqiApp.render(); }
}
function escapeHtml(x){return String(x||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
/* كسّر المهمة الكبيرة: خطوات صغيرة جدًا كقائمة مراجعة */
function breakDownTask(id){
  var s=S(); var t=s.tasks.find(function(x){return x.id===id;}); if(!t) return [];
  var title=t.title||"";
  var steps;
  if(/رياض|حساب/.test(title)) steps=["افتح كتاب الرياضيات على أول صفحة ناقصة","اقرأ أول مسألة بس","حلّ مسألة واحدة","علّم على الصفحة وارتح دقيقة"];
  else if(/علوم/.test(title)) steps=["افتح كتاب العلوم على أول صفحة ناقصة","اقرأ صفحة واحدة بس — 5 دقائق","لخّص الصفحة في سطر واحد","اقرأ السطر بصوت عالٍ"];
  else if(/بحث|مشروع/.test(title)) steps=["افتح ملف البحث","اكتب العنوان وأول سطرين بس","جهّز المصادر في قائمة","اكتب فقرة واحدة"];
  else if(/ترتيب|نظّف|نظف/.test(title)) steps=["اختار ركن واحد بس","رتّب 5 أشياء منه","حط كل حاجة في مكانها","خد نفس — خلصت الركن"];
  else steps=["افتح المطلوب واقرأ أول سطر","جهّز الأدوات","اشتغل دقيقتين بس","علّم أول خطوة منجزة ✅"];
  t.steps=steps; window.RafiqiStore.save(); rec("tasks","قسّم مهمة كبيرة",t.title); return steps;
}
function startTask(id){
  var t=updateTask(id,{state:"in_progress"});
  if(t){ rec("tasks","بدأ مهمة",t.title); }
  if(t&&window.RafiqiApp) window.RafiqiApp.say("تمام! نبدأ «"+t.title+"» بخطوة صغيرة: دقيقتين بس، وبعدها نرتاح لو تحبي. 💪");
  if(window.RafiqiApp) window.RafiqiApp.render();
}
function completeTask(id){
  var t=updateTask(id,{state:"done"});
  if(t){
    rec("tasks","أنجز مهمة",t.title);
    var s=S(); s.achievements.push({id:window.RafiqiStore.uid("ac"),text:"أنجزت: "+t.title,date:new Date().toISOString().slice(0,10)}); window.RafiqiStore.save();
    if(window.RafiqiCalm) window.RafiqiCalm.celebrate("أنجزتِ «"+t.title+"»! 🎉");
  }
  if(window.RafiqiApp) window.RafiqiApp.render();
}
function savePlace(id){
  var s=S(); var t=s.tasks.find(function(x){return x.id===id;}); if(!t) return;
  updateTask(id,{state:"saved_place"});
  s.savedPlace={taskId:id,note:"توقفت هنا — نكمل بخطوة صغيرة",at:new Date().toISOString()};
  window.RafiqiStore.save();
  rec("tasks","حفظ مكانه",t.title);
  if(window.RafiqiApp) window.RafiqiApp.say("حفظت مكانك في «"+t.title+"». وقت ما تحبي، اضغطي «نكمل من هنا» ونرجع بخطوة واحدة صغيرة. 🌸");
  if(window.RafiqiApp) window.RafiqiApp.render();
}
window.RafiqiTasks={STATES:STATES,STATE_LABEL:STATE_LABEL,PRI:PRI,fmtCairo:fmtCairo,isOverdue:isOverdue,effState:effState,
  addTask:addTask,updateTask:updateTask,deleteTask:deleteTask,setState:setState,filterTasks:filterTasks,
  suggestFromText:suggestFromText,addSuggested:addSuggested,nextTask:nextTask,countdown:countdown,
  taskCard:taskCard,escapeHtml:escapeHtml,startTask:startTask,savePlace:savePlace,
  breakDownTask:breakDownTask,completeTask:completeTask,
  INCOMPLETE_REASONS:INCOMPLETE_REASONS,markNotDone:markNotDone,setIncompleteReason:setIncompleteReason,
  askReason:askReason,saveReason:saveReason,reasonCounts:reasonCounts};
})();
