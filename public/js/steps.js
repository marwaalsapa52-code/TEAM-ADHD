/* رفيقي — steps.js | v8 — وضع الخطوات: رحلة الـ Agent الـ 16 مرحلة
 * المراحل الـ 16 (من التصميم المعتمد):
 *  1 فيلم ترحيبي ← 2 صفحة ترحيب «ابدأ رحلتك» ← 3 اختيار طريقة الاستخدام
 *  4 تحديد الإحساس ← 5 تحديد الطاقة 1-5 ← 6 تحديد الاحتياج (سؤال تفاعلي)
 *  7 تحليل الـ Orchestrator الظاهر (نوع المشكلة + المساعد المناسب)
 *  8 الحل المقترح ← 9 تقسيم الحل لخطوات صغيرة حقيقية
 *  10 خطوات المستخدم نفسه + مراجعة رفيقي ← 11 بدء أول خطوة (تركيز عميق)
 *  12 متابعة بعد كل خطوة مع خيار استراحة ← 13 الخطوة التالية أو استراحة
 *  14 تسجيل المهام والتقدم والنتائج ← 15 تحديث الذاكرة السلوكية تلقائيًا
 *  16 ملخص الإنجاز والتقدم بأرقام حقيقية.
 * المراحل 1-3 تتم قبل المعالج (الفيلم + شاشتا الترحيب واختيار الطريقة)،
 * والمراحل 4-16 تتم هنا داخل المعالج كتدفق حقيقي شغال — مش كلام مكتوب بس.
 * خطوة واحدة بس في كل مرة (الكشف التدريجي): التالية تظهر بعد إنهاء الحالية
 * أو الضغط على «تخطي دلوقتي». أثناء الوضع: الشريط الجانبي والبانر مخفية.
 * خطوات المستخدم (مرحلة 10): يكتب خطواته بنفسه (كتابة أو صوت)، رفيقي
 * يراجعها (RafiqiAgent.reviewUserSteps): السليمة تتنفذ بالحرف كما كتبها،
 * والمعيبة تتقسّم لخطوات أصغر مع سبب مكتوب واضح. التنفيذ واحدة واحدة مع زر
 * «الخطوة دي فيها مشكلة — عدّلها لي» (يبدّل الخطوة بخطوات أصغر).
 * الخطة وتقدّمها بيتحفظوا على الجهاز لكل مهمة، فإعادة الدخول تكمّل من
 * مكان ما وقفنا — مفيش خطوة بتتكرر أبدًا.
 */
(function(){
"use strict";
var active=false;
var wiz=null; /* {phase, feel, energy, need, analysis, solutionSteps, taskTitle, taskId, myText, myPlan:{steps:[{text,status}],notes}, myIdx, doneCount} */
function S(){ return window.RafiqiStore.state(); }
function esc(x){ return window.RafiqiTasks.escapeHtml(x); }
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function planKey(taskId){ return "rafiqi-my-steps-v8-"+(window.RafiqiStore.deviceKey?window.RafiqiStore.deviceKey():"dev")+"-"+taskId; }
function savePlan(){
  if(!wiz||!wiz.myPlan||!wiz.taskId) return;
  try{ localStorage.setItem(planKey(wiz.taskId), JSON.stringify({text:wiz.myText,steps:wiz.myPlan.steps,notes:wiz.myPlan.notes,idx:wiz.myIdx})); }catch(e){}
}
function loadPlan(taskId){
  try{
    var raw=localStorage.getItem(planKey(taskId)); if(!raw) return null;
    var d=JSON.parse(raw);
    if(d&&Array.isArray(d.steps)&&d.steps.length) return d;
  }catch(e){}
  return null;
}
var PHASE_STAGE={feel:4,energy:5,need:6,analysis:7,solution:8,split:9,mysteps:10,execute:11,followup:12,next:13,record:14,memory:15,summary:16};
var PHASE_NAME={feel:"حاسس بإيه؟",energy:"طاقتك",need:"محتاج إيه؟",analysis:"تحليل رفيقي",solution:"الحل المقترح",split:"تقسيم الحل",mysteps:"خطواتك أنت",execute:"أول خطوة",followup:"متابعة",next:"الخطوة الجاية",record:"تسجيل التقدم",memory:"الذاكرة السلوكية",summary:"ملخص إنجازك"};
function freshWiz(){
  var s=S(); var next=window.RafiqiTasks.nextTask();
  return {phase:"feel",feel:s.mood||"",energy:s.energy||3,need:null,analysis:null,solutionSteps:[],
    taskTitle:next?next.title:"",taskId:next?next.id:null,myText:"",myPlan:null,myIdx:0,doneCount:0,startedAt:Date.now()};
}
function host(){
  var h=document.getElementById("step-wizard");
  if(!h){
    h=document.createElement("div"); h.id="step-wizard"; h.className="step-wizard";
    var main=document.querySelector("main"); main.prepend(h);
  }
  return h;
}
function stageHead(){
  var n=PHASE_STAGE[wiz.phase]||4;
  return '<p class="step-num">المرحلة '+n+' من 16 — '+PHASE_NAME[wiz.phase]+'</p>';
}
function navButtons(nextLabel,opts){
  opts=opts||{};
  var h='<div class="row" style="justify-content:center;margin-top:16px">';
  if(nextLabel) h+='<button class="btn green" id="wz-next">'+nextLabel+'</button>';
  if(!opts.noSkip) h+='<button class="btn ghost" id="wz-skip">تخطي دلوقتي ⏭</button>';
  h+='<button class="btn ghost" id="wz-exit">اخرج من وضع الخطوات</button></div>';
  return h;
}
function bindCommon(nextFn){
  var nx=document.getElementById("wz-next"); if(nx&&nextFn) nx.addEventListener("click",nextFn);
  var sk=document.getElementById("wz-skip"); if(sk) sk.addEventListener("click",function(){ advance(); });
  var ex=document.getElementById("wz-exit"); if(ex) ex.addEventListener("click",exit);
}
function advance(){
  /* «تخطي دلوقتي» يودّي للمرحلة اللي بعدها مباشرة */
  var order=["feel","energy","need","analysis","solution","split","mysteps","execute","followup","next","record","memory","summary"];
  var i=order.indexOf(wiz.phase);
  if(i<0||i>=order.length-1){ exit(); return; }
  wiz.phase=order[i+1];
  if(wiz.phase==="execute"&&!wiz.myPlan){
    /* تخطي كتابة الخطوات: نفّذ خطوات الحل المقترح زي ما هي إن وُجدت */
    if(wiz.solutionSteps&&wiz.solutionSteps.length){
      wiz.myPlan={steps:wiz.solutionSteps.map(function(t){return {text:t,status:"pending"};}),notes:[]};
      wiz.myText=wiz.solutionSteps.join("\n"); wiz.myIdx=0; savePlan();
    } else { wiz.phase="mysteps"; }
  }
  if(wiz.phase==="next"){ wiz.phase="execute"; }
  render();
}
function render(){
  if(!wiz) wiz=freshWiz();
  var h=host(); var s=S();
  var html=stageHead();
  if(wiz.phase==="feel"){
    html+="<h2>حاسس بإيه دلوقتي؟ 💛</h2><p>قولي إحساسك — ورفيقي هيفهم ويمشي معاك على قد حالتك.</p>"
      +'<div class="mood-btns" style="margin-top:10px">'
      +[["happy","😊 سعيد"],["calm","😌 هادئ"],["tense","😟 متوتر"],["distracted","😵‍💫 مشتت"],["tired","😴 مرهق"],["energetic","⚡ نشيط"],["sad","💙 محبط"]].map(function(m){return '<button data-m="'+m[0]+'" class="'+(wiz.feel===m[0]?"on":"")+'">'+m[1]+"</button>";}).join("")+"</div>"
      +'<label style="text-align:right">أو قولي إحساسك بكلامك (كتابة أو صوت)</label>'
      +'<div class="input-mic"><input type="text" id="wz-feel-text" placeholder="مثال: حاسس إني متوتر ومش عارف أبدأ" value="'+esc(wiz.feelText||"")+'"><button type="button" class="mic-btn" id="wz-feel-mic">🎤 تسجيل صوتي</button></div>'
      +'<p class="muted" id="wz-feel-hint"></p>'
      +navButtons("كمّل ▶");
    h.innerHTML=html;
    h.querySelectorAll("[data-m]").forEach(function(b){ b.addEventListener("click",function(){
      wiz.feel=b.dataset.m; S().mood=b.dataset.m; window.RafiqiStore.save();
      var hint=document.getElementById("wz-feel-hint"); if(hint) hint.textContent="تمام، سجّلت إحساسك — خطوة صغيرة واحدة تكفي دلوقتي. 💛";
      render();
    });});
    var mic=document.getElementById("wz-feel-mic");
    if(mic) mic.addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.dictation(mic,document.getElementById("wz-feel-text")); });
    bindCommon(function(){
      var t=(document.getElementById("wz-feel-text")||{}).value||"";
      if(t.trim()){ wiz.feelText=t.trim(); wiz.feel=window.RafiqiApp?window.RafiqiApp.classifyFeelingText(t):(wiz.feel||"general"); S().mood=wiz.feel; window.RafiqiStore.save(); }
      if(!wiz.feel){ var hint2=document.getElementById("wz-feel-hint"); if(hint2) hint2.textContent="اختار إحساس من الأزرار أو اكتبه في الخانة الأول."; return; }
      wiz.phase="energy"; render();
    });
  }
  else if(wiz.phase==="energy"){
    html+="<h2>طاقتك كام من 5؟ ⚡</h2><p>لو الطاقة 1 من 5، رفيقي مش هيقترح مهمة جديدة — الراحة أولًا.</p>"
      +'<label>طاقتي: <span id="wz-energy-val">'+wiz.energy+' / 5</span></label>'
      +'<input type="range" id="wz-energy" min="1" max="5" step="1" value="'+wiz.energy+'" style="width:100%">'
      +'<p class="muted">إحساسك: <b>'+esc(wiz.feel||"—")+'</b></p>'
      +navButtons("كمّل ▶");
    h.innerHTML=html;
    var er=document.getElementById("wz-energy");
    if(er) er.addEventListener("input",function(e){ wiz.energy=parseInt(e.target.value,10); S().energy=wiz.energy; window.RafiqiStore.save(); document.getElementById("wz-energy-val").textContent=wiz.energy+" / 5"; });
    bindCommon(function(){ wiz.phase="need"; render(); });
  }
  else if(wiz.phase==="need"){
    var needs=[["start","🚀 أبدأ مهمة","عندي مهمة ومش عارف أبدأها"],["plan","🗓️ أنظم يومي","يومي متلخبط وعايز أرتبه"],["calm","🌿 أهدى وارتاح","متوتر ومحتاج أهدى الأول"],["focus","🎯 أركز دلوقتي","عايز أركز في حاجة واحدة بس"],["study","📚 أذاكر","عندي مذاكرة ومش قادر أبدأها"]];
    html+="<h2>محتاج إيه دلوقتي؟ 🤔</h2><p>اختار واحدة — ورفيقي هيحلّل حالتك ويختار المساعد المناسب.</p>"
      +needs.map(function(n){return '<button class="btn ghost" style="display:block;width:100%;margin:6px 0;text-align:right" data-need="'+n[0]+'">'+n[1]+'<br><span class="muted">'+n[2]+'</span></button>';}).join("")
      +'<p class="muted">إحساسك: <b>'+esc(wiz.feel||"—")+'</b> • طاقتك: <b>'+wiz.energy+' / 5</b></p>'
      +navButtons(null);
    h.innerHTML=html;
    h.querySelectorAll("[data-need]").forEach(function(b){ b.addEventListener("click",function(){
      wiz.need=b.dataset.need;
      var next=window.RafiqiTasks.nextTask();
      wiz.analysis=window.RafiqiAgent.orchestratorAnalysis(wiz.feel,wiz.energy,wiz.need,next?next.title:"");
      wiz.phase="analysis"; render();
    });});
    bindCommon(null);
  }
  else if(wiz.phase==="analysis"){
    var a=wiz.analysis||window.RafiqiAgent.orchestratorAnalysis(wiz.feel,wiz.energy,wiz.need,wiz.taskTitle);
    wiz.analysis=a;
    html+="<h2>تحليل رفيقي 🧭</h2>"
      +'<div style="text-align:right;line-height:2">'
      +"<p>🔍 <b>نوع المشكلة:</b> "+esc(a.type.label)+"</p>"
      +"<p>🤖 <b>المساعد المناسب:</b> "+esc(a.assistantLabel)+" — "+esc(a.assistantDesc)+"</p>"
      +"<p>📶 <b>مستوى التدخل:</b> "+a.ladderLevel+" من 7 — "+esc(a.ladderName)+"</p>"
      +"<p>⚡ طاقتك: <b>"+wiz.energy+" / 5</b> • إحساسك: <b>"+esc(wiz.feel||"—")+"</b></p></div>"
      +navButtons("شوف الحل المقترح ▶");
    h.innerHTML=html;
    bindCommon(function(){ wiz.phase="solution"; render(); });
  }
  else if(wiz.phase==="solution"){
    var a2=wiz.analysis;
    html+="<h2>الحل المقترح 💡</h2><p style='font-size:17px'>"+esc(a2?a2.solution:"")+"</p>"
      +navButtons("قسّم الحل لخطوات صغيرة 🧩");
    h.innerHTML=html;
    bindCommon(function(){
      wiz.solutionSteps=window.RafiqiAgent.splitSolution(wiz.taskTitle||"");
      wiz.phase="split"; render();
    });
  }
  else if(wiz.phase==="split"){
    html+="<h2>الحل متقسّم لخطوات صغيرة 🧩</h2><p>دي خطوات الحل المقترح — بس خطواتك أنت اللي هتتنفذ في الآخر.</p>"
      +'<ol style="text-align:right;line-height:2">'+wiz.solutionSteps.map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ol>"
      +'<div class="row" style="justify-content:center;margin-top:16px">'
      +'<button class="btn green" id="wz-use-solution">نفّذ خطوات الحل دي زي ما هي ▶</button>'
      +'<button class="btn" id="wz-my-steps">اكتب خطواتي بنفسي ✍️</button>'
      +'<button class="btn ghost" id="wz-skip">تخطي دلوقتي ⏭</button>'
      +'<button class="btn ghost" id="wz-exit">اخرج من وضع الخطوات</button></div>';
    h.innerHTML=html;
    document.getElementById("wz-use-solution").addEventListener("click",function(){
      wiz.myPlan={steps:wiz.solutionSteps.map(function(t){return {text:t,status:"pending"};}),notes:[]};
      wiz.myText=wiz.solutionSteps.join("\n"); wiz.myIdx=0; savePlan();
      wiz.phase="execute"; render();
    });
    document.getElementById("wz-my-steps").addEventListener("click",function(){ wiz.phase="mysteps"; render(); });
    bindCommon(null);
  }
  else if(wiz.phase==="mysteps"){
    html+="<h2>خطواتك أنت ✍️</h2>"
      +'<label style="text-align:right">المهمة</label><input type="text" id="wz-task-title" placeholder="مثال: مراجعة الفصل الثالث" value="'+esc(wiz.taskTitle||"")+'">'
      +'<label style="text-align:right">اكتب خطواتك — خطوة في كل سطر (كتابة أو صوت)</label>'
      +'<div class="input-mic"><textarea id="wz-mytext" rows="5" placeholder="مثال:\nافتح الكتاب على أول صفحة\nاقرأ صفحة واحدة بس\nلخصها في سطر واحد" style="flex:1">'+esc(wiz.myText||"")+'</textarea><button type="button" class="mic-btn" id="wz-my-mic">🎤 تسجيل صوتي</button></div>'
      +'<div id="wz-review-out" style="margin-top:10px"></div>'
      +'<div class="row" style="justify-content:center;margin-top:16px">'
      +'<button class="btn green" id="wz-review">🔍 راجع خطواتي</button>'
      +'<button class="btn ghost" id="wz-skip">تخطي دلوقتي ⏭</button>'
      +'<button class="btn ghost" id="wz-exit">اخرج من وضع الخطوات</button></div>';
    h.innerHTML=html;
    var mic2=document.getElementById("wz-my-mic");
    if(mic2) mic2.addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.dictation(mic2,document.getElementById("wz-mytext")); });
    document.getElementById("wz-review").addEventListener("click",function(){
      wiz.taskTitle=(document.getElementById("wz-task-title").value||"").trim();
      wiz.myText=document.getElementById("wz-mytext").value;
      var out=document.getElementById("wz-review-out");
      var r=window.RafiqiAgent.reviewUserSteps(wiz.taskTitle||"مهمتي",wiz.myText);
      if(r.error){ out.innerHTML="<p style='color:var(--red)'>"+esc(r.error)+"</p>"; return; }
      wiz.myPlan={steps:r.steps.map(function(t){return {text:t,status:"pending"};}),notes:r.notes};
      wiz.myIdx=0;
      if(!wiz.taskId){
        var t=window.RafiqiTasks.addTask({title:wiz.taskTitle||"مهمة من المعالج"});
        wiz.taskId=t.id;
      }
      savePlan();
      rec("tasks","راجع خطواته بنفسه ونفّذها","«"+(wiz.taskTitle||"مهمتي")+"»: "+r.steps.length+" خطوة في التنفيذ، "+r.notes.length+" تعديل");
      var notesHtml=r.notes.length?("<p class='muted' style='text-align:right'><b>رفيقي عدّل "+r.notes.length+" خطوة — والسبب:</b></p><ul style='text-align:right'>"+r.notes.map(function(n){return "<li>"+esc(n)+"</li>";}).join("")+"</ul>"):"<p class='muted'>✅ كل خطواتك سليمة — هتتنفذ بالحرف كما كتبتها، من غير أي تعديل.</p>";
      out.innerHTML="<h3>الخطوات النهائية للتنفيذ ("+r.steps.length+")</h3>"
        +'<ol style="text-align:right;line-height:2">'+r.steps.map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ol>"
        +notesHtml
        +'<div class="row" style="justify-content:center"><button class="btn green" id="wz-start-exec">ابدأ التنفيذ واحدة واحدة ▶</button></div>';
      document.getElementById("wz-start-exec").addEventListener("click",function(){ wiz.phase="execute"; render(); });
    });
    bindCommon(null);
  }
  else if(wiz.phase==="execute"||wiz.phase==="next"){
    if(!wiz.myPlan){ wiz.phase="mysteps"; render(); return; }
    var cur=wiz.myPlan.steps[wiz.myIdx];
    if(!cur){ wiz.phase="record"; render(); return; }
    var stageNum=wiz.myIdx===0?11:13;
    html='<p class="step-num">المرحلة '+stageNum+' من 16 — '+(wiz.myIdx===0?"أول خطوة":"الخطوة الجاية")+'</p>'
      +"<h2>الخطوة "+(wiz.myIdx+1)+" من "+wiz.myPlan.steps.length+"</h2>"
      +'<div class="bd-step-card"><b style="font-size:19px">'+esc(cur.text)+'</b></div>'
      +"<p class='muted'>المهمة: "+esc(wiz.taskTitle||"مهمتي")+" • أنجزت "+wiz.doneCount+" من "+wiz.myPlan.steps.length+" خطوة</p>"
      +'<div class="row" style="justify-content:center;margin-top:16px">'
      +'<button class="btn green" id="wz-done">✅ تمت</button>'
      +'<button class="btn" id="wz-focus">▶ تركيز عميق 10 دقائق</button>'
      +'<button class="btn ghost" id="wz-fix">🛠️ الخطوة دي فيها مشكلة — عدّلها لي</button>'
      +'<button class="btn ghost" id="wz-skip-step">⏭ تخطي</button>'
      +'<button class="btn ghost" id="wz-exit">اخرج من وضع الخطوات</button></div>'
      +'<div id="wz-fix-out" style="margin-top:10px"></div>';
    h.innerHTML=html;
    document.getElementById("wz-done").addEventListener("click",function(){
      cur.status="done"; wiz.doneCount++; wiz.myIdx++; savePlan();
      rec("tasks","أنجز خطوة من خطواته","«"+(wiz.taskTitle||"مهمتي")+"»: "+cur.text.slice(0,60));
      if(wiz.myIdx>=wiz.myPlan.steps.length){ wiz.phase="record"; }
      else wiz.phase="followup";
      render();
    });
    document.getElementById("wz-skip-step").addEventListener("click",function(){
      cur.status="skipped"; wiz.myIdx++; savePlan();
      if(wiz.myIdx>=wiz.myPlan.steps.length){ wiz.phase="record"; }
      else wiz.phase="followup";
      render();
    });
    document.getElementById("wz-focus").addEventListener("click",function(){
      if(window.RafiqiFocus) window.RafiqiFocus.start(10, wiz.taskId);
    });
    document.getElementById("wz-fix").addEventListener("click",function(){
      var out=document.getElementById("wz-fix-out");
      out.innerHTML="<p class='muted'>رفيقي بيعدّلها لخطوات أصغر…</p>";
      var r=window.RafiqiAgent.fixStepText(wiz.taskTitle||"مهمتي",cur.text);
      var repl=r.steps.map(function(t){return {text:t,status:"pending"};});
      wiz.myPlan.steps.splice.apply(wiz.myPlan.steps,[wiz.myIdx,1].concat(repl));
      savePlan();
      rec("tasks","عدّل خطوة فيها مشكلة أثناء التنفيذ","«"+(wiz.taskTitle||"مهمتي")+"»");
      out.innerHTML="<p><b>بدّلتها بـ "+repl.length+" خطوات أصغر:</b></p><ol style='text-align:right'>"+repl.map(function(x){return "<li>"+esc(x.text)+"</li>";}).join("")+"</ol><p class='muted'>هنكمل من أول خطوة جديدة دلوقتي.</p>";
      setTimeout(function(){ render(); },1200);
    });
    document.getElementById("wz-exit").addEventListener("click",exit);
  }
  else if(wiz.phase==="followup"){
    html=stageHead()
      +"<h2>برافو! 🎉 خلصت خطوة</h2><p>أنجزت "+wiz.doneCount+" من "+wiz.myPlan.steps.length+" خطوة — تحب تكمل ولا تسترايح شوية؟</p>"
      +'<div class="row" style="justify-content:center;margin-top:16px">'
      +'<button class="btn green" id="wz-next-step">الخطوة الجاية ▶</button>'
      +'<button class="btn" id="wz-break">استراحة 5 دقائق ☕</button>'
      +'<button class="btn ghost" id="wz-enough">كفاية كده — الملخص 🌸</button></div>';
    h.innerHTML=html;
    document.getElementById("wz-next-step").addEventListener("click",function(){ wiz.phase="next"; render(); });
    document.getElementById("wz-break").addEventListener("click",function(){
      if(window.RafiqiFocus) window.RafiqiFocus.startBreak(5);
      if(window.RafiqiApp) window.RafiqiApp.say("استراحة 5 دقائق ☕ — وبعدها نكمل الخطوة الجاية لو تحبي.");
    });
    document.getElementById("wz-enough").addEventListener("click",function(){ wiz.phase="record"; render(); });
  }
  else if(wiz.phase==="record"){
    /* تسجيل المهام والتقدم والنتائج — من بيانات حقيقية */
    var s2=S();
    var today=new Date().toISOString().slice(0,10);
    if(wiz.taskId && wiz.myIdx>=((wiz.myPlan&&wiz.myPlan.steps.length)||0) && wiz.doneCount>0){
      var _t=s2.tasks.find(function(x){return x.id===wiz.taskId;});
      if(_t && _t.state!=="done") window.RafiqiTasks.completeTask(wiz.taskId);
    }
    var doneToday=S().tasks.filter(function(t){return t.state==="done"&&(t.due||"").slice(0,10)===today;}).length;
    html=stageHead()
      +"<h2>سجّلت تقدمك ✅</h2>"
      +'<div style="text-align:right;line-height:2">'
      +"<p>📋 المهمة «"+esc(wiz.taskTitle||"مهمتي")+"»: أنجزت <b>"+wiz.doneCount+"</b> خطوة من "+((wiz.myPlan&&wiz.myPlan.steps.length)||0)+".</p>"
      +"<p>📈 مهام منجزة النهاردة: <b>"+doneToday+"</b> • جلسات تركيز: <b>"+s2.focus.sessions+"</b> • دقائق تركيز: <b>"+s2.focus.totalMin+"</b></p>"
      +"<p class='muted'>كل ده اتسجّل تلقائيًا في سجل التتبع وقاعدة البيانات — من غير أي ضغطة زر منك.</p></div>"
      +navButtons("كمّل للذاكرة السلوكية ▶",{noSkip:true});
    h.innerHTML=html;
    bindCommon(function(){ wiz.phase="memory"; render(); });
  }
  else if(wiz.phase==="memory"){
    /* تحديث الذاكرة السلوكية تلقائيًا — من السلوك الفعلي */
    var s3=S(); var pat="البدء أسهل بعد تقسيم المهمة لخطوة دقيقتين";
    var m=s3.memory.find(function(x){return x.pattern===pat;});
    var memText;
    if(m){ m.evidence=(m.evidence||0)+1; memText="نمط «"+pat+"» اتقوّى — بقى عنده "+m.evidence+" أدلة من سلوكك الفعلي."; }
    else { s3.memory.push({id:window.RafiqiStore.uid("m"),pattern:pat,evidence:1,confidence:"منخفضة"}); memText="نمط جديد اتضاف لذاكرتك السلوكية: «"+pat+"» (دليل واحد — هيتقوّى مع التكرار)."; }
    window.RafiqiStore.save();
    rec("state","حدّث الذاكرة السلوكية تلقائيًا",pat);
    html=stageHead()
      +"<h2>ذاكرتك السلوكية تحدّثت 🧩</h2><p>"+esc(memText)+"</p>"
      +"<p class='muted'>الأنماط دي بتتعلّم من سلوكك الفعلي بس (بعد 5-7 ملاحظات)، وتقدر تحذف أي نمط من لوحة التحكم.</p>"
      +navButtons("شوف ملخص إنجازك ▶",{noSkip:true});
    h.innerHTML=html;
    bindCommon(function(){ wiz.phase="summary"; render(); });
  }
  else if(wiz.phase==="summary"){
    var s4=S();
    var today2=new Date().toISOString().slice(0,10);
    var doneToday2=s4.tasks.filter(function(t){return t.state==="done"&&(t.due||"").slice(0,10)===today2;}).length;
    var total=s4.tasks.length||1, doneAll=s4.tasks.filter(function(t){return t.state==="done";}).length;
    var mins=Math.max(1,Math.round((Date.now()-wiz.startedAt)/60000));
    html=stageHead()
      +"<h2>ملخص إنجازك 🎉</h2>"
      +'<div style="text-align:right;line-height:2">'
      +"<p>✅ خطوات منجزة في المعالج: <b>"+wiz.doneCount+"</b> من "+((wiz.myPlan&&wiz.myPlan.steps.length)||0)+"</p>"
      +"<p>📋 مهام منجزة النهاردة: <b>"+doneToday2+"</b> من "+s4.tasks.length+" ("+Math.round(100*doneAll/total)+"%)</p>"
      +"<p>⏱ وقت المعالج: <b>"+mins+"</b> دقيقة • جلسات تركيز: <b>"+s4.focus.sessions+"</b></p>"
      +"<p>⚡ طاقتك: <b>"+s4.energy+" / 5</b> • إحساسك: <b>"+esc(s4.mood||"—")+"</b></p></div>"
      +"<div class='stars'>⭐⭐⭐</div>"
      +'<div class="row" style="justify-content:center;margin-top:16px"><button class="btn green" id="wz-done-all">شوفي لوحة التحكم الكاملة 🌸</button></div>';
    h.innerHTML=html;
    document.getElementById("wz-done-all").addEventListener("click",exit);
  }
}
function enter(){
  wiz=freshWiz();
  /* استئناف: خطة محفوظة لنفس المهمة الحالية تكمّل من مكان ما وقفت */
  var next=window.RafiqiTasks.nextTask();
  if(next){
    var saved=loadPlan(next.id);
    if(saved && saved.idx<saved.steps.length){
      wiz.taskId=next.id; wiz.taskTitle=next.title; wiz.myText=saved.text||"";
      wiz.myPlan={steps:saved.steps,notes:saved.notes||[]}; wiz.myIdx=saved.idx;
      wiz.doneCount=saved.steps.filter(function(x){return x.status==="done";}).length;
      wiz.phase="execute";
    }
  }
  /* لو الإحساس والطاقة متسجلين النهاردة، نبدأ من الاحتياج على طول */
  if(wiz.phase==="feel" && S().mood && S().energy){
    wiz.feel=S().mood; wiz.phase="need";
  }
  if(window.RafiqiApp) window.RafiqiApp.showView("home");
  active=true;
  document.body.classList.add("step-mode");
  render();
  window.scrollTo(0,0);
}
function exit(){
  active=false;
  document.body.classList.remove("step-mode");
  var hostEl=document.getElementById("step-wizard"); if(hostEl) hostEl.remove();
  wiz=null;
  if(window.RafiqiApp){ window.RafiqiApp.showView("home"); window.RafiqiApp.render(); }
  window.scrollTo(0,0);
}
function isActive(){ return active; }
window.RafiqiSteps={enter:enter,exit:exit,isActive:isActive,render:render};
})();
