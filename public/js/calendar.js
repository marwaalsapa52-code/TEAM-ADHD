/* رفيقي — calendar.js | عرض يوم/أسبوع، المواعيد تصبح مهامًا + تذكيرات، التجميع بتاريخ الاستحقاق الفعلي */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function dayKey(iso){return (iso||"").slice(0,10);}
function fmtDay(iso){
  try{return new Intl.DateTimeFormat("ar-EG",{timeZone:"Africa/Cairo",weekday:"long",day:"numeric",month:"long"}).format(new Date(iso));}
  catch(e){return iso;}
}
function tasksByDay(){
  var map={}; S().tasks.forEach(function(t){ if(!t.due) return; var k=dayKey(t.due); (map[k]=map[k]||[]).push(t); });
  return map;
}
function weekDays(anchor){
  var d=anchor?new Date(anchor):new Date(); d.setHours(0,0,0,0);
  var dow=(d.getDay()+6)%7; d.setDate(d.getDate()-dow); /* الاثنين أول الأسبوع */
  var out=[]; for(var i=0;i<7;i++){var x=new Date(d); x.setDate(d.getDate()+i); out.push(x);} return out;
}
function addAppointment(title,at,important){
  var s=S();
  var ap={id:window.RafiqiStore.uid("a"),title:title,at:at,important:!!important,example:false};
  s.appointments.push(ap);
  /* الموعد يصبح مهمة + تذكير تلقائيًا */
  s.tasks.push({id:window.RafiqiStore.uid("t"),title:title,band:s.profile.ageBand,priority:important?"high":"medium",
    due:at,estMin:60,state:"not_started",appointment:true,example:false});
  window.RafiqiStore.save(); rec("appoint","أضاف موعدًا مهمًا",title); return ap;
}
function renderCalendar(el,mode,anchor){
  if(!el) return;
  var map=tasksByDay();
  if(mode==="day"){
    var d=anchor?new Date(anchor):new Date(); var k=d.toISOString().slice(0,10);
    var list=map[k]||[];
    el.innerHTML="<h3>"+fmtDay(d.toISOString())+"</h3>"+(list.length?list.map(function(t){return window.RafiqiTasks.taskCard(t);}).join(""):'<p class="muted">لا مهام في هذا اليوم. يوم هادئ 🌸</p>');
    return;
  }
  var days=weekDays(anchor);
  el.innerHTML=days.map(function(d){
    var k=d.toISOString().slice(0,10); var list=map[k]||[];
    return '<div class="card"><h3>'+fmtDay(d.toISOString())+'</h3>'
      +(list.length?list.map(function(t){return window.RafiqiTasks.taskCard(t);}).join(""):'<p class="muted">—</p>')+"</div>";
  }).join("");
}
window.RafiqiCalendar={tasksByDay:tasksByDay,weekDays:weekDays,addAppointment:addAppointment,renderCalendar:renderCalendar,fmtDay:fmtDay,dayKey:dayKey};
})();
