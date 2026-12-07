/* رفيقي — supporter.js | دعم الأهل/المعلم: مشاركة OFF افتراضيًا، ملخص + حالة مهام فقط */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
function esc(x){ return window.RafiqiTasks.escapeHtml(x); }
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
var BAND_LABEL={child:"طفل 6-12",teen:"مراهق 13-17",adult:"بالغ 18+"};
function setSharing(on,name,role){
  var s=S(); s.supporter.enabled=!!on; if(name!==undefined) s.supporter.name=name; if(role!==undefined) s.supporter.role=role;
  window.RafiqiStore.save();
  rec("support","حدّث إعدادات المشاركة",on?"مفعّلة":"متوقفة");
}
function supporterSummary(){
  var s=S();
  if(!s.supporter.enabled) return {enabled:false,text:"المشاركة متوقفة. لا يرى الداعم أي شيء."};
  var done=s.tasks.filter(function(t){return t.state==="done";}).length;
  var total=s.tasks.length;
  var open=s.tasks.filter(function(t){return t.state!=="done"&&t.state!=="cancelled";}).map(function(t){return t.title+" — "+window.RafiqiTasks.STATE_LABEL[window.RafiqiTasks.effState(t)];});
  return {enabled:true,for:s.supporter.name||"الداعم",role:s.supporter.role||"",
    text:"ملخص أسبوعي (ملخص فقط — لا محادثات ولا مسودات): أنجز "+done+" من "+total+" مهام. المهام المفتوحة: "+(open.join("؛ ")||"لا شيء — كل شيء منجز 🎉")};
}
function encourage(){
  var s=S(); s.achievements.push({id:window.RafiqiStore.uid("ac"),text:"تشجيع من الداعم: «أنت أقوى مما تظن» 💛",date:new Date().toISOString().slice(0,10)});
  window.RafiqiStore.save(); rec("support","أرسل تشجيعًا"); return "وصل التشجيع! 💛 «أنت أقوى مما تظن» — وسُجّل في سجل إنجازاتك.";
}
/* v5 — تقرير الأهل للطفل (طلب الدكتورة): ملخص أسبوعي فقط — مهام وأسباب
 * وتركيز وأيام نشاط — من غير أي محادثات أو مسودات أو تفريغ أفكار.
 * التقرير يُنشأ عند الطلب فقط (نسخ/واتساب/طباعة)، ولا يُرسل تلقائيًا أبدًا. */
function parentReport(){
  var s=S();
  var done=s.tasks.filter(function(t){return t.state==="done";});
  var notDone=s.tasks.filter(function(t){return t.state==="not_done"||t.incompleteReason;});
  var reasons=window.RafiqiTasks.reasonCounts();
  var logs=(s.dailyLogs||[]).slice(-7);
  var activeDays=logs.length;
  var focusMin=logs.reduce(function(a,l){return a+(l.focusMin||0);},0);
  var lines=[];
  lines.push("تقرير رفيقي الأسبوعي — "+(s.profile.name||"الطفل")+" ("+BAND_LABEL[s.profile.ageBand]+")");
  lines.push("الفترة: آخر 7 أيام");
  lines.push("مهام منجزة: "+done.length+" من "+s.tasks.length);
  lines.push("مهام لم تُكمل: "+notDone.length);
  notDone.forEach(function(t){ lines.push("  • "+t.title+" — السبب: "+(t.incompleteReason||"لم يُسجَّل")); });
  var rk=Object.keys(reasons);
  lines.push("أسباب عدم الإكمال: "+(rk.length?rk.map(function(k){return k+" ("+reasons[k]+")";}).join("، "):"لا أسباب مسجلة"));
  lines.push("دقائق التركيز هذا الأسبوع: "+focusMin);
  lines.push("أيام النشاط المسجلة: "+activeDays+" من 7");
  lines.push("ملاحظة: هذا ملخص فقط — رفيقي لا يشارك المحادثات أو المسودات أو الأفكار الخاصة.");
  return lines.join("\n");
}
function parentReportHTML(){
  var s=S();
  if(s.profile.ageBand!=="child"){
    return "<h3>👨‍👩‍👧 تقرير للأهل</h3><p class='muted'>تقرير الأهل مخصّص للطفل (6-12 سنة). الملف الحالي: "+BAND_LABEL[s.profile.ageBand]+" — غيّري الفئة العمرية للطفل لعرض التقرير.</p>";
  }
  var done=s.tasks.filter(function(t){return t.state==="done";}).length;
  var notDone=s.tasks.filter(function(t){return t.state==="not_done"||t.incompleteReason;});
  var reasons=window.RafiqiTasks.reasonCounts();
  var logs=(s.dailyLogs||[]).slice(-7);
  var focusMin=logs.reduce(function(a,l){return a+(l.focusMin||0);},0);
  var html="<h3>👨‍👩‍👧 تقرير للأهل — أسبوع "+esc(s.profile.name||"الطفل")+"</h3>"
   +"<p class='muted'>ملخص فقط عن الاستخدام — من غير أي محادثات أو مسودات أو تفريغ أفكار. التقرير لا يُرسل تلقائيًا أبدًا؛ أنتِ تختارين إرساله.</p>"
   +"<p>مهام منجزة: <b>"+done+" من "+s.tasks.length+"</b> • مهام لم تُكمل: <b>"+notDone.length+"</b> • دقائق التركيز: <b>"+focusMin+"</b> • أيام النشاط: <b>"+logs.length+" من 7</b></p>"
   +"<h4>مهام لم تُكمل وأسبابها</h4>"
   +(notDone.length?notDone.map(function(t){return "<div class='task'><b>"+esc(t.title)+"</b><br><span class='muted'>السبب: "+esc(t.incompleteReason||"لم يُسجَّل بعد")+"</span></div>";}).join(""):"<p class='muted'>مفيش مهام لم تُكمل هذا الأسبوع — برافو! 🌟</p>")
   +"<h4>أسباب عدم الإكمال</h4>"
   +(Object.keys(reasons).length?"<ul>"+Object.keys(reasons).map(function(k){return "<li>"+esc(k)+" — "+reasons[k]+" مرة</li>";}).join("")+"</ul>":"<p class='muted'>لا أسباب مسجلة بعد.</p>")
   +"<div class='row'><button class='btn' id='pr-copy'>📋 نسخ التقرير</button>"
   +"<button class='btn green' id='pr-wa'>💬 إرسال واتساب</button>"
   +"<button class='btn ghost' id='pr-print'>🖨 طباعة</button></div>"
   +"<pre id='pr-text' style='white-space:pre-wrap;background:#fbfefc;border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:10px'>"+esc(parentReport())+"</pre>";
  return html;
}
window.RafiqiSupporter={setSharing:setSharing,supporterSummary:supporterSummary,encourage:encourage,BAND_LABEL:BAND_LABEL,parentReport:parentReport,parentReportHTML:parentReportHTML};
})();
