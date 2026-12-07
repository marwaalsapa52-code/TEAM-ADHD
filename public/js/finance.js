/* رفيقي — finance.js | ميزانية أسبوعية مرئية + قائمة انتظار 24 ساعة للمشتريات المندفعة */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function setBudget(v){var s=S(); s.finance.weeklyBudget=Math.max(0,parseInt(v,10)||0); window.RafiqiStore.save(); rec("finance","حدّد ميزانية أسبوعية",v+" جنيه");}
function addExpense(label,amount){var s=S(); s.finance.expenses.push({id:window.RafiqiStore.uid("e"),label:label,amount:parseFloat(amount)||0,date:new Date().toISOString().slice(0,10)}); window.RafiqiStore.save(); rec("finance","سجّل مصروفًا",label+" — "+amount+" جنيه");}
function spent(){return S().finance.expenses.reduce(function(a,e){return a+ (parseFloat(e.amount)||0);},0);}
function remaining(){return S().finance.weeklyBudget-spent();}
function addWaiting(label,amount){
  var s=S(); var now=Date.now();
  s.finance.waiting.push({id:window.RafiqiStore.uid("w"),label:label,amount:parseFloat(amount)||0,addedAt:now,waitUntil:now+24*3600*1000});
  window.RafiqiStore.save();
  rec("finance","أجّل مشتريًا 24 ساعة",label);
  return "حطيت «"+label+"» في قائمة الانتظار 24 ساعة. لو بعد يوم لسه عايزاها، اشتريها بهدوء. لو لأ، وفّرتي "+amount+" جنيه 🎉";
}
function waitingLeft(w){
  var ms=w.waitUntil-Date.now(); if(ms<=0) return "انتهت الـ 24 ساعة — قرارك دلوقتي بهدوء 🙂";
  var h=Math.floor(ms/3600000),m=Math.round((ms%3600000)/60000); return "متبقّي "+h+" ساعة و"+m+" دقيقة";
}
function removeWaiting(id){var s=S(); s.finance.waiting=s.finance.waiting.filter(function(x){return x.id!==id;}); window.RafiqiStore.save();}
window.RafiqiFinance={setBudget:setBudget,addExpense:addExpense,spent:spent,remaining:remaining,addWaiting:addWaiting,waitingLeft:waitingLeft,removeWaiting:removeWaiting};
})();
