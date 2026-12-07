/* رفيقي — tracking.js | سجل القياس والتتبّع + صفحة «نتايجي» (v5 — طلب الدكتورة)
 * يسجّل لكل يوم: الطاقة والمزاج، مهام منجزة، مهام لم تُكمل وأسبابها،
 * دقائق وجلسات التركيز، ودقائق السوشيال.
 * التصدير لـ Google Sheets بثلاث طرق:
 *   1) تنزيل CSV جاهز (يُفتح في Google Sheets مباشرة).
 *   2) نسخ البيانات للصقها في شيت موجود.
 *   3) (اختياري) رابط Google Apps Script Web App — زر «إرسال للشيت»
 *      يبعت الصفوف للشيت. الإرسال بوضع no-cors أعمى بطبيعته: المتصفح
 *      لا يستطيع التأكد من وصول الصفوف، فالتأكد يكون من ملف الشيت نفسه.
 * لا يُرسَل أي شيء من غير ضغطة صريحة من المستخدم.
 */
(function(){
"use strict";
function S(){ return window.RafiqiStore.state(); }
function todayISO(){ return new Date().toISOString().slice(0,10); }
function esc(x){ return window.RafiqiTasks.escapeHtml(x); }

function todayStats(){
  var s=S();
  var done=s.tasks.filter(function(t){return t.state==="done";}).length;
  var notDone=s.tasks.filter(function(t){return t.state==="not_done"||t.incompleteReason;});
  var reasons={};
  notDone.forEach(function(t){ if(t.incompleteReason) reasons[t.incompleteReason]=(reasons[t.incompleteReason]||0)+1; });
  return {
    date: todayISO(),
    energy: s.energy, mood: s.mood||"",
    done: done, notDone: notDone.length, reasons: reasons,
    focusMin: s.focus.totalMin||0, focusSessions: s.focus.sessions||0,
    socialMin: s.guardian.todayMin||0
  };
}
function recordDay(){
  var s=S(); var st=todayStats();
  var i=s.dailyLogs.findIndex(function(l){return l.date===st.date;});
  if(i>=0) s.dailyLogs[i]=st; else s.dailyLogs.push(st);
  window.RafiqiStore.save();
  return st;
}
function buildCSV(){
  recordDay();
  var s=S();
  var head=["التاريخ","الطاقة (1-5)","المزاج","مهام منجزة","مهام لم تُكمل","أسباب عدم الإكمال","دقائق التركيز","جلسات التركيز","دقائق السوشيال"];
  var rows=s.dailyLogs.slice().sort(function(a,b){return a.date<b.date?-1:1;}).map(function(l){
    var rs=Object.keys(l.reasons||{}).map(function(k){return k+" ("+l.reasons[k]+")";}).join("؛ ");
    return [l.date,l.energy,l.mood||"",l.done,l.notDone,rs,l.focusMin,l.focusSessions,l.socialMin];
  });
  var csv="\ufeff"+[head].concat(rows).map(function(r){
    return r.map(function(c){ return '"'+String(c==null?"":c).replace(/"/g,'""')+'"'; }).join(",");
  }).join("\n");
  return csv;
}
function exportCSV(){
  var csv=buildCSV();
  var blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
  var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="rafiqi-tracking.csv"; a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
  var n=S().dailyLogs.length;
  if(window.RafiqiApp) window.RafiqiApp.say("اتنزّل ملف القياس ("+n+" يوم مسجل) ✅ افتحيه في Google Sheets: ملف ← استيراد ← رفع الملف.");
  return n;
}
function copyCSV(){
  var csv=buildCSV();
  function done(){ if(window.RafiqiApp) window.RafiqiApp.say("اتنسخت بيانات القياس ✅ الصقيها في أول خلية في Google Sheets."); }
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(csv).then(done,function(){ fallbackCopy(csv); done(); }); }
  else { fallbackCopy(csv); done(); }
}
function fallbackCopy(text){
  var ta=document.createElement("textarea"); ta.value=text; document.body.appendChild(ta);
  ta.select(); try{document.execCommand("copy");}catch(e){} ta.remove();
}
function saveWebhook(url){
  var s=S(); s.sheetWebhook=(url||"").trim(); window.RafiqiStore.save();
  return s.sheetWebhook;
}
function sendToSheet(){
  var s=S();
  var url=(s.sheetWebhook||"").trim();
  if(!url){
    if(window.RafiqiApp) window.RafiqiApp.say("لسه محطيتيش رابط Google Apps Script. حطي الرابط في الخانة واحفظيه، وبعدين دوسي «إرسال للشيت». الشرح خطوة بخطوة موجود تحت الخانة.");
    return false;
  }
  recordDay();
  fetch(url,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain"},body:JSON.stringify({rows:S().dailyLogs})})
  .catch(function(){});
  if(window.RafiqiApp) window.RafiqiApp.say("اتبعَت البيانات للشيت (الإرسال أعمى من المتصفح — افتحي ملف Google Sheets نفسه وتأكدي إن الصفوف وصلت).");
  return true;
}
function resultsHTML(){
  var s=S(); recordDay();
  var logs=s.dailyLogs.slice().sort(function(a,b){return a.date<b.date?-1:1;});
  var notDone=s.tasks.filter(function(t){return t.state==="not_done"||t.incompleteReason;});
  var reasons=window.RafiqiTasks.reasonCounts();
  var html="<h3>📊 نتايجي</h3>"
   +"<p class='muted'>نتائجك محفوظة يوم بيوم — المهام المنجزة، واللي مكملتش وأسبابها — عشان تشوفي تقدّمك الحقيقي من غير لوم.</p>";
  if(logs.length){
    html+="<table><tr><th>اليوم</th><th>الطاقة</th><th>المزاج</th><th>منجزة</th><th>لم تُكمل</th><th>تركيز (دقيقة)</th><th>سوشيال (دقيقة)</th></tr>"
     +logs.map(function(l){return "<tr><td>"+esc(l.date)+"</td><td>"+l.energy+" / 5</td><td>"+esc(l.mood||"—")+"</td><td>"+l.done+"</td><td>"+l.notDone+"</td><td>"+l.focusMin+"</td><td>"+l.socialMin+"</td></tr>";}).join("")+"</table>";
  } else {
    html+="<p class='muted'>لسه مفيش أيام مسجلة — سجّلي أول يوم من زر «سجّل يومي النهاردة» تحت.</p>";
  }
  html+="<details class='more'><summary>أسباب عدم الإكمال المسجلة — عرض المزيد</summary>";
  var rk=Object.keys(reasons);
  html+=rk.length
    ? "<ul>"+rk.map(function(k){return "<li>"+esc(k)+" — "+reasons[k]+" مرة</li>";}).join("")+"</ul>"
    : "<p class='muted'>لسه مفيش أسباب مسجلة — لما مهمة متكملش، دوسي «مكملتش 🌿» واختاري السبب.</p>";
  html+="</details>";
  html+="<h3 style='margin-top:14px'>مهام لم تُكمل</h3>";
  html+=notDone.length
    ? notDone.map(function(t){return "<div class='task'><b>"+esc(t.title)+"</b><br><span class='muted'>السبب: "+esc(t.incompleteReason||"لم يُسجَّل بعد")+"</span> <button class='btn small ghost' onclick=\"RafiqiTasks.askReason('"+t.id+"');RafiqiApp.render()\">سجّل السبب</button> <button class='btn small green' onclick=\"RafiqiTasks.startTask('"+t.id+"')\">نحاول تاني 💪</button></div>";}).join("")
    : "<p class='muted'>مفيش مهام لم تُكمل — برافو! 🌟</p>";
  return html;
}
/* v6 — فلتر لوحة «سجل التتبع» (بحث + فلترة بالتاريخ) — يُحفَظ داخل الوحدة فقط */
var _logFilter={q:"", date:""};
function setLogFilter(f){ if(f.q!==undefined) _logFilter.q=f.q; if(f.date!==undefined) _logFilter.date=f.date; }

/* v6 — لوحة «سجل التتبع»: كل ما يفعله المستخدم يُحفَظ تلقائيًا من أول استخدام
   في السجل الداخلي للتطبيق (قاعدة البيانات المركزية — registry.js) — من غير أي زر
   ولا إرسال. اللوحة تعرض: ملخص المستخدم، بحث وفلترة، سجل الأحداث بوقتها، التقدم اليومي.
   جدول القياس اليومي + تصدير CSV / الإرسال للشيت يبقى خيارًا ثانويًا صغيرًا مطويًا
   في آخر اللوحة فقط (details). */
function trackingHTML(){
  var s=S();
  var html="<h3>📈 سجل التتبع</h3>"
   +"<p class='muted'>كل ما تفعلينه هنا يُحفَظ تلقائيًا من أول استخدام — من غير أي زر ولا إرسال. مهام، تركيز، طاقة ومزاج، فضفضة، محادثات، وقت استخدام — كل حدث بوقته وتاريخه.</p>";
  var hasReg=(typeof window!=="undefined" && window.RafiqiRegistry);
  var me=null, sum=null;
  if(hasReg){ try{ me=window.RafiqiRegistry.currentUser(); sum=window.RafiqiRegistry.userSummary(me.id); }catch(e){ me=null; } }
  if(me){
    html+="<p><b>المستخدم:</b> "+esc(me.name)+" — <b>الرقم:</b> "+esc(me.id)+" — <b>الفئة:</b> "+esc(me.band==="child"?"طفل 6–12":(me.band==="teen"?"مراهق 13–17":"بالغ 18+"))+"</p>"
     +"<div class='chips'><span class='chip'>📅 أيام نشطة: "+sum.activeDays+"</span><span class='chip'>✅ مهام منجزة: "+sum.tasksDone+"</span><span class='chip'>⏱️ دقائق تركيز: "+sum.focusMin+"</span><span class='chip'>🧠 فضفضة: "+sum.dumps+"</span><span class='chip'>💬 محادثات: "+sum.chats+"</span><span class='chip'>🧾 أحداث مسجلة: "+sum.events+"</span></div>";
  }
  /* بحث وفلترة */
  html+="<div class='row' style='margin-top:10px'><input type='text' id='trk-log-q' placeholder='ابحثي بالاسم أو بالرقم أو بكلمة من الحدث' value='"+esc(_logFilter.q)+"' style='max-width:280px'>"
   +"<input type='date' id='trk-log-date' value='"+esc(_logFilter.date)+"' style='max-width:170px'>"
   +"<button class='btn small ghost' id='trk-log-clear'>✕ مسح الفلتر</button></div>";
  /* سجل الأحداث التلقائي */
  if(hasReg && me){
    var evs=window.RafiqiRegistry.getEvents({userId:me.id, q:_logFilter.q, date:_logFilter.date});
    if(!evs.length) html+="<p class='muted' style='margin-top:10px'>لا توجد أحداث مطابقة — جرّبي أي فعل في التطبيق (مهمة، تركيز، فضفضة...) وسيظهر هنا وحده.</p>";
    else{
      html+="<div style='overflow:auto;margin-top:10px'><table><tr><th>الوقت</th><th>القسم</th><th>الحدث</th><th>تفصيل</th></tr>"
       +evs.slice(0,100).map(function(e){
         return "<tr><td>"+esc((e.at||"").slice(0,16).replace("T"," "))+"</td><td>"+esc(window.RafiqiRegistry.catLabel(e.category))+"</td><td>"+esc(e.action)+"</td><td>"+esc(e.detail||"")+"</td></tr>";
       }).join("")+"</table></div>";
      if(evs.length>100) html+="<p class='muted'>معروض أحدث 100 حدث — والباقي في لوحة «قاعدة البيانات» أو بزر التصدير.</p>";
    }
    /* التقدم اليومي */
    var daily=window.RafiqiRegistry.getDaily({userId:me.id, date:_logFilter.date});
    if(daily.length){
      html+="<h3 style='margin-top:14px'>📅 تقدّمي اليومي</h3><div style='overflow:auto'><table><tr><th>اليوم</th><th>أحداث</th><th>مهام منجزة</th><th>دقائق تركيز</th><th>دقائق استخدام</th></tr>"
       +daily.slice(0,30).map(function(r){
         return "<tr><td>"+esc(r.date)+"</td><td>"+r.eventsCount+"</td><td>"+r.tasksDone+"</td><td>"+r.focusMinutes+"</td><td>"+r.usageMinutes+"</td></tr>";
       }).join("")+"</table></div>";
    }
  }else{
    html+="<p class='muted' style='margin-top:10px'>السجل التلقائي غير متاح في هذه النسخة — سيظهر بعد أول استخدام.</p>";
  }
  html+="<p class='muted'>البيانات محفوظة على جهازك أنتِ. التجميع المركزي لبيانات كل المستخدمين في مكان واحد يحتاج Supabase (موجود في التصدير) — وإلا فكل جهاز يحتفظ ببياناته تلقائيًا.</p>";
  /* خيار ثانوي صغير مطوي: جدول القياس اليومي + تصدير CSV / إرسال للشيت */
  var logs=s.dailyLogs.slice().sort(function(a,b){return a.date<b.date?-1:1;});
  html+="<details class='more'><summary>📤 خيارات إضافية: جدول القياس اليومي وتصدير CSV (اختياري)</summary>"
   +"<p class='muted'>سجل القياس اليومي (مهام منجزة/غير منجزة وأسبابها، جلسات تركيز، طاقة ومزاج، وقت سوشيال) — يُحفَظ تلقائيًا كل يوم في التطبيق.</p>"
   +"<div class='row'><button class='btn' id='trk-record'>سجّل يومي النهاردة ✅</button>"
   +"<button class='btn green' id='trk-csv'>⬇ تصدير CSV لـ Google Sheets</button>"
   +"<button class='btn ghost' id='trk-copy'>📋 نسخ البيانات للصق في شيت</button></div>"
   +"<p class='muted' id='trk-status'></p>";
  if(logs.length){
    html+="<table><tr><th>اليوم</th><th>الطاقة</th><th>منجزة</th><th>لم تُكمل</th><th>الأسباب</th><th>تركيز</th></tr>"
     +logs.map(function(l){
       var rs=Object.keys(l.reasons||{}).map(function(k){return esc(k)+" ("+l.reasons[k]+")";}).join("، ");
       return "<tr><td>"+esc(l.date)+"</td><td>"+l.energy+" / 5</td><td>"+l.done+"</td><td>"+l.notDone+"</td><td>"+(rs||"—")+"</td><td>"+l.focusMin+" دقيقة</td></tr>";
     }).join("")+"</table>";
  } else {
    html+="<p class='muted'>لسه مفيش أيام مسجلة — دوسي «سجّل يومي النهاردة».</p>";
  }
  html+="<h3 style='margin-top:14px'>إرسال للشيت (اختياري)</h3>"
   +"<p class='muted'>لو عايزة البيانات تتبعت لشيت Google: 1) افتحي Google Sheets جديد، 2) من قائمة Extensions اختاري Apps Script، 3) الصقي كود بسيط يستقبل الصفوف ويكتبها في الشيت (doPost)، 4) اعملي Deploy كـ Web App وانسخي الرابط هنا. الكود والخطوات الكاملة في supabase/README.md وملف التصميم.</p>"
   +"<label>رابط Google Apps Script Web App (اختياري)</label>"
   +"<input type='text' id='trk-webhook' placeholder='https://script.google.com/macros/s/.../exec' value='"+esc(s.sheetWebhook||"")+"'>"
   +"<div class='row' style='margin-top:8px'><button class='btn' id='trk-save-webhook'>حفظ الرابط</button><button class='btn green' id='trk-send'>📤 إرسال للشيت دلوقتي</button></div>"
   +"<p class='muted'>الإرسال أعمى من المتصفح — التأكد من وصول الصفوف يكون من ملف الشيت نفسه. لا شيء يُرسَل من نفسه أبدًا.</p>"
   +"</details>";
  return html;
}
window.RafiqiTracking={recordDay:recordDay,todayStats:todayStats,buildCSV:buildCSV,exportCSV:exportCSV,copyCSV:copyCSV,
  saveWebhook:saveWebhook,sendToSheet:sendToSheet,resultsHTML:resultsHTML,trackingHTML:trackingHTML,setLogFilter:setLogFilter};
})();
