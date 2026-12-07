/* رفيقي — dailylife.js | الحياة اليومية: أغراضي، روتين، قوائم، انتقالات، هدوء، إعادة ضبط */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function whereIs(item){
  var s=S(); var v=s.daily.items[item];
  if(v) return "«"+item+"» موجودة في: "+v+" 🙂";
  return "مش مسجلة مكان «"+item+"» بعد — قولي لي مكانها وأنا أحفظه لك.";
}
function setPlace(item,place){var s=S(); s.daily.items[item]=place; window.RafiqiStore.save();}
function toggleChecklist(listName,idx){
  var s=S(); s.daily[listName]=s.daily[listName]||[];
  var key=listName+":"+idx; s.daily.checked=s.daily.checked||{};
  s.daily.checked[key]=!s.daily.checked[key]; window.RafiqiStore.save(); return s.daily.checked[key];
}
function isChecked(listName,idx){var s=S(); return !!(s.daily.checked&&s.daily.checked[listName+":"+idx]);}
function setWeeklyGoal(g){var s=S(); s.daily.weeklyGoal=g; window.RafiqiStore.save(); rec("tasks","حدّد هدف الأسبوع",(g||"").slice(0,60));}
function transition(from,to){
  return "انتقال من «"+from+"» إلى «"+to+"»: خطوة واحدة — جهّزي أدوات «"+to+"» في دقيقة، واحفظي مكانك في «"+from+"» لو لسه مخلصتش. جاهزة؟";
}
function resetRitual(){
  rec("calm","عمل طقس إعادة ضبط","دقيقتان");
  return "طقس إعادة الضبط (دقيقتان): 1) اشربي ماء 2) رتّبي مكانك بسرعة 3) اختاري حاجة واحدة بس للساعة الجاية. بداية جديدة، من غير لوم. 🌸";
}
window.RafiqiDaily={whereIs:whereIs,setPlace:setPlace,toggleChecklist:toggleChecklist,isChecked:isChecked,setWeeklyGoal:setWeeklyGoal,transition:transition,resetRitual:resetRitual};
})();
