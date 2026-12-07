/* رفيقي — app.js | الربط: التنقل، لوحة التحكم، الدردشة، كل العروض */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
function el(id){return document.getElementById(id);}
function esc(x){return window.RafiqiTasks.escapeHtml(x);}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js): كل فعل حقيقي
   يُسجَّل كحدث بوقته مرتبطًا برقم المستخدم — بصمت، ولا يفشل أبدًا بصوت عالٍ. */
function rec(cat,action,detail){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(cat,action,detail); }catch(e){} }
var currentFilter="all", calMode="week", searchQ="";
var MOODS=[["happy","😊 سعيد"],["calm","😌 هادئ"],["tense","😟 متوتر"],["distracted","😵‍💫 مشتت"],["tired","😴 مرهق"],["energetic","⚡ نشيط"]];
var SITUATIONS=[["دماغي مشوشة","fog"],["الوقت بيضيع","time"],["مش عارف أبدأ","cant_start"],["طاقتي قليلة","energy"],["نسيت حاجة","forgot"],["يومي اتلخبط","derailed"],["مش قادر أذاكر","study"],["فقدت تركيزي","focus"]];
var BAND_LABEL={child:"طفل 6-12",teen:"مراهق 13-17",adult:"بالغ 18+"};

function say(text,fromBot){
  var s=S(); s.chat.push({role:fromBot===false?"me":"bot",text:text}); window.RafiqiStore.save(); renderChat();
}
function renderChat(){
  var box=el("chat-box"); if(!box) return;
  var html=S().chat.slice(-40).map(function(m,i){
    var listen=(m.role==="bot")?'<br><button class="btn small ghost listen" data-listen="'+i+'">🔊 اسمع الرد</button>':"";
    return '<div class="msg '+(m.role==="me"?"me":"bot")+'">'+esc(m.text).replace(/\n/g,"<br>")+listen+"</div>";
  }).join("");
  box.innerHTML=html;
  box.scrollTop=box.scrollHeight;
  var fb=el("chat-full-box");
  if(fb){ fb.innerHTML=html; fb.scrollTop=fb.scrollHeight; }
  box.querySelectorAll("[data-listen]").forEach(function(b){
    b.addEventListener("click",function(){
      var idx=parseInt(b.dataset.listen,10);
      var msgs=S().chat.slice(-40);
      if(msgs[idx] && window.RafiqiVoice) window.RafiqiVoice.readAloud(msgs[idx].text);
    });
  });
  if(fb) fb.querySelectorAll("[data-listen]").forEach(function(b){
    b.addEventListener("click",function(){
      var idx=parseInt(b.dataset.listen,10);
      var msgs=S().chat.slice(-40);
      if(msgs[idx] && window.RafiqiVoice) window.RafiqiVoice.readAloud(msgs[idx].text);
    });
  });
}
function openChatFull(){
  closeChatFull();
  var d=document.createElement("div"); d.className="chat-full"; d.id="chat-full";
  d.innerHTML='<div class="row" style="justify-content:space-between"><h2 style="margin:0">💬 اتكلم مع رفيقي</h2><button class="btn ghost" id="chat-full-close">✕ إغلاق</button></div>'
   +'<div class="chat" id="chat-full-box" style="margin-top:12px"></div>'
   +'<div class="row" style="margin-top:10px"><div class="input-mic" style="flex:1"><input type="text" id="chat-full-input" placeholder="اكتبي رسالتك…" style="flex:1"><button type="button" class="mic-btn" id="chat-full-mic">🎤 تسجيل صوتي</button></div><button class="btn" id="chat-full-send">إرسال</button></div>';
  document.body.appendChild(d);
  renderChat();
  var inp=document.getElementById("chat-full-input");
  document.getElementById("chat-full-mic").addEventListener("click",function(){
    if(window.RafiqiVoice) window.RafiqiVoice.dictation(this,inp);
  });
  var send=function(){ var t=inp.value.trim(); if(!t) return; inp.value=""; sendChat(t); renderChat(); };
  document.getElementById("chat-full-send").addEventListener("click",send);
  inp.addEventListener("keydown",function(e){ if(e.key==="Enter") send(); });
  document.getElementById("chat-full-close").addEventListener("click",closeChatFull);
  inp.focus();
}
function closeChatFull(){ var d=document.getElementById("chat-full"); if(d) d.remove(); }
function sendChat(text){
  var input=el("chat-input"); var t=(text||(input?input.value:"")||"").trim(); if(!t) return;
  if(input) input.value="";
  revealChat(); /* إرسال رسالة فعلية يكشف المحادثة (مرة واحدة بس) */
  say(t,false);
  rec("chat","رسالة للمحادثة",t.slice(0,80));
  var r=window.RafiqiAgent.reply(t);
  say(r.text);
  if(r.danger) return;
}
function renderBell(){
  var n=window.RafiqiNotif.unreadCount();
  ["bell-count","side-bell"].forEach(function(id){var b=el(id); if(b) b.textContent=n; if(b) b.style.display=n?"inline-flex":"none";});
}
function applyTheme(){
  var band=S().profile.ageBand;
  document.body.classList.remove("theme-child","theme-teen","theme-adult");
  document.body.classList.add("theme-"+band);
  document.querySelectorAll(".age-card").forEach(function(c){c.classList.toggle("selected",c.dataset.band===band);});
}
function showView(v){
  /* v8 — عروض قديمة من v7 (مهامي/دفتري/تقدّمي/قاعدة البيانات/التشتت/الدعم
     كصفحات منفصلة) اتلغت: محتواها بقى أقسام في لوحة التحكم نفسها — أي
     عرض قديم محفوظ في الحالة يرجع للوحة الرئيسية. */
  var known=["home","notifications","info","premium"];
  if(known.indexOf(v)===-1) v="home";
  /* زر الواجهة الرئيسية يخرج من وضع الخطوات ويعرض اللوحة الكاملة */
  if(window.RafiqiSteps && window.RafiqiSteps.isActive()) window.RafiqiSteps.exit();
  S().view=v; window.RafiqiStore.save();
  document.querySelectorAll(".view").forEach(function(x){x.classList.toggle("active",x.id==="view-"+v);});
  document.querySelectorAll(".nav-btn").forEach(function(b){b.classList.toggle("active",b.dataset.view===v);});
  if(v==="notifications") renderNotifs();
  if(window.innerWidth<=820) setSidebar(true);
}
/* v8 — التنقل لقسم داخل لوحة التحكم (الأقسام الخمسة مفتوحة ورا بعض بالطول):
   يعرض اللوحة وينزل للقسم المطلوب. */
function goSection(id){
  showView("home");
  setTimeout(function(){
    var t=document.getElementById(id);
    if(t) t.scrollIntoView({behavior:"smooth",block:"start"});
    document.querySelectorAll(".nav-btn").forEach(function(b){b.classList.toggle("active",b.dataset.section===id);});
  },60);
}
/* v8 — «المحادثة مع رفيقي» مخفية في البداية وتظهر مرة واحدة بس:
   لما المستخدم يختار واحدة من الطرق الأربع (مش عارف أبدأ / أنقذ يومي /
   تفريغ سريع / قاطعني شيء) أو يبعت رسالة من بطاقات المواقف. */
function revealChat(){
  var s=S();
  if(!s.chatRevealed){ s.chatRevealed=true; window.RafiqiStore.save(); }
  var card=el("home-chat-card");
  if(card) card.style.display="";
  renderChat();
  return true;
}
function scrollToHelp(){
  /* زر «اتكلم مع رفيقي» في البانر: يودّي لبطاقة «ساعدني دلوقتي» —
     والمحادثة نفسها لا تظهر إلا لما تختار واحدة من الطرق الأربع. */
  showView("home");
  setTimeout(function(){
    var t=el("help-now-card");
    if(t){ t.scrollIntoView({behavior:"smooth",block:"start"}); t.style.boxShadow="0 0 0 4px var(--green-soft)"; setTimeout(function(){ t.style.boxShadow=""; },1600); }
  },60);
}
function setSidebar(hidden){
  var s=S(); s.sidebarHidden=hidden; window.RafiqiStore.save();
  el("sidebar").classList.toggle("hidden",hidden);
  document.body.classList.toggle("sidebar-hidden",hidden);
}
function todayStats(){
  var s=S(); var today=new Date().toISOString().slice(0,10);
  var todays=s.tasks.filter(function(t){return (t.due||"").slice(0,10)===today;});
  var doneToday=s.tasks.filter(function(t){return t.state==="done"&&(t.due||"").slice(0,10)===today;}).length;
  var overdue=s.tasks.filter(function(t){return window.RafiqiTasks.isOverdue(t);}).length;
  return {today:todays.length,done:doneToday,overdue:overdue};
}
function renderHome(){
  var s=S(); var st=todayStats(); var next=window.RafiqiTasks.nextTask();
  var prof=el("profile-name"); if(prof) prof.value=s.profile.name||"";
  var hn=el("hero-name"); if(hn) hn.textContent=s.profile.name?(" يا "+s.profile.name):"";
  /* v8 — المحادثة مخفية لحد ما تتكشف مرة واحدة */
  var cc=el("home-chat-card"); if(cc) cc.style.display=s.chatRevealed?"":"none";
  el("hero-energy").textContent="طاقتي: "+s.energy+" / 5";
  el("hero-today").textContent="مهام اليوم: "+st.today+" • أنجزت: "+st.done;
  el("today-count").textContent=st.today; el("done-count").textContent=st.done; el("overdue-count").textContent=st.overdue;
  var groups={high:0,medium:0,low:0};
  s.tasks.forEach(function(t){if(t.state!=="done"&&t.state!=="cancelled") groups[t.priority]=(groups[t.priority]||0)+1;});
  el("pri-groups").textContent="عاجلة: "+groups.high+" • مهمة: "+groups.medium+" • يمكن تأجيلها: "+groups.low;
  el("next-task").innerHTML=next?("<b>"+esc(next.title)+"</b><br><span class='muted'>"+window.RafiqiTasks.fmtCairo(next.due)+" • "+window.RafiqiTasks.countdown(next.due)+"</span>"):"لا مهام قادمة — يوم هادئ 🌸";
  el("next-start").style.display=next?"":"none";
  if(next) el("next-start").onclick=function(){window.RafiqiTasks.startTask(next.id);};
  var total=s.tasks.length||1, done=s.tasks.filter(function(t){return t.state==="done";}).length;
  var pct=Math.round(100*done/total);
  el("progress-fill").style.width=pct+"%"; el("progress-text").textContent=done+" من "+total+" مهام منجزة ("+pct+"%)";
  el("saved-place-box").innerHTML=s.savedPlace?("<p>مكانك محفوظ في مهمة. اضغطي «نكمل من هنا» ونرجع بخطوة صغيرة.</p><button class='btn' onclick='RafiqiFocus.resumeSavedPlace()'>نكمل من هنا ▶</button>"):"<p class='muted'>لسه مفيش مكان محفوظ. لما تتوقفي في نص مهمة، اضغطي «احفظ مكاني».</p>";
  el("memory-list").innerHTML=s.memory.length?s.memory.map(function(m){
    return '<div class="task"><b>'+esc(m.pattern)+'</b><br><span class="muted">أدلة: '+m.evidence+' • ثقة: '+esc(m.confidence)+'</span> <button class="btn small danger" onclick="RafiqiApp.deleteMemory(\''+m.id+'\')">حذف</button></div>';
  }).join(""):"<p class='muted'>لا أنماط بعد — رفيقي يتعلم من سلوكك الفعلي بعد 5-7 ملاحظات.</p>";
  el("ach-list").innerHTML=s.achievements.length?s.achievements.map(function(a){return "<li>"+esc(a.text)+" — "+esc(a.date)+"</li>";}).join(""):"<li class='muted'>لا إنجازات بعد — أول خطوة صغيرة هي أول إنجاز 🌟</li>";
  el("weekly-goal-text").textContent=s.daily.weeklyGoal||"لم تحددي هدف الأسبوع بعد.";
  el("energy-val").textContent=s.energy+" / 5";
  var er=el("energy-range"); if(er) er.value=s.energy;
  renderChat(); renderBell(); applyTheme();
}
function renderTasks(){
  var box=el("task-list"); if(!box) return;
  var list=window.RafiqiTasks.filterTasks(currentFilter);
  if(searchQ) list=list.filter(function(t){return t.title.indexOf(searchQ)!==-1;});
  box.innerHTML=list.length?list.map(function(t){return window.RafiqiTasks.taskCard(t);}).join(""):"<p class='muted'>لا مهام هنا. أضيفي أول مهمة صغيرة 🌸</p>";
  document.querySelectorAll("[data-filter]").forEach(function(b){b.classList.toggle("active",b.dataset.filter===currentFilter);});
}
function renderCalView(){
  var box=el("calendar-box"); if(!box) return;
  window.RafiqiCalendar.renderCalendar(box,calMode);
}
function renderNotifs(){
  var box=el("notif-list"); if(!box) return;
  var s=S();
  box.innerHTML=s.notifications.length?s.notifications.map(function(n){
    return '<div class="task"><b>'+esc(n.text)+'</b><br><span class="muted">'+esc(n.at)+' • '+(n.read?"مقروءة":"غير مقروءة")+'</span></div>';
  }).join(""):"<p class='muted'>لا إشعارات بعد. الإشعارات داخل التطبيق فقط، وتتوقف في ساعات الهدوء 22:00–07:00.</p>";
}
function renderGuardian(){
  var s=S(); var box=el("guardian-box"); if(!box) return;
  var pct=window.RafiqiGuardian.pct();
  box.innerHTML="<p>حد اليوم المتفق عليه: <b>"+s.guardian.limitMin+" دقيقة</b> • سجلتِ: <b>"+s.guardian.todayMin+" دقيقة</b></p>"
    +'<div class="progress"><i style="width:'+pct+'%"></i></div><p class="muted">'+pct+'% من الحد</p>'
    +"<p class='muted'>سجل التشتت: "+s.guardian.log.length+" مرة — كل عودة تُسجَّل في الذاكرة السلوكية للتعلم، لا للوم.</p>"
    +"<p class='muted'>بصراحة: رفيقي ميقدرش يقفل تطبيق تاني من نفسه بالقوة — بنشتغل بالاتفاق معاك، مش بالقفل القسري.</p>";
  /* v7 — تدفق الاتفاق على مراحل من الحالة المحفوظة (يعيش بعد إعادة تحميل الصفحة):
     سؤال الاختيار ← المتابعة «التزمت؟» ← الحلول التانية + خطوة العودة */
  var flow=el("guardian-flow");
  if(flow){
    var ev=window.RafiqiGuardian.openEvent();
    var html="";
    if(ev && !ev.closeChoice){
      html="<div class='card' style='margin-top:10px'><p><b>نقفله احنا ولا هتلتزم؟</b></p>"
        +"<p class='muted'>أنا مقدرش أقفل تطبيق تاني من نفسي بالقوة — اختاري الطريقة اللي تناسبك.</p>"
        +"<div class='row'><button class='btn' data-g-choice='rafiqi'>اقفلهولي 🤝</button>"
        +"<button class='btn ghost' data-g-choice='self'>أنا هلتزم 💪</button></div></div>";
    } else if(ev && ev.closeChoice==="self" && !ev.resolved){
      html="<div class='card' style='margin-top:10px'><p><b>اتفقنا 🤝 — التزمت؟</b></p>"
        +"<p class='muted'>أنتِ اتفقتي تقفلي الفيس بنفسك. مفيش ضغط — قوليلي اللي حصل بصراحة.</p>"
        +"<div class='row'><button class='btn' data-g-promise='yes'>أيوه، التزمت ⭐</button>"
        +"<button class='btn ghost' data-g-promise='no'>رجعت وملتزمتش</button></div></div>";
    } else if(ev && ev.resolved && ev.keptPromise===false){
      html="<div class='card' style='margin-top:10px'><p><b>حلول تانية — من غير لوم ولا عقاب 💛</b></p>"
        +"<p class='muted'>حدّك اليومي بقى "+s.guardian.limitMin+" دقيقة (أقصر من الأول). جرّبي كمان: وقت مختلف للسوشيال، استراحة 5 دقائق الأول، أو اقفلي تبويب واحد بس.</p>"
        +"<button class='btn' data-g-return='1'>رجعت — نكمل خطوة صغيرة ↩</button></div>";
    } else if(ev && ev.resolved && ev.keptPromise===true){
      html="<div class='card' style='margin-top:10px'><p><b>⭐ التزمتي باتفاقك!</b></p>"
        +"<p class='muted'>نجمة جديدة اتضافت ليكي — والنجوم بتزيد بس وعمرها ما بتتخصم.</p></div>";
    }
    flow.innerHTML=html;
    flow.querySelectorAll("[data-g-choice]").forEach(function(b){
      b.addEventListener("click",function(){ say(window.RafiqiGuardian.socialCloseChoice(b.dataset.gChoice)); renderGuardian(); });
    });
    flow.querySelectorAll("[data-g-promise]").forEach(function(b){
      b.addEventListener("click",function(){ say(window.RafiqiGuardian.socialPromiseResult(b.dataset.gPromise==="yes")); renderGuardian(); });
    });
    flow.querySelectorAll("[data-g-return]").forEach(function(b){
      b.addEventListener("click",function(){ say(window.RafiqiGuardian.socialReturn()); renderGuardian(); });
    });
  }
  var ql=el("quick-thoughts-list");
  if(ql) ql.innerHTML=s.brainDump.length?s.brainDump.slice(-8).reverse().map(function(q){
    return "<div class='task'>"+esc(q.text)+" <span class='muted'>• "+esc((q.at||"").slice(0,10))+"</span></div>";
  }).join(""):"<p class='muted'>لا أفكار محفوظة بعد.</p>";
}
function renderInfo(){
  var box=el("info-box"); if(!box) return;
  box.innerHTML="<h3>عن رفيقي</h3><p>رفيقي رفيق تنفيذي لذوي اضطراب فرط الحركة وتشتت الانتباه (ADHD): يخطط، يتابع، ويرجعك للمهمة بخطوة صغيرة واحدة في كل مرة.</p>"
   +"<p>كيف يعمل؟ منسّق (Orchestrator) يصنّف نوع المشكلة أولًا، ثم يختار التدخل المناسب من سلّم من 7 مستويات — من تذكير لطيف إلى تنفيذ بإذن مسبق.</p>"
   +"<p>الخصوصية أولًا: بياناتك على جهازك (localStorage)، والمشاركة مع الأهل/المعلم متوقفة افتراضيًا.</p>"
   +"<p><b>رفيقي أداة دعم وتنظيم، وليس تشخيصًا ولا علاجًا طبيًا.</b></p>";
}
function renderSupport(){
  var box=el("support-box"); if(!box) return;
  var sum=window.RafiqiSupporter.supporterSummary();
  box.innerHTML="<p>المشاركة: <b>"+(sum.enabled?"مفعّلة":"متوقفة (افتراضي)")+"</b></p><p>"+esc(sum.text)+"</p>"
   +"<p class='muted'>الداعم يرى الملخص وحالة المهام فقط — لا محادثات كاملة، ولا مسودات، ولا تفريغ أفكار.</p>";
  /* v5 — تقرير الأهل (للطفل) */
  var pr=el("parent-report-box"); if(pr){
    pr.innerHTML=window.RafiqiSupporter.parentReportHTML();
    var cp=el("pr-copy"); if(cp) cp.addEventListener("click",function(){
      var t=window.RafiqiSupporter.parentReport();
      if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(function(){ say("اتنسخ تقرير الأهل ✅ ابعتيه لماما أو بابا."); }); }
      else say("انسخي النص من المربع تحت وابعتيه.");
    });
    var wa=el("pr-wa"); if(wa) wa.addEventListener("click",function(){
      var t=window.RafiqiSupporter.parentReport();
      window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank");
    });
    var pt=el("pr-print"); if(pt) pt.addEventListener("click",function(){ window.print(); });
  }
}
/* v6 — عرض التقدم والقياس: سجل التتبّع + صفحة «نتايجي» */
function renderProgress(){
  var box=el("progress-box"); if(!box) return;
  box.innerHTML=window.RafiqiTracking.trackingHTML()
    +"<div style='margin-top:18px'>"+window.RafiqiTracking.resultsHTML()+"</div>";
  /* v6 — بحث وفلترة سجل التتبع (تُطبَّق عند تغيير الخانة، لا أثناء الكتابة) */
  var lq=el("trk-log-q"); if(lq) lq.addEventListener("change",function(){ window.RafiqiTracking.setLogFilter({q:lq.value}); renderProgress(); });
  var ld=el("trk-log-date"); if(ld) ld.addEventListener("change",function(){ window.RafiqiTracking.setLogFilter({date:ld.value}); renderProgress(); });
  var lc=el("trk-log-clear"); if(lc) lc.addEventListener("click",function(){ window.RafiqiTracking.setLogFilter({q:"",date:""}); renderProgress(); });
  var rc=el("trk-record"); if(rc) rc.addEventListener("click",function(){
    window.RafiqiTracking.recordDay(); renderProgress();
    say("سجّلت يومك النهاردة في سجل القياس ✅");
  });
  var cv=el("trk-csv"); if(cv) cv.addEventListener("click",function(){ window.RafiqiTracking.exportCSV(); renderProgress(); });
  var cp=el("trk-copy"); if(cp) cp.addEventListener("click",function(){ window.RafiqiTracking.copyCSV(); });
  var sv=el("trk-save-webhook"); if(sv) sv.addEventListener("click",function(){
    window.RafiqiTracking.saveWebhook(el("trk-webhook").value);
    say("حفظت رابط الشيت ✅ — دوسي «إرسال للشيت دلوقتي» عشان تبعتي البيانات.");
  });
  var sd=el("trk-send"); if(sd) sd.addEventListener("click",function(){ window.RafiqiTracking.sendToSheet(); });
}
/* v6 — لوحة «قاعدة البيانات» للباحثة فقط: المستخدمون بالأرقام المسلسلة،
   إحصائية الاستفادة من كل جزء، سجل الأحداث، التقدم اليومي — بحث وفلترة وتصدير. */
var _dbFilter={};
function renderDatabase(){
  var box=el("database-box"); if(!box) return;
  box.innerHTML=window.RafiqiRegistry.databasePanelHTML(_dbFilter);
  var ap=el("db-apply"); if(ap) ap.addEventListener("click",function(){
    _dbFilter={q:el("db-q").value, date:el("db-date").value, category:el("db-cat").value, userId:el("db-user").value};
    renderDatabase();
  });
  var ex=el("db-export"); if(ex) ex.addEventListener("click",function(){
    window.RafiqiRegistry.exportEventsCSV(_dbFilter);
    say("صدّرت جدول الأحداث كملف Excel/CSV ✅ افتحيه في Excel أو Google Sheets.");
  });
}
function render(){ renderHome(); renderTasks(); renderCalView(); renderNotifs(); renderGuardian(); renderInfo(); renderSupport(); renderProgress(); renderDatabase(); }

/* «مش عارف أبدأ» — 7 خطوات */
var startFlow={step:0,cause:"",task:""};
function openStartFlow(){
  startFlow={step:0,cause:"",task:""}; showView("home");
  var box=el("start-flow"); box.style.display="block"; box.innerHTML=
   "<h3>مش عارف أبدأ؟ نبدأ مع بعض — 7 خطوات صغيرة</h3>"
   +"<p>الخطوة 1 من 7: إيه اللي موقفك؟</p>"
   +"<div class='row'><button class='btn ghost' onclick=\"RafiqiApp.startStep(1,'المهمة كبيرة')\">المهمة كبيرة</button>"
   +"<button class='btn ghost' onclick=\"RafiqiApp.startStep(1,'مش عارفة منين أبدأ')\">مش عارفة منين أبدأ</button>"
   +"<button class='btn ghost' onclick=\"RafiqiApp.startStep(1,'طاقتي قليلة')\">طاقتي قليلة</button>"
   +"<button class='btn ghost' onclick=\"RafiqiApp.startStep(1,'خايفة أغلط')\">خايفة أغلط</button></div>";
}
function startStep(n,cause){
  var box=el("start-flow"); startFlow.cause=cause||startFlow.cause;
  if(n===1){box.innerHTML="<h3>الخطوة 2 من 7: اختاري أسهل مهمة</h3><p>سبب التوقف: "+esc(startFlow.cause)+"</p><div class='row'>"+S().tasks.filter(function(t){return t.state!=="done";}).slice(0,4).map(function(t){return "<button class='btn ghost' onclick=\"RafiqiApp.startStep(2,'"+t.id+"')\">"+esc(t.title)+"</button>";}).join("")+"</div>";}
  else if(n===2){var t=S().tasks.find(function(x){return x.id===cause;}); startFlow.task=t?t.title:cause;
    box.innerHTML="<h3>الخطوة 3 من 7: نقسّمها</h3><p>المهمة: "+esc(startFlow.task)+"</p><p>الخطوات: 1) افتحي المطلوب 2) اقرئي أول سطر 3) اشتغلي دقيقتين</p><button class='btn' onclick='RafiqiApp.startStep(3)'>تمام، كملي</button>";}
  else if(n===3){box.innerHTML="<h3>الخطوة 4 من 7: الخطوة الأولى — دقيقتان فقط ⏱</h3><p>افتحي «"+esc(startFlow.task)+"» واقرئي أول سطر. بس كده.</p><button class='btn' onclick='RafiqiApp.startStep(4)'>عملتها ✅</button>";}
  else if(n===4){box.innerHTML="<h3>الخطوة 5 من 7: برافو! 🎉</h3><p>بدأتي — وده أصعب جزء. تحبي تكملي 10 دقائق ولا ترتاحي؟</p><div class='row'><button class='btn' onclick='RafiqiApp.startStep(5)'>أكمل 10 دقائق</button><button class='btn ghost' onclick='RafiqiApp.startStep(6)'>أرتاح شوية</button></div>";}
  else if(n===5){box.innerHTML="<h3>الخطوة 6 من 7: جلسة تركيز 10 دقائق</h3><button class='btn' onclick='RafiqiFocus.start(10);RafiqiApp.startStep(6)'>ابدئي الجلسة ▶</button>";}
  else{box.innerHTML="<h3>الخطوة 7 من 7: خلصنا 🎉</h3><p>سجلت خطوتك الأولى كإنجاز. احفظي مكانك لو تحبي تكملي بعدين.</p><button class='btn ghost' onclick=\"document.getElementById('start-flow').style.display='none'\">إغلاق</button>";
    var s=S(); s.achievements.push({id:window.RafiqiStore.uid("ac"),text:"بدأت مهمة رغم صعوبة البدء: "+startFlow.task,date:new Date().toISOString().slice(0,10)}); window.RafiqiStore.save(); render();}
}
function rescueDay(){
  var s=S(); var open=s.tasks.filter(function(t){return t.state!=="done"&&t.state!=="cancelled";});
  open.sort(function(a,b){return (a.priority==="high"?0:a.priority==="medium"?1:2)-(b.priority==="high"?0:b.priority==="medium"?1:2);});
  var top=open.slice(0,3);
  say("أنقذنا اليوم مع بعض 🌸 خطة بسيطة لباقي اليوم: "+(top.map(function(t,i){return (i+1)+") "+t.title;}).join(" — ")||"لا مهام مفتوحة — خدي راحة تستحقيها!")+" — نبدأ بأول واحدة في 10 دقائق؟");
}
function deleteMemory(id){var s=S(); s.memory=s.memory.filter(function(m){return m.id!==id;}); window.RafiqiStore.save(); render();}
/* v6 — «حالتي الآن» خطوات متتابعة (فكرة واحدة في كل لوحة): طاقة → إحساس → خطوتك الجاية.
   تظهر خطوة واحدة فقط؛ التالية تظهر بعد إنهاء الحالية. الملخص يظهر في النهاية مع زر «تعديل». */
function nowShowStep(n){
  var e1=el("now-step-energy"), e2=el("now-step-feel"), e3=el("now-step-next");
  if(e1) e1.style.display=(n===1?"":"none");
  if(e2) e2.style.display=(n===2?"":"none");
  if(e3) e3.style.display=(n===3?"":"none");
  if(n===3){
    var s=S(), next=window.RafiqiTasks.nextTask();
    var sum=el("now-summary-text");
    if(sum) sum.innerHTML="طاقتك <b>"+s.energy+" / 5</b> • إحساسك: <b>"+esc(s.mood||"—")+"</b><br>خطوتك الجاية: <b>"+(next?esc(next.title):"يوم هادئ — خدي راحة 🌸")+"</b>";
  }
}
function setupNowSteps(){
  var s=S();
  nowShowStep((s.energy && s.mood)?3:1);
  var ed=el("now-edit"); if(ed) ed.addEventListener("click",function(){ nowShowStep(1); });
}
/* v5 — توجيه تلقائي حسب الإحساس: المستخدم يقول حاسس بإيه بس، ورفيقي
 * يفهم وينقله فورًا للمكان الصح — من غير أي قوائم أو اختيارات. */
var FEELING_RULES=[
 {feel:"tense", words:["متوتر","متوتره","ضغط","مضغوط","قلق","قلقان","عصبي","خايف","توتر"], label:"متوتر"},
 {feel:"distracted", words:["مشتت","مشتته","تشتت","ضايع","دماغي مشوش","مش مركز","مش مركزه"], label:"مشتت"},
 {feel:"tired", words:["مرهق","مرهقه","تعبان","تعبانه","نعسان","طاقتي قليلة","طاقتي قليله","مرهق جدا","كسلان"], label:"مرهق"},
 {feel:"sad", words:["محبط","محبطه","حزين","حزينه","زعلان","زعلانه","مكتئب","يائس","مكسور"], label:"محبط / حزين"},
 {feel:"energetic", words:["نشيط","نشيطه","متحمس","متحمسه","سعيد","سعيده","مبسوط","فرحان","طاقتي عاليه"], label:"نشيط / سعيد"},
 {feel:"calm", words:["هادئ","هادئه","هادي","رايق","مرتاح","كويس","تمام"], label:"هادئ"}
];
function classifyFeelingText(text){
  var t=(text||"");
  for(var i=0;i<FEELING_RULES.length;i++){
    for(var j=0;j<FEELING_RULES[i].words.length;j++){
      if(t.indexOf(FEELING_RULES[i].words[j])!==-1) return FEELING_RULES[i].feel;
    }
  }
  return "general";
}
function routeFeeling(feel,text){
  var s=S();
  if(feel==="tense"){
    say("حاسس بالتوتر؟ تمام، هنهدّى الأول — فتحت لك شاشة الهدوء والتنفس. 🌿");
    if(window.RafiqiCalm) window.RafiqiCalm.openCalm();
  } else if(feel==="distracted"){
    say("حاسس بالتشتت؟ خلينا نفرّغ دماغك الأول — فتحت لك «فضفضة دماغك». 🧠");
    if(window.RafiqiBrainDump) window.RafiqiBrainDump.open();
  } else if(feel==="tired"){
    say("مرهق؟ حقك ترتاح — فتحت لك استراحة قصيرة 5 دقائق. 😴");
    if(window.RafiqiCalm) window.RafiqiCalm.openRest();
  } else if(feel==="energetic"){
    var next=window.RafiqiTasks.nextTask();
    say("نشيط! 🎉 يلا نستغل الطاقة: "+(next?("أول مهمة عندك «"+next.title+"» — فتحت لك وضع التركيز العميق نبدأها."):"مفيش مهام قادمة — سجّلي مهمة واحدة صغيرة ونبدأها."));
    if(window.RafiqiCalm) window.RafiqiCalm.openDeepFocus();
  } else if(feel==="sad"){
    say("حاسس بالإحباط؟ أنا معاك، ومفيش أي لوم. خلينا نعمل خطوة واحدة صغيرة جدًا مع بعض — دقيقتين بس — ولو تحبي احكي لي أكتر هنا. 💛");
    showView("home");
    revealChat();
    var inp=el("chat-input"); if(inp) inp.focus();
  } else if(feel==="calm"){
    say("هادئ — جميل 🌸 يومك ماشي بهدوء. تحب نبدأ مهمة صغيرة، ولا نراجع خطتك لليوم؟");
  } else {
    say("تمام، فهمت — خلينا نختار خطوة واحدة صغيرة بس ونعملها دلوقتي. إيه أول حاجة في بالك؟");
  }
  s.mood=feel; window.RafiqiStore.save();
  rec("state","توجيه تلقائي حسب الإحساس",feel+(text?(" — "+text.slice(0,60)):""));
}
/* v8 — الطرق الأربع السريعة: «تفريغ سريع» و«قاطعني شيء» (الاثنان الآخران:
   «مش عارف أبدأ» و«أنقذ يومي» — أزرارهما فوق). كل واحدة تكشف المحادثة
   مرة واحدة وتفتح لوحتها. */
var qhChoice=null;
function openQuickDump(){
  revealChat();
  var p=el("quick-help-panel"); p.style.display="block";
  p.innerHTML='<h3>تفريغ سريع 🧠</h3><p class="muted">اكتب كل اللي في ذهنك كما هو، بدون ترتيب. رفيقي سيحوّله إلى مهام مرتبة.</p>'
    +'<div class="input-mic"><textarea id="qh-dump-text" rows="3" placeholder="مثال: عندي امتحان الخميس، لازم أتصل بالدكتور، وأشتري كشكول…"></textarea><button type="button" class="mic-btn" id="qh-dump-mic">🎤 تسجيل صوتي</button></div>'
    +'<div class="row" style="margin-top:8px"><button class="btn green" id="qh-dump-go">رتّبها لي إلى مهام</button><button class="btn ghost" id="qh-close">إغلاق</button></div>';
  document.getElementById("qh-dump-mic").addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.dictation(this,document.getElementById("qh-dump-text")); });
  document.getElementById("qh-close").addEventListener("click",function(){ p.style.display="none"; });
  document.getElementById("qh-dump-go").addEventListener("click",function(){
    var t=document.getElementById("qh-dump-text").value.trim();
    if(!t){ say("اكتبي أي شيء في ذهنك أولًا، حتى لو سطر واحد."); return; }
    var s=S(); s.brainDump.push({text:t,at:new Date().toISOString()}); window.RafiqiStore.save();
    rec("braindump","تفريغ سريع",t.slice(0,80));
    var sugg=window.RafiqiTasks.suggestFromText(t);
    say("فرّغتِ دماغك ✅ طلعت مهام مقترحة: "+sugg.map(function(x){return x.title;}).join("؛ ")+" — راجعيها في «مهامي» قبل الإضافة، مفيش حاجة هتتضاف من غير إذنك.");
    p.style.display="none";
  });
}
function openInterrupt(){
  revealChat();
  var p=el("quick-help-panel"); p.style.display="block";
  qhChoice=null;
  p.innerHTML='<h3>قاطعك شيء؟ نسجّله ونكمل ✋</h3><p class="muted">اكتبي المقاطعة في جملة واحدة فقط، حتى لا تتحول هي نفسها إلى مقاطعة جديدة.</p>'
    +'<div class="input-mic"><input type="text" id="qh-interrupt-note" placeholder="مثال: رسالة من صديقي عن موعد بكرة"><button type="button" class="mic-btn" id="qh-interrupt-mic">🎤 تسجيل صوتي</button></div>'
    +'<p style="margin-top:10px"><b>متى تعودي لمهمتك؟</b></p>'
    +'<div class="row"><button class="btn ghost" data-ret="now">أرجع دلوقتي</button><button class="btn ghost" data-ret="5min">بعد 5 دقائق</button><button class="btn ghost" data-ret="later">بعدين</button></div>'
    +'<div class="row" style="margin-top:8px"><button class="btn green" id="qh-interrupt-go">سجّل المقاطعة</button><button class="btn ghost" id="qh-close">إغلاق</button></div>';
  document.getElementById("qh-interrupt-mic").addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.dictation(this,document.getElementById("qh-interrupt-note")); });
  p.querySelectorAll("[data-ret]").forEach(function(b){ b.addEventListener("click",function(){
    qhChoice=b.dataset.ret;
    p.querySelectorAll("[data-ret]").forEach(function(x){ x.style.background=""; x.style.color=""; });
    b.style.background="var(--maroon)"; b.style.color="#fff";
  });});
  document.getElementById("qh-close").addEventListener("click",function(){ p.style.display="none"; });
  document.getElementById("qh-interrupt-go").addEventListener("click",function(){
    var note=document.getElementById("qh-interrupt-note").value.trim();
    if(!note){ say("اكتبي المقاطعة في جملة واحدة أولًا."); return; }
    var s=S(); s.interruptions=s.interruptions||[];
    s.interruptions.push({note:note,choice:qhChoice||"later",at:new Date().toISOString()});
    window.RafiqiStore.save();
    rec("state","سجّل مقاطعة",note.slice(0,60)+" — "+(qhChoice||"later"));
    if(qhChoice==="now") say("سجلت المقاطعة: «"+note+"» — ونرجع بخطوة واحدة صغيرة: افتحي مهمتك واقرئي أول سطر بس. 💪");
    else if(qhChoice==="5min"){ say("سجلت المقاطعة: «"+note+"» — استراحة 5 دقائق، وبعدها نرجع بخطوة صغيرة. ☕"); if(window.RafiqiFocus) window.RafiqiFocus.startBreak(5); }
    else say("سجلت المقاطعة: «"+note+"» — هترجعي لها بعدين. لو كنتِ في مهمة، احفظي مكانك من بطاقة المهمة ونكمل بخطوة صغيرة وقت ما تحبي. 🌸");
    p.style.display="none";
  });
}
/* v8 — رحلة الدخول (مراحل 1-3 من 16): الفيلم ← الترحيب ← اختيار الطريقة */
var welBand="adult";
function showWelcome(){
  var w=el("welcome-screen"); if(!w) return;
  var n=el("wel-name"); if(n) n.value=S().profile.name||"";
  w.style.display="flex";
}
function hideWelcome(){ var w=el("welcome-screen"); if(w) w.style.display="none"; }
function showModeChoice(){ var m=el("mode-screen"); if(m) m.style.display="flex"; }
function hideModeChoice(){ var m=el("mode-screen"); if(m) m.style.display="none"; }
function afterFilm(){ if(!S().onboarded) showWelcome(); }
function completeEntry(mode){
  var s=S(); s.onboarded=true; window.RafiqiStore.save();
  hideModeChoice(); showView("home"); render();
  if(mode==="step" && window.RafiqiSteps) window.RafiqiSteps.enter();
  /* mode==="chat": «تحدث مع رفيقي مباشرة» يودّي للوحة التحكم من غير ما
     يعرض المحادثة — المحادثة تظهر بس لما يختار واحدة من الطرق الأربع. */
}
function voiceAdd(){
  /* v8 — زر الصوت يطلب إذن الميكروفون فعليًا (RafiqiVoice.dictation)،
     ولو الإذن مقفول تظهر لوحة التفعيل الكبيرة بدل الصمت. */
  if(window.RafiqiVoice){
    window.RafiqiVoice.dictation(el("voice-btn"),el("voice-text"));
    el("voice-result").textContent="النص الصوتي يظهر في الخانة للمراجعة قبل أي إضافة.";
  }
}

function init(){
  /* الشريط الجانبي: مخفي افتراضيًا على الموبايل */
  var s=S(); setSidebar(window.innerWidth<=820?true:!!s.sidebarHidden);
  document.querySelectorAll(".nav-btn").forEach(function(b){b.addEventListener("click",function(){
    if(b.dataset.view) showView(b.dataset.view);
    else if(b.dataset.section) goSection(b.dataset.section);
  });});
  el("sidebar-toggle").addEventListener("click",function(){setSidebar(!el("sidebar").classList.contains("hidden"));});
  el("sidebar-hide").addEventListener("click",function(){setSidebar(true);});
  el("encourage-btn").addEventListener("click",function(){say("أنتِ أقوى مما تظنّين 💛 خطوة صغيرة واحدة دلوقتي تكفي — إيه أول خطوة؟"); showView("home");});
  el("search-input").addEventListener("input",function(e){searchQ=e.target.value.trim(); renderTasks();});
  el("bell-btn").addEventListener("click",function(){showView("notifications"); window.RafiqiNotif.markAllRead(); renderBell();});
  /* أزرار جديدة — النسخة الحية v15 */
  el("step-mode-btn").addEventListener("click",function(){ if(window.RafiqiSteps) window.RafiqiSteps.enter(); });
  el("film-btn").addEventListener("click",function(){ if(window.RafiqiFilm) window.RafiqiFilm.open(); });
  /* v8 — زر «اتكلم مع رفيقي» في البانر يودّي لبطاقة «ساعدني دلوقتي» —
     والمحادثة نفسها لا تظهر إلا باختيار واحدة من الطرق الأربع. */
  el("talk-btn").addEventListener("click",scrollToHelp);
  el("deep-focus-hero").addEventListener("click",function(){ if(window.RafiqiCalm) window.RafiqiCalm.openDeepFocus(); });
  el("read-page-hero").addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.readPage(); });
  el("calm-hero").addEventListener("click",function(){ if(window.RafiqiCalm) window.RafiqiCalm.openCalm(); });
  el("chat-full-btn").addEventListener("click",openChatFull);
  el("read-page-btn").addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.readPage(); });
  el("voice-nav-btn").addEventListener("click",function(){ if(window.RafiqiVoice) window.RafiqiVoice.voiceNavigate(); });
  el("calm-btn").addEventListener("click",function(){ if(window.RafiqiCalm) window.RafiqiCalm.openCalm(); });
  el("deep-focus-btn").addEventListener("click",function(){ if(window.RafiqiCalm) window.RafiqiCalm.openDeepFocus(); });
  el("notif-perm-btn").addEventListener("click",function(){ window.RafiqiNotif.requestBrowserPermission(); });
  el("quick-thought-btn").addEventListener("click",function(){
    var t=el("quick-thought").value.trim(); if(!t) return;
    var s=S(); s.brainDump.push({text:t,at:new Date().toISOString()}); window.RafiqiStore.save();
    rec("braindump","حفظ فكرة سريعة",t.slice(0,80));
    el("quick-thought").value=""; renderGuardian();
    say("حفظت الفكرة: «"+t+"» — هترجعي لها بعدين، وكمّلي تركيزك دلوقتي. 🧠");
  });
  el("chat-send").addEventListener("click",function(){sendChat();});
  el("chat-input").addEventListener("keydown",function(e){if(e.key==="Enter") sendChat();});
  document.querySelectorAll(".age-card").forEach(function(c){c.addEventListener("click",function(){
    S().profile.ageBand=c.dataset.band; window.RafiqiStore.save(); applyTheme(); render();
    rec("login","غيّر الفئة العمرية",BAND_LABEL[c.dataset.band]);
    say("تمام! غيّرنا الوضع لـ "+BAND_LABEL[c.dataset.band]+" — الألوان والطريقة اتظبطت عليكِ. 🌸");
  });});
  el("save-profile").addEventListener("click",function(){
    S().profile.name=el("profile-name").value.trim(); window.RafiqiStore.save(); render();
    rec("login","حدّث ملفه",S().profile.name||"");
    say("أهلًا "+(S().profile.name||"بيكي")+"! 🌸 أنا رفيقي، معاكي خطوة بخطوة.");
  });
  /* v5 — أزرار المزاج توجّه تلقائيًا: دوسي على إحساسك ورفيقي هيودّيك للمكان الصح على طول */
  var MOOD_TO_FEEL={happy:"energetic",calm:"calm",tense:"tense",distracted:"distracted",tired:"tired",energetic:"energetic",sad:"sad"};
  document.querySelectorAll(".mood-btns button").forEach(function(b){b.addEventListener("click",function(){
    document.querySelectorAll(".mood-btns button").forEach(function(x){x.classList.toggle("on",x===b);});
    rec("state","سجّل إحساسه",b.dataset.mood);
    routeFeeling(MOOD_TO_FEEL[b.dataset.mood]||"general");
    nowShowStep(3);
  });});
  /* v5 — إحساس حر بالكتابة أو الصوت: قولي حاسس بإيه ورفيقي ينقلك فورًا */
  var feelGo=el("feel-go");
  if(feelGo) feelGo.addEventListener("click",function(){
    var t=(el("feel-text").value||"").trim();
    if(!t){ say("قولي حاسس بإيه بكلمة واحدة — مثلاً: متوتر، مشتت، مرهق، متحمس — وأنا هودّيك للمكان الصح على طول."); return; }
    rec("state","كتب إحساسه",t.slice(0,60));
    routeFeeling(classifyFeelingText(t),t);
    el("feel-text").value="";
    nowShowStep(3);
  });
  var feelText=el("feel-text");
  if(feelText) feelText.addEventListener("keydown",function(e){ if(e.key==="Enter") feelGo.click(); });
  /* v5 — دخول «فضفضة دماغك» */
  document.querySelectorAll("[data-open-braindump]").forEach(function(b){ b.addEventListener("click",function(){ if(window.RafiqiBrainDump) window.RafiqiBrainDump.open(); }); });
  el("energy-range").addEventListener("input",function(e){S().energy=parseInt(e.target.value,10); window.RafiqiStore.save(); el("energy-val").textContent=S().energy+" / 5"; rec("state","سجّل طاقته",S().energy+" / 5"); nowShowStep(2); renderHome();});
  document.querySelectorAll(".sit-btns button").forEach(function(b){b.addEventListener("click",function(){sendChat(b.dataset.text);});});
  /* v8 — «ساعدني دلوقتي»: 4 مواقف في الأول، والباقي ورا «عرض المزيد» */
  el("sit-more-btn").addEventListener("click",function(){
    var m=el("sit-more"); var open=m.style.display!=="none";
    m.style.display=open?"none":"grid";
    this.textContent=open?"عرض المزيد ▾":"عرض أقل ▴";
  });
  /* v8 — «مهام اليوم» و«قائمة مهامي» في لوحة واحدة بزر واحد فقط */
  el("open-full-tasks").addEventListener("click",function(){
    var b=el("full-tasks-box"); var open=b.style.display!=="none";
    b.style.display=open?"none":"block";
    this.textContent=open?"📋 افتح قائمة مهامي كاملة":"📋 أغلق قائمة مهامي";
    if(!open){ renderTasks(); b.scrollIntoView({behavior:"smooth",block:"nearest"}); }
  });
  /* v8 — الطرق الأربع تكشف المحادثة مرة واحدة */
  el("start-flow-btn").addEventListener("click",function(){ revealChat(); openStartFlow(); });
  el("rescue-btn").addEventListener("click",function(){ revealChat(); rescueDay(); });
  el("quick-dump-btn").addEventListener("click",openQuickDump);
  el("interrupt-btn").addEventListener("click",openInterrupt);
  el("brain-dump-btn").addEventListener("click",function(){
    var t=el("brain-dump").value.trim(); if(!t) return;
    var s=S(); s.brainDump.push({text:t,at:new Date().toISOString()}); window.RafiqiStore.save();
    rec("braindump","فرّغ دماغه",t.slice(0,80));
    var sugg=window.RafiqiTasks.suggestFromText(t);
    say("فرّغتِ دماغك ✅ طلعت مهام مقترحة: "+sugg.map(function(x){return x.title;}).join("؛ ")+" — راجعيها في «مهامي» قبل الإضافة، مفيش حاجة هتتضاف من غير إذنك.");
    el("brain-dump").value="";
  });
  /* إضافة مهمة — يدوي */
  el("add-task-form").addEventListener("submit",function(e){e.preventDefault();
    window.RafiqiTasks.addTask({title:el("nt-title").value.trim(),priority:el("nt-priority").value,due:el("nt-due").value?new Date(el("nt-due").value).toISOString():"",estMin:parseInt(el("nt-min").value,10)||15});
    e.target.reset(); render(); say("أضفت المهمة ✅ خطوة صغيرة في كل مرة.");
  });
  /* إضافة ذكية — اقتراح فقط، لا إضافة تلقائية */
  el("suggest-btn").addEventListener("click",function(){
    var txt=el("smart-day").value.trim(); if(!txt){say("اكتبي يومك في سطرين وأنا أقترح المهام — من غير ما أضيف حاجة من نفسي."); return;}
    var sugg=window.RafiqiTasks.suggestFromText(txt); window._pendingSuggest=sugg;
    el("suggest-review").style.display="block";
    el("suggest-review").innerHTML="<h3>هل أضيف المهام دي لجدولك؟</h3>"
      +sugg.map(function(x,i){return '<div class="task"><label><input type="checkbox" data-sug="'+i+'" checked> <b>'+esc(x.title)+'</b> — '+window.RafiqiTasks.PRI[x.priority]+' • '+x.estMin+' دقيقة</label></div>';}).join("")
      +'<div class="row"><button class="btn" onclick="RafiqiApp.confirmSuggest()">أضيفي المختارة ✅</button><button class="btn ghost" onclick="RafiqiApp.cancelSuggest()">لا، شكرًا</button></div>'
      +"<p class='muted'>لسه مضفتهاش لجدولك — ولا مهمة هتتضاف من غير ما تختاريها.</p>";
  });
  el("voice-btn").addEventListener("click",voiceAdd);
  el("voice-add-btn").addEventListener("click",function(){
    var t=el("voice-text").value.trim(); if(!t) return;
    window.RafiqiTasks.addTask({title:t}); el("voice-text").value=""; el("voice-result").textContent=""; render(); say("أضفت المهمة من الصوت بعد مراجعتك ✅");
  });
  document.querySelectorAll("[data-filter]").forEach(function(b){b.addEventListener("click",function(){currentFilter=b.dataset.filter; renderTasks();});});
  /* تقويم */
  el("cal-day").addEventListener("click",function(){calMode="day"; renderCalView();});
  el("cal-week").addEventListener("click",function(){calMode="week"; renderCalView();});
  el("add-appt-form").addEventListener("submit",function(e){e.preventDefault();
    window.RafiqiCalendar.addAppointment(el("ap-title").value.trim(),new Date(el("ap-at").value).toISOString(),el("ap-imp").checked);
    e.target.reset(); render(); say("أضفت الموعد — وبقى مهمة في جدولك مع تذكير قبلها بـ 10 و 5 دقائق. 📅");
  });
  /* تركيز */
  el("focus-start").addEventListener("click",function(){window.RafiqiFocus.start(el("focus-min").value);});
  el("focus-pomo").addEventListener("click",function(){window.RafiqiFocus.startPomodoro();});
  el("sound-rain").addEventListener("click",function(){window.RafiqiFocus.startSound("rain"); say("صوت مطر خفيف شغال 🌧 — ركّزي على الخطوة بس.");});
  el("sound-noise").addEventListener("click",function(){window.RafiqiFocus.startSound("noise"); say("ضوضاء بيضاء شغالة 〰 — ركّزي على الخطوة بس.");});
  el("sound-off").addEventListener("click",function(){window.RafiqiFocus.stopSound();});
  el("focus-break").addEventListener("click",function(){window.RafiqiFocus.startBreak(5);});
  el("focus-stop").addEventListener("click",function(){window.RafiqiFocus.stop();});
  el("focus-again").addEventListener("click",function(){window.RafiqiFocus.start(el("focus-min").value);});
  el("focus-enough").addEventListener("click",function(){el("focus-after").style.display="none"; say("كفاية كده — برافو عليكِ! 🌸");});
  el("resume-place").addEventListener("click",function(){window.RafiqiFocus.resumeSavedPlace();});
  /* حارس */
  el("guard-limit").addEventListener("click",function(){window.RafiqiGuardian.setLimit(el("guard-limit-val").value); renderGuardian(); say("اتفقنا: حد السوشيال "+el("guard-limit-val").value+" دقيقة في اليوم. أنا معاكي. 💜");});
  el("guard-add").addEventListener("click",function(){say(window.RafiqiGuardian.addMinutes(el("guard-min-val").value)); renderGuardian();});
  el("guard-return").addEventListener("click",function(){say(window.RafiqiGuardian.socialDistraction(el("guard-what").value)); renderGuardian();});
  /* مالية */
  el("fin-budget").addEventListener("click",function(){window.RafiqiFinance.setBudget(el("fin-budget-val").value); renderFinance();});
  el("fin-add").addEventListener("click",function(){window.RafiqiFinance.addExpense(el("fin-label").value,el("fin-amount").value); renderFinance();});
  el("fin-wait").addEventListener("click",function(){say(window.RafiqiFinance.addWaiting(el("fin-label").value,el("fin-amount").value)); renderFinance();});
  /* رسائل */
  el("msg-draft").addEventListener("click",function(){
    var d=window.RafiqiMessaging.draftMessage(el("msg-to").value,el("msg-text").value,el("msg-angry").checked);
    say(d.kind==="angry"?"حفظت المسودة الغاضبة — وهي مش هتتبعت أبدًا. خدي دقيقة هدوء واكتبي نسخة هادئة. 💛":"حفظت المسودة الهادئة. خدي دقيقة هدوء (المؤقت شغال) وبعدها انسخيها وأرسليها بنفسك.");
    startCalmTimer(); renderMessages();
  });
  el("msg-send").addEventListener("click",function(){
    var s=S(); var last=s.messages.drafts[s.messages.drafts.length-1];
    if(last) say(window.RafiqiMessaging.sendDraft(last.id).msg);
  });
  el("msg-late").addEventListener("click",function(){window.RafiqiMessaging.addLateReminder(el("msg-late-person").value,el("msg-late-about").value); renderMessages();});
  /* حياة يومية */
  el("where-btn").addEventListener("click",function(){say(window.RafiqiDaily.whereIs(el("where-item").value));});
  el("where-save").addEventListener("click",function(){window.RafiqiDaily.setPlace(el("where-item").value,el("where-place").value); say("حفظت مكان «"+el("where-item").value+"» ✅");});
  el("goal-save").addEventListener("click",function(){window.RafiqiDaily.setWeeklyGoal(el("goal-input").value); render(); say("هدف الأسبوع اتحفظ 🌟");});
  el("reset-btn").addEventListener("click",function(){say(window.RafiqiDaily.resetRitual());});
  el("quiet-btn").addEventListener("click",function(){var s=S(); s.quietMode=!s.quietMode; window.RafiqiStore.save(); say(s.quietMode?"الوضع الهادئ شغال 🔕 — مفيش إشعارات دلوقتي.":"الوضع الهادئ اتقفل — رجعت الإشعارات. 🙂");});
  /* داعم */
  el("sup-save").addEventListener("click",function(){
    window.RafiqiSupporter.setSharing(el("sup-on").checked,el("sup-name").value,el("sup-role").value);
    renderSupport(); say(el("sup-on").checked?"المشاركة مفعّلة — الداعم يشوف الملخص وحالة المهام فقط.":"المشاركة متوقفة — محدش يشوف حاجة. 🔒");
  });
  el("sup-encourage").addEventListener("click",function(){say(window.RafiqiSupporter.encourage()); render();});
  /* إعدادات/خصوصية */
  el("export-btn").addEventListener("click",function(){window.RafiqiStore.exportJSON();});
  el("import-file").addEventListener("change",function(e){var f=e.target.files[0]; if(!f) return;
    window.RafiqiStore.importJSON(f,function(err){if(err) say("ملف غير صالح."); else {render(); say("استوردت بياناتك ✅");}});});
  el("delete-all-btn").addEventListener("click",function(){
    var c=el("delete-confirm").value.trim();
    if(c!=="أوافق على مسح كل بياناتي"){say("للمسح الكامل، اكتبي في الخانة: أوافق على مسح كل بياناتي"); return;}
    window.RafiqiStore.deleteAll(); render(); say("مسحت كل البيانات وبدأنا من جديد فاضيين تمامًا. 🌸");
  });
  el("motivation").addEventListener("change",function(e){S().motivation=e.target.value; window.RafiqiStore.save();});
  var mot=el("motivation"); if(mot) mot.value=S().motivation||"words";
  /* v6 — قاعدة البيانات المركزية: تسجيل الدخول + رقم المستخدم المسلسل من أول استخدام،
     ونبضة استخدام كل دقيقة أثناء فتح الصفحة. (قبل أول render عشان لوحة
     «قاعدة البيانات» في لوحة التحكم تعرض المستخدم من أول رسمة.) */
  if(window.RafiqiRegistry){
    window.RafiqiRegistry.logLogin();
    setInterval(function(){ window.RafiqiRegistry.logUsagePing(); },60000);
  }
  renderFinance(); renderMessages(); renderDailyLists(); render(); showView(S().view||"home");
  window.RafiqiNotif.startChecker();
  /* v8 — شاشتا الترحيب واختيار الطريقة (مرحلتا 2 و 3 من 16) */
  document.querySelectorAll(".wel-band").forEach(function(b){b.addEventListener("click",function(){
    welBand=b.dataset.welBand;
    document.querySelectorAll(".wel-band").forEach(function(x){x.classList.toggle("selected",x===b);});
  });});
  el("wel-start").addEventListener("click",function(){
    var s2=S();
    var nm=(el("wel-name").value||"").trim();
    if(nm) s2.profile.name=nm;
    s2.profile.ageBand=welBand||s2.profile.ageBand||"adult";
    window.RafiqiStore.save(); applyTheme(); render();
    rec("login","سجّل اسمه وفئته", (s2.profile.name||"")+" — "+BAND_LABEL[s2.profile.ageBand]);
    hideWelcome(); showModeChoice();
  });
  el("mode-step").addEventListener("click",function(){ completeEntry("step"); });
  el("mode-chat").addEventListener("click",function(){ completeEntry("chat"); });
  /* v8 — رحلة الدخول: الفيلم أولًا (يفتح تلقائيًا عند أول دخول)، وبعده
     شاشة الترحيب، وبعدها اختيار الطريقة. لو الفيلم اتشاف قبل كده ولسه
     ما أكملش الدخول، شاشة الترحيب تظهر على طول من غير ما تستنى الفيلم. */
  if(!S().onboarded){
    var filmSeen=false;
    try{ filmSeen=!!localStorage.getItem("rafiqi-film-seen"); }catch(e){}
    if(filmSeen) showWelcome();
  }
  setupNowSteps();
}
function renderFinance(){
  var s=S(); var box=el("fin-box"); if(!box) return;
  var spent=window.RafiqiFinance.spent(), rem=window.RafiqiFinance.remaining();
  var pct=Math.min(100,Math.round(100*spent/Math.max(1,s.weeklyBudget)));
  box.innerHTML="<p>ميزانية الأسبوع: <b>"+s.finance.weeklyBudget+" جنيه</b> • صرفتِ: <b>"+spent+" جنيه</b> • متبقّي: <b>"+rem+" جنيه</b></p>"
   +'<div class="progress"><i style="width:'+pct+'%"></i></div>'
   +"<h4>المصروفات</h4>"+(s.finance.expenses.map(function(e){return "<div class='task'>"+esc(e.label)+" — "+e.amount+" جنيه</div>";}).join("")||"<p class='muted'>لا مصروفات بعد.</p>")
   +"<h4>قائمة انتظار 24 ساعة</h4>"+(s.finance.waiting.map(function(w){return "<div class='task'>"+esc(w.label)+" — "+w.amount+" جنيه • "+window.RafiqiFinance.waitingLeft(w)+" <button class='btn small danger' onclick=\"RafiqiFinance.removeWaiting('"+w.id+"');RafiqiApp.render()\">إلغاء</button></div>";}).join("")||"<p class='muted'>لا مشتريات في الانتظار.</p>");
}
function renderMessages(){
  var s=S(); var box=el("msg-box"); if(!box) return;
  box.innerHTML="<h4>مسوداتي</h4>"+s.messages.drafts.map(function(d){
    return "<div class='task'><b>إلى: "+esc(d.to)+"</b> "+(d.kind==="angry"?'<span class="pill overdue">غاضبة — لا تُرسل أبدًا</span>':'<span class="pill">هادئة</span>')+"<br>"+esc(d.text)+"</div>";
  }).join("")
  +"<h4>تذكيرات الرد المتأخر</h4>"+s.messages.lateReminders.map(function(l){return "<div class='task'>"+esc(l.person)+" — "+esc(l.about)+" <button class='btn small ghost' onclick=\"RafiqiMessaging.removeLateReminder('"+l.id+"');RafiqiApp.render()\">تم الرد ✅</button></div>";}).join("");
}
function renderDailyLists(){
  var s=S();
  function list(id,arr,name){var box=el(id); if(!box) return;
    box.innerHTML=arr.map(function(x,i){var ck=window.RafiqiDaily.isChecked(name,i);
      return "<label style='display:block'><input type='checkbox' "+(ck?"checked":"")+" onchange=\"RafiqiDaily.toggleChecklist('"+name+"',"+i+")\"> "+esc(x)+"</label>";}).join("");}
  list("morning-list",s.daily.morning,"morning"); list("sleep-list",s.daily.sleep,"sleep"); list("leaving-list",s.daily.leaving,"leaving");
  var g=el("goal-input"); if(g) g.value=s.daily.weeklyGoal||"";
}
var calmInt=null;
function startCalmTimer(){
  var n=60; var box=el("calm-timer"); if(!box) return;
  if(calmInt) clearInterval(calmInt);
  calmInt=setInterval(function(){n--; box.textContent="وقفة هدوء: "+n+" ثانية… خدي نفس عميق 🌸";
    if(n<=0){clearInterval(calmInt); box.textContent="خلصت الدقيقة — دلوقتي القرار بهدوء. 🙂";}},1000);
}
function confirmSuggest(){
  var sugg=window._pendingSuggest||[];
  document.querySelectorAll("[data-sug]").forEach(function(cb){sugg[parseInt(cb.dataset.sug,10)].selected=cb.checked;});
  var added=window.RafiqiTasks.addSuggested(sugg);
  el("suggest-review").style.display="none"; el("smart-day").value="";
  say("أضفت "+added.length+" مهمة لجدولك ✅ والباقي متضافش — قرارك أنتِ.");
  render();
}
function cancelSuggest(){ el("suggest-review").style.display="none"; say("تمام، مضفتش حاجة. 👍"); }
window.RafiqiApp={init:init,showView:showView,goSection:goSection,say:say,sendChat:sendChat,render:render,renderBell:renderBell,
  startStep:startStep,deleteMemory:deleteMemory,confirmSuggest:confirmSuggest,cancelSuggest:cancelSuggest,
  openStartFlow:openStartFlow,rescueDay:rescueDay,openChatFull:openChatFull,closeChatFull:closeChatFull,
  routeFeeling:routeFeeling,classifyFeelingText:classifyFeelingText,renderProgress:renderProgress,renderDatabase:renderDatabase,
  revealChat:revealChat,scrollToHelp:scrollToHelp,afterFilm:afterFilm,showWelcome:showWelcome,showModeChoice:showModeChoice,completeEntry:completeEntry,
  openQuickDump:openQuickDump,openInterrupt:openInterrupt};
document.addEventListener("DOMContentLoaded",init);
})();
