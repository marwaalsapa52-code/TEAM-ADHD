/* رفيقي — registry.js | v6 — قاعدة البيانات المركزية للباحثة (back end داخل التطبيق)
   كل مستخدم يأخذ رقمًا مسلسلًا تلقائيًا (RFQ-0001، RFQ-0002...) من أول استخدام،
   وكل ما يفعله يُسجَّل تلقائيًا كحدث بوقته مرتبطًا برقمه، من غير أي ضغطة زر.
   - التخزين على جهاز المستخدم (localStorage) — يعمل بالكامل من غير إنترنت.
   - عند ضبط Supabase في الإعدادات: تُرسَل نسخة من الأحداث إلى جداول
     registry_users / registry_events / registry_daily في السحابة (بصمت، بلا فشل ظاهر).
   - لوحة «قاعدة البيانات» للباحثة فقط: جدول المستخدمين، إحصائية «كم حد استفاد من كل جزء»،
     سجل الأحداث، التقدم اليومي — مع بحث وفلترة وتصدير Excel/CSV.
   - سجل التتبع «سجل التتبع» للمستخدم نفسه يقرأ من نفس السجل (انظر tracking.js).
   لا بيانات تُرسَل لأي مكان إلا بضغطة زر صريحة من الباحثة (تصدير) أو بضبط Supabase. */

(function(){
  "use strict";
  /* v8 — عزل كامل: سجل كل جهاز/مستخدم منفصل بمفتاح جهازه الخاص —
     لا مستخدم يرى سجل مستخدم آخر أبدًا (نفس مفتاح الجهاز في store.js). */
  var KEY="rafiqi-registry-v8-"+(window.RafiqiStore&&window.RafiqiStore.deviceKey?window.RafiqiStore.deviceKey():"dev");

  /* أقسام التطبيق التي تُقاس — كل قسم = جزء من رفيقي نريد أن نعرف كم حد استفاد منه */
  var CATEGORIES=[
    {id:"login",     label:"الدخول والاستخدام"},
    {id:"tasks",     label:"المهام والتنظيم"},
    {id:"focus",     label:"التركيز"},
    {id:"study",     label:"المذاكرة"},
    {id:"support",   label:"الدعم النفسي والرسائل"},
    {id:"social",    label:"السوشيال ميديا"},
    {id:"braindump", label:"فضفضة دماغك"},
    {id:"chat",      label:"المحادثة مع رفيقي"},
    {id:"calm",      label:"الهدوء والاستراحة"},
    {id:"state",     label:"حالتي اليومية"},
    {id:"play",      label:"اللعب والمكافآت"},
    {id:"appoint",   label:"المواعيد والتقويم"},
    {id:"finance",   label:"المصاريف والميزانية"}
  ];
  function catLabel(id){
    for(var i=0;i<CATEGORIES.length;i++) if(CATEGORIES[i].id===id) return CATEGORIES[i].label;
    return id;
  }
  function todayStr(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  function blank(){ return {seq:1, users:[], events:[], daily:[], usageDay:"", usageMinutes:0}; }
  function load(){
    try{
      var raw=localStorage.getItem(KEY);
      if(!raw) return blank();
      var d=JSON.parse(raw);
      if(!d||!Array.isArray(d.users)||!Array.isArray(d.events)||!Array.isArray(d.daily)) return blank();
      if(!d.seq) d.seq=d.users.length+1;
      return d;
    }catch(e){ return blank(); }
  }
  function save(d){ try{ localStorage.setItem(KEY, JSON.stringify(d)); }catch(e){} }

  /* اسم المستخدم والفئة من ملف التعريف الحالي (RafiqiStore) */
  function currentProfile(){
    try{
      if(window.RafiqiStore && window.RafiqiStore.state){
        var s=window.RafiqiStore.state();
        var p=s.profile||{};
        return {name:(p.name||"").trim()||"مستخدم", band:p.ageBand||"adult"};
      }
    }catch(e){}
    return {name:"مستخدم", band:"adult"};
  }
  function bandLabel(b){ return b==="child"?"طفل 6–12":(b==="teen"?"مراهق 13–17":"بالغ 18+"); }

  /* يضمن وجود مستخدم مسجَّل: ينشئ رقمًا مسلسلًا جديدًا عند أول استخدام فقط */
  function ensureUser(){
    var d=load(), prof=currentProfile();
    var u=null;
    /* اربط بالملف الحالي إن كان له رقم محفوظ في الإعدادات */
    var savedId=null;
    try{ if(window.RafiqiStore && window.RafiqiStore.state) savedId=window.RafiqiStore.state().registryUserId||null; }catch(e){}
    if(savedId) for(var i=0;i<d.users.length;i++) if(d.users[i].id===savedId){ u=d.users[i]; break; }
    if(!u){
      /* نفس الاسم والفئة موجود من قبل؟ أعد استخدام رقمه بدل إنشاء رقم جديد */
      for(var j=0;j<d.users.length;j++) if(d.users[j].name===prof.name && d.users[j].band===prof.band){ u=d.users[j]; break; }
    }
    if(!u){
      var code="RFQ-"+String(d.seq).padStart(4,"0");
      u={id:code, code:code, name:prof.name, band:prof.band, createdAt:new Date().toISOString(), lastLogin:new Date().toISOString()};
      d.users.push(u); d.seq+=1; save(d);
      try{ if(window.RafiqiStore && window.RafiqiStore.state){ var s=window.RafiqiStore.state(); s.registryUserId=code; window.RafiqiStore.save(); } }catch(e){}
    }else{
      u.name=prof.name; u.band=prof.band; u.lastLogin=new Date().toISOString();
      save(d);
      try{ if(window.RafiqiStore && window.RafiqiStore.state){ var s2=window.RafiqiStore.state(); if(s2.registryUserId!==u.id){ s2.registryUserId=u.id; window.RafiqiStore.save(); } } }catch(e){}
    }
    return u;
  }

  /* يسجّل دخول اليوم مرة واحدة (أول فتح للتطبيق في اليوم) */
  function logLogin(){
    try{
      var d=load(), u=ensureUser(), t=todayStr();
      var done=false;
      for(var i=0;i<d.events.length;i++){
        var ev=d.events[i];
        if(ev.userId===u.id && ev.category==="login" && ev.action==="دخول للتطبيق" && (ev.at||"").slice(0,10)===t){ done=true; break; }
      }
      if(!done) record("login","دخول للتطبيق","فتح رفيقي");
      return u;
    }catch(e){ return null; }
  }

  /* يسجّل حدثًا واحدًا — تُستدعى من كل فعل حقيقي في التطبيق. لا تفشل أبدًا بصوت عالٍ. */
  function record(category, action, detail){
    try{
      var d=load(), u=ensureUser(), now=new Date(), t=todayStr();
      var ev={id:"ev"+Date.now()+Math.floor(Math.random()*1000), userId:u.id, category:category, action:action, detail:detail||"", at:now.toISOString(), synced:false};
      d.events.push(ev);
      /* صف التقدم اليومي لهذا المستخدم */
      var row=null;
      for(var i=0;i<d.daily.length;i++) if(d.daily[i].userId===u.id && d.daily[i].date===t){ row=d.daily[i]; break; }
      if(!row){ row={userId:u.id, date:t, eventsCount:0, tasksDone:0, focusMinutes:0, usageMinutes:0}; d.daily.push(row); }
      row.eventsCount+=1;
      if(category==="tasks" && /أنجز|أكمل|خلّص/.test(action)) row.tasksDone+=1;
      if(category==="focus" && /جلسة تركيز/.test(action)){
        var m=parseInt(String(detail).replace(/[^\d]/g,""),10);
        if(!isNaN(m)) row.focusMinutes+=m;
      }
      save(d);
      /* مزامنة صامتة مع Supabase إن كان مضبوطًا */
      try{ if(window.RafiqiSupabase && window.RafiqiSupabase.syncRegistry) window.RafiqiSupabase.syncRegistry(); }catch(e){}
      return ev;
    }catch(e){ return null; }
  }

  /* نبضة استخدام: تُستدعى كل دقيقة أثناء فتح الصفحة — تسجّل دقائق الاستخدام */
  function logUsagePing(){
    try{
      var d=load(), u=ensureUser(), t=todayStr();
      if(d.usageDay!==t){ d.usageDay=t; d.usageMinutes=0; }
      d.usageMinutes+=1;
      var row=null;
      for(var i=0;i<d.daily.length;i++) if(d.daily[i].userId===u.id && d.daily[i].date===t){ row=d.daily[i]; break; }
      if(!row){ row={userId:u.id, date:t, eventsCount:0, tasksDone:0, focusMinutes:0, usageMinutes:0}; d.daily.push(row); }
      row.usageMinutes=d.usageMinutes;
      save(d);
      return d.usageMinutes;
    }catch(e){ return 0; }
  }

  function getUsers(){ return load().users.slice(); }
  function getEvents(filter){
    filter=filter||{};
    var d=load(), out=[];
    for(var i=0;i<d.events.length;i++){
      var ev=d.events[i];
      if(filter.userId && ev.userId!==filter.userId) continue;
      if(filter.category && ev.category!==filter.category) continue;
      if(filter.date && (ev.at||"").slice(0,10)!==filter.date) continue;
      if(filter.q){
        var q=String(filter.q).trim();
        if(q && (ev.action+" "+ev.detail+" "+ev.userId).indexOf(q)<0) continue;
      }
      out.push(ev);
    }
    return out.sort(function(a,b){ return (b.at||"")<(a.at||"")?-1:1; });
  }
  function getDaily(filter){
    filter=filter||{};
    var d=load(), out=[];
    for(var i=0;i<d.daily.length;i++){
      var r=d.daily[i];
      if(filter.userId && r.userId!==filter.userId) continue;
      if(filter.date && r.date!==filter.date) continue;
      out.push(r);
    }
    return out.sort(function(a,b){ return (b.date||"")<(a.date||"")?-1:1; });
  }
  function userById(id){ var d=load(); for(var i=0;i<d.users.length;i++) if(d.users[i].id===id) return d.users[i]; return null; }
  function currentUser(){ return ensureUser(); }

  /* إحصائية «كم حد استفاد من كل جزء»: عدد مستخدمين مختلفين + عدد أحداث لكل قسم */
  function byCategory(){
    var d=load(), map={};
    CATEGORIES.forEach(function(c){ map[c.id]={id:c.id, label:c.label, users:{}, events:0}; });
    d.events.forEach(function(ev){
      var m=map[ev.category]; if(!m) return;
      m.events+=1; m.users[ev.userId]=true;
    });
    var out=[];
    CATEGORIES.forEach(function(c){
      var m=map[c.id];
      out.push({id:c.id, label:c.label, usersCount:Object.keys(m.users).length, events:m.events});
    });
    return out;
  }

  /* ملخص مستخدم واحد: مهام منجزة، دقائق تركيز، أيام نشطة، أسباب عدم الإكمال */
  function userSummary(userId){
    var d=load(), evs=d.events.filter(function(e){ return e.userId===userId; });
    var days={}; var tasksDone=0, focusMin=0, dumps=0, chats=0, support=0, study=0;
    evs.forEach(function(e){
      days[(e.at||"").slice(0,10)]=true;
      if(e.category==="tasks" && /أنجز|أكمل|خلّص/.test(e.action)) tasksDone+=1;
      if(e.category==="focus" && /جلسة تركيز/.test(e.action)){ var m=parseInt(String(e.detail).replace(/[^\d]/g,""),10); if(!isNaN(m)) focusMin+=m; }
      if(e.category==="braindump") dumps+=1;
      if(e.category==="chat") chats+=1;
      if(e.category==="support") support+=1;
      if(e.category==="study") study+=1;
    });
    return {events:evs.length, activeDays:Object.keys(days).length, tasksDone:tasksDone, focusMin:focusMin, dumps:dumps, chats:chats, support:support, study:study};
  }

  /* ---------- لوحة «قاعدة البيانات» للباحثة ---------- */
  function databasePanelHTML(filter){
    filter=filter||{};
    var users=getUsers(), evs=getEvents(filter), daily=getDaily(filter), stats=byCategory();
    var u=userById(filter.userId||"");
    var h="";
    h+='<h3>🗄️ قاعدة البيانات — للباحثة فقط</h3>';
    h+='<p class="muted">كل مستخدم له رقم مسلسل مختلف، وكل ما يفعله يُسجَّل تلقائيًا بوقته — من غير أي إرسال أو زر. البيانات محفوظة على جهاز المستخدم، وتُجمَّع مركزيًا في Supabase عند ضبطه في الإعدادات.</p>';
    /* بحث وفلترة */
    h+='<div class="row"><input type="text" id="db-q" placeholder="ابحثي بالاسم أو بالرقم (مثال: RFQ-0001)" value="'+esc(filter.q||"")+'" style="max-width:260px">';
    h+='<input type="date" id="db-date" value="'+esc(filter.date||"")+'" style="max-width:170px">';
    h+='<select id="db-cat" style="max-width:190px"><option value="">كل الأقسام</option>';
    CATEGORIES.forEach(function(c){ h+='<option value="'+c.id+'"'+(filter.category===c.id?" selected":"")+'>'+esc(c.label)+'</option>'; });
    h+='</select>';
    h+='<select id="db-user" style="max-width:190px"><option value="">كل المستخدمين</option>';
    users.forEach(function(x){ h+='<option value="'+esc(x.id)+'"'+(filter.userId===x.id?" selected":"")+'>'+esc(x.id)+' — '+esc(x.name)+'</option>'; });
    h+='</select>';
    h+='<button class="btn small" id="db-apply">🔍 عرض</button>';
    h+='<button class="btn small green" id="db-export">⬇️ تصدير Excel/CSV</button></div>';
    /* 1) جدول المستخدمين */
    h+='<h3 style="margin-top:18px">👥 المستخدمون ('+users.length+')</h3>';
    if(!users.length) h+='<p class="muted">لا يوجد مستخدمون بعد — يظهر أول مستخدم تلقائيًا من أول استخدام للتطبيق.</p>';
    else{
      h+='<div style="overflow:auto"><table><tr><th>الرقم المسلسل</th><th>الاسم</th><th>الفئة</th><th>أول تسجيل</th><th>آخر دخول</th><th>أحداث</th></tr>';
      users.forEach(function(x){
        var n=userSummary(x.id);
        h+='<tr><td><b>'+esc(x.id)+'</b></td><td>'+esc(x.name)+'</td><td>'+esc(bandLabel(x.band))+'</td><td>'+esc((x.createdAt||"").slice(0,10))+'</td><td>'+esc((x.lastLogin||"").slice(0,10))+'</td><td>'+n.events+'</td></tr>';
      });
      h+='</table></div>';
    }
    /* 2) إحصائية الاستفادة من كل جزء */
    h+='<h3 style="margin-top:18px">📊 كم حد استفاد من كل جزء؟</h3>';
    h+='<div style="overflow:auto"><table><tr><th>الجزء</th><th>عدد المستخدمين</th><th>عدد مرات الاستخدام</th></tr>';
    stats.forEach(function(s){
      h+='<tr><td>'+esc(s.label)+'</td><td><b>'+s.usersCount+'</b></td><td>'+s.events+'</td></tr>';
    });
    h+='</table></div>';
    /* 3) التقدم اليومي */
    h+='<h3 style="margin-top:18px">📅 التقدم اليومي'+(u?" — "+esc(u.name)+" ("+esc(u.id)+")":"")+'</h3>';
    if(!daily.length) h+='<p class="muted">لا يوجد تقدم مسجَّل بعد.</p>';
    else{
      h+='<div style="overflow:auto"><table><tr><th>اليوم</th><th>المستخدم</th><th>أحداث</th><th>مهام منجزة</th><th>دقائق تركيز</th><th>دقائق استخدام</th></tr>';
      daily.slice(0,60).forEach(function(r){
        var uu=userById(r.userId);
        h+='<tr><td>'+esc(r.date)+'</td><td>'+esc(uu?uu.name:r.userId)+' ('+esc(r.userId)+')</td><td>'+r.eventsCount+'</td><td>'+r.tasksDone+'</td><td>'+r.focusMinutes+'</td><td>'+r.usageMinutes+'</td></tr>';
      });
      h+='</table></div>';
    }
    /* 4) سجل الأحداث */
    h+='<h3 style="margin-top:18px">🧾 سجل الأحداث ('+evs.length+')</h3>';
    if(!evs.length) h+='<p class="muted">لا توجد أحداث مطابقة للفلتر.</p>';
    else{
      h+='<div style="overflow:auto"><table><tr><th>الوقت</th><th>المستخدم</th><th>القسم</th><th>الحدث</th><th>تفصيل</th></tr>';
      evs.slice(0,200).forEach(function(e){
        var uu=userById(e.userId);
        h+='<tr><td>'+esc((e.at||"").slice(0,16).replace("T"," "))+'</td><td>'+esc(uu?uu.name:e.userId)+' ('+esc(e.userId)+')</td><td>'+esc(catLabel(e.category))+'</td><td>'+esc(e.action)+'</td><td>'+esc(e.detail||"")+'</td></tr>';
      });
      h+='</table></div>';
      if(evs.length>200) h+='<p class="muted">معروض أول 200 حدث — صدّري الملف الكامل بزر التصدير.</p>';
    }
    return h;
  }

  /* ---------- تصدير Excel/CSV ---------- */
  function toCSV(rows){
    function q(v){ v=String(v==null?"":v); return '"'+v.replace(/"/g,'""')+'"'; }
    var lines=["\uFEFFالرقم المسلسل,الاسم,الفئة,القسم,الحدث,التفصيل,الوقت"];
    rows.forEach(function(e){
      var u=userById(e.userId);
      lines.push([q(e.userId), q(u?u.name:""), q(u?bandLabel(u.band):""), q(catLabel(e.category)), q(e.action), q(e.detail||""), q(e.at||"")].join(","));
    });
    return lines.join("\r\n");
  }
  function downloadCSV(filename, csv){
    try{
      var blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
      var a=document.createElement("a");
      a.href=URL.createObjectURL(blob); a.download=filename; document.body.appendChild(a); a.click();
      setTimeout(function(){ try{ URL.revokeObjectURL(a.href); a.remove(); }catch(e){} },500);
      return true;
    }catch(e){ return false; }
  }
  function exportEventsCSV(filter){
    return downloadCSV("rafiqi-registry-events.csv", toCSV(getEvents(filter||{})));
  }

  /* بيانات خام للمزامنة مع Supabase (تُستدعى من supabase.js) */
  function pendingEvents(){
    var d=load();
    return d.events.filter(function(e){ return !e.synced; });
  }
  function markSynced(ids){
    var d=load(), changed=false;
    d.events.forEach(function(e){ if(ids.indexOf(e.id)>=0 && !e.synced){ e.synced=true; changed=true; } });
    if(changed) save(d);
  }
  function rawData(){ return load(); }

  window.RafiqiRegistry={
    ensureUser:ensureUser, logLogin:logLogin, record:record, logUsagePing:logUsagePing,
    getUsers:getUsers, getEvents:getEvents, getDaily:getDaily, userById:userById,
    currentUser:currentUser, userSummary:userSummary, byCategory:byCategory,
    databasePanelHTML:databasePanelHTML, exportEventsCSV:exportEventsCSV,
    pendingEvents:pendingEvents, markSynced:markSynced, rawData:rawData,
    categories:CATEGORIES, catLabel:catLabel
  };
})();
