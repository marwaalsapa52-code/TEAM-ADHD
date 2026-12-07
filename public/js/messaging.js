/* رفيقي — messaging.js | صياغة رسائل + وقفة هدوء دقيقة + مسودة غاضبة لا تُرسل أبدًا */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function draftMessage(to,text,angry){
  var s=S();
  var d={id:window.RafiqiStore.uid("d"),to:to,text:text,kind:angry?"angry":"calm",createdAt:new Date().toISOString()};
  s.messages.drafts.push(d); window.RafiqiStore.save(); rec("support","صاغ رسالة",to); return d;
}
function calmPauseSeconds(){return 60;}
/* المسودة الغاضبة لا تُرسل: الدالة الوحيدة للإرسال ترفضها صراحة */
function canSend(draft){ return draft&&draft.kind!=="angry"; }
function sendDraft(id){
  var s=S(); var d=s.messages.drafts.find(function(x){return x.id===id;});
  if(!d) return {ok:false,msg:"المسودة غير موجودة."};
  if(!canSend(d)) return {ok:false,msg:"هذه مسودة غاضبة — لا تُرسل أبدًا. خذي وقتك، واكتبي نسخة هادئة بدلًا منها. 💛"};
  /* لا إرسال فعلي خارجي في النسخة المستقلة: نعرض النص للنسخ فقط */
  rec("support","أرسل رسالة هادئة",d.to);
  return {ok:true,msg:"المسودة الهادئة جاهزة للنسخ والإرسال بنفسك (لا يوجد إرسال تلقائي في هذه النسخة). خذي دقيقة هدوء أولًا — المؤقت بالأسفل."};
}
function addLateReminder(person,about){var s=S(); s.messages.lateReminders.push({id:window.RafiqiStore.uid("l"),person:person,about:about,due:new Date().toISOString().slice(0,10)}); window.RafiqiStore.save();}
function removeLateReminder(id){var s=S(); s.messages.lateReminders=s.messages.lateReminders.filter(function(x){return x.id!==id;}); window.RafiqiStore.save();}
window.RafiqiMessaging={draftMessage:draftMessage,canSend:canSend,sendDraft:sendDraft,calmPauseSeconds:calmPauseSeconds,addLateReminder:addLateReminder,removeLateReminder:removeLateReminder};
})();
