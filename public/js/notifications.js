/* رفيقي — notifications.js | إشعارات داخل التطبيق فقط (لا Push خارجي) */
(function(){
"use strict";
var MAX_PER_DAY=5, QUIET_START=22, QUIET_END=7;
function S(){return window.RafiqiStore.state();}
function inQuiet(date){
  var h=(date||new Date()).getHours(); return h>=QUIET_START||h<QUIET_END;
}
function todayKey(){return new Date().toISOString().slice(0,10);}
function importantToday(){
  var s=S(); return s.notifications.filter(function(n){return n.important&&n.date===todayKey();}).length;
}
function canSend(important){
  if(inQuiet()) return false;
  if(window.RafiqiFocus&&window.RafiqiFocus.isFocusing()) return false;
  if(S().quietMode) return false;
  if(important&&importantToday()>=MAX_PER_DAY) return false;
  return true;
}
function push(text,opts){
  opts=opts||{}; var s=S();
  if(!canSend(!!opts.important)) return null;
  var n={id:window.RafiqiStore.uid("n"),text:text,important:!!opts.important,kind:opts.kind||"info",
    date:todayKey(),at:new Date().toISOString(),read:false};
  s.notifications.unshift(n); window.RafiqiStore.save();
  if(window.RafiqiApp) window.RafiqiApp.renderBell();
  browserNotify(text);
  return n;
}
/* إشعار نظام المتصفح برّه التبويب — يعمل طالما المتصفح مفتوح.
 * تنبيه صادق: لو المتصفح مقفول تمامًا، لا يصل إشعار (لا يوجد خادم Push خارجي). */
function browserNotify(text){
  try{
    if(!("Notification" in window)) return;
    if(Notification.permission==="granted"){
      new Notification("رفيقي 🌿",{body:text});
    } else if(Notification.permission!=="denied"){
      Notification.requestPermission().then(function(p){
        if(p==="granted") new Notification("رفيقي 🌿",{body:text});
      });
    }
  }catch(e){ /* تجاهل — الإشعار الداخلي يكفي */ }
}
function requestBrowserPermission(){
  try{
    if(!("Notification" in window)){ if(window.RafiqiVoice) window.RafiqiVoice.toast("المتصفح ده مش بيدعم إشعارات النظام."); return; }
    Notification.requestPermission().then(function(p){
      if(window.RafiqiApp) window.RafiqiApp.say(p==="granted"?"تمام! فعّلت إشعارات المتصفح — هتوصلك برّه التبويب طالما المتصفح مفتوح. 🌿":"ماشي، الإشعارات هتفضل داخل التطبيق بس.");
    });
  }catch(e){}
}
function unreadCount(){return S().notifications.filter(function(n){return !n.read;}).length;}
function markAllRead(){var s=S(); s.notifications.forEach(function(n){n.read=true;}); window.RafiqiStore.save();}
function checkOverdue(){
  /* فحص كل دقيقة أثناء فتح الصفحة */
  var s=S();
  s.tasks.forEach(function(t){
    if(!window.RafiqiTasks.isOverdue(t)) return;
    var key="overdue-"+t.id+"-"+((t.priority==="high"||t.appointment)?"once":todayKey());
    if(s.notifCounts&&s.notifCounts[key]) return;
    var isImp=t.priority==="high"||t.appointment;
    /* مهم: مرة واحدة فقط. عادي: مرة واحدة في اليوم */
    var sent=push("⏰ فات موعدها: «"+t.title+"» — مفيش لوم، نعمل خطوة صغيرة دلوقتي؟",{important:isImp,kind:"overdue"});
    if(sent){ s.notifCounts=s.notifCounts||{}; s.notifCounts[key]=1; window.RafiqiStore.save(); }
  });
  /* تذكيرات 10 و 5 دقائق قبل المواعيد المهمة */
  s.appointments.forEach(function(a){
    if(!a.important) return;
    var diff=new Date(a.at).getTime()-Date.now();
    [10,5].forEach(function(m){
      var key="rem-"+a.id+"-"+m;
      if(diff<=m*60000&&diff> (m-1)*60000 && !(s.notifCounts&&s.notifCounts[key])){
        var sent=push("⏰ تذكير: موعدك «"+a.title+"» بعد "+m+" دقائق.",{important:true,kind:"reminder"});
        if(sent){ s.notifCounts=s.notifCounts||{}; s.notifCounts[key]=1; window.RafiqiStore.save(); }
      }
    });
  });
}
function startChecker(){ setInterval(checkOverdue,60000); checkOverdue(); }
window.RafiqiNotif={push:push,unreadCount:unreadCount,markAllRead:markAllRead,checkOverdue:checkOverdue,
  startChecker:startChecker,inQuiet:inQuiet,MAX_PER_DAY:MAX_PER_DAY,browserNotify:browserNotify,requestBrowserPermission:requestBrowserPermission};
})();
