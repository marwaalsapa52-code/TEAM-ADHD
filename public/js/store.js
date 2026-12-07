/* رفيقي — store.js | v8 — الحالة في localStorage + عزل كامل لكل مستخدم
 * v8 — أهم تغيير في النسخة (سبب v8 أصلًا):
 * - لا بيانات مزروعة عند أول تحميل أبدًا: لا اسم افتراضي، لا مهام مثال،
 *   لا ملف افتراضي. أول دخول يبدأ فاضيًا تمامًا (شاشة ترحيب «أهلاً بك في
 *   رفيقي») والمستخدم يسجّل اسمه وبياناته هو بنفسه.
 * - كل جهاز/مستخدم له مفتاح خاص به (device key) يُولَّد مرة واحدة على
 *   جهازه ويُحفظ في localStorage؛ كل بياناته محفوظة تحت مفتاح حالته
 *   الخاص به فقط. مستخدم على جهاز آخر له مفتاح مختلف تمامًا → حالة
 *   فاضية تمامًا، ولا يرى اسم ولا مهام ولا أي بيانات من مستخدم آخر أبدًا.
 * - بيانات المثال العامة (الموسومة «مثال») موجودة فقط في resetExamples()
 *   وتُزرع يدويًا فقط لو طُلبت صراحة — ولا تُزرع أبدًا عند أول تحميل،
 *   ولا تحتوي أي اسم أو بيانات شخصية حقيقية.
 */
(function(){
"use strict";
var DEVICE_KEY_NAME="rafiqi-device-key-v1";
function newDeviceKey(){
  var r="";
  try{
    if(window.crypto && window.crypto.getRandomValues){
      var a=new Uint8Array(16); window.crypto.getRandomValues(a);
      for(var i=0;i<a.length;i++) r+=("0"+a[i].toString(16)).slice(-2);
    }
  }catch(e){}
  if(!r){ for(var j=0;j<16;j++) r+=Math.floor(Math.random()*16).toString(16); }
  return "dev-"+r;
}
function deviceKey(){
  try{
    var k=localStorage.getItem(DEVICE_KEY_NAME);
    if(!k){ k=newDeviceKey(); localStorage.setItem(DEVICE_KEY_NAME,k); }
    return k;
  }catch(e){ return "dev-fallback"; }
}
var KEY="rafiqi-state-v8-"+deviceKey();
var DEFAULTS={
  version:8, profile:{name:"",ageBand:"adult"},
  energy:3, mood:"", motivation:"words", quiet:{start:"22:00",end:"07:00"},
  sidebarHidden:false, view:"home",
  /* v8 — الدخول: لم يكمل المستخدم رحلة الدخول بعد (فيلم ← ترحيب ← اختيار
     طريقة) ولم تُكشف المحادثة بعد — الاثنان يبدآن مغلقين. */
  onboarded:false, chatRevealed:false,
  tasks:[], appointments:[], chat:[], memory:[], achievements:[],
  guardian:{limitMin:60, todayMin:0, log:[], current:null},
  finance:{weeklyBudget:500, expenses:[], waiting:[]},
  messages:{drafts:[], lateReminders:[]},
  daily:{items:{}, morning:[], sleep:[], leaving:[], weeklyGoal:""},
  supporter:{enabled:false, name:"", role:""},
  notifications:[], notifCounts:{}, focus:{sessions:0,totalMin:0},
  savedPlace:null, brainDump:[], weeklyReview:{}, interruptions:[],
  dailyLogs:[], sheetWebhook:"",
  registryUserId:"",
};
/* حالة فاضية تمامًا — دي حالة أول دخول لأي مستخدم جديد على أي جهاز. */
function blank(){
  return JSON.parse(JSON.stringify(DEFAULTS));
}
/* بيانات مثال عامة فقط (موسومة «مثال») — تُزرع يدويًا فقط عبر resetExamples()
 * ولا تُستخدم أبدًا عند أول تحميل. لا اسم شخصي، لا موعد حقيقي، لا بيانات تخص أحدًا. */
function seedExamples(){
  var s=blank();
  var T=function(id,title,band,pri,due,mins){return{id:id,title:title,band:band,priority:pri,due:due,estMin:mins,state:"not_started",example:true,createdAt:"2026-12-08"};};
  s.tasks=[
    T("t1","مثال: حل واجب الرياضيات — صفحة واحدة","child","high","2026-12-09T17:00:00+02:00",20),
    T("t2","مثال: ترتيب حقيبة المدرسة وتجهيز اللبس لبكرة","child","medium","2026-12-08T20:00:00+02:00",10),
    T("t3","مثال: قراءة قصة قصيرة 10 دقائق","child","low","2026-12-10T19:00:00+02:00",10),
    T("t4","مثال: مراجعة درس العلوم وتلخيصه في 5 نقاط","teen","high","2026-12-10T18:00:00+02:00",30),
    T("t5","مثال: تجهيز مشروع المدرسة — الجزء الأول","teen","high","2026-12-12T18:00:00+02:00",45),
    T("t6","مثال: ترتيب غرفتي ومكان المذاكرة","teen","medium","2026-12-09T20:00:00+02:00",15),
    T("t7","مثال: تجهيز ملف الشغل — أهم شغل اليوم","adult","high","2026-12-10T12:00:00+02:00",60),
    T("t8","مثال: ترتيب ميزانية الأسبوع","adult","medium","2026-12-11T18:00:00+02:00",20),
    T("t9","مثال: مشي 20 دقيقة وشرب ماء","adult","low","2026-12-08T19:00:00+02:00",20)
  ];
  s.appointments=[{id:"a1",title:"مثال: موعد مهم",at:"2026-12-13T10:00:00+02:00",important:true,example:true,taskId:"a1-task"}];
  s.tasks.push({id:"a1-task",title:"مثال: موعد مهم",band:"adult",priority:"high",due:"2026-12-13T10:00:00+02:00",estMin:60,state:"not_started",example:true,appointment:true});
  s.finance.expenses=[{id:"e1",label:"مثال: أدوات مدرسية",amount:75,date:"2026-12-08"}];
  s.finance.waiting=[{id:"w1",label:"مثال: سماعات جديدة",amount:1200,addedAt:Date.now(),waitUntil:Date.now()+24*3600*1000}];
  s.messages.drafts=[
    {id:"d1",to:"مثال: معلمي",text:"مثال: مساء الخير، هل يمكن تأجيل الموعد ليوم آخر؟ شكرًا لحضرتك.",kind:"calm",example:true},
    {id:"d2",to:"—",text:"مثال: مسودة غاضبة — لا تُرسل أبدًا. اكتبها هنا واتركها تهدأ.",kind:"angry",example:true}
  ];
  s.messages.lateReminders=[{id:"l1",person:"صديق (مثال)",about:"تحديد موعد للمذاكرة",due:"2026-12-08"}];
  s.daily.items={keys:"درج المدخل",glasses:"على مكتب المذاكرة"};
  s.daily.weeklyGoal="مثال: أنجز 3 مهام مهمة هذا الأسبوع بدون تأجيل";
  s.daily.morning=["الاستيقاظ وشرب ماء","تجهيز الحقيبة","مراجعة جدول اليوم"];
  s.daily.sleep=["إغلاق الشاشات قبل النوم بساعة","تجهيز ملابس الغد","قراءة صفحة هادئة"];
  s.daily.leaving=["المفاتيح","الهاتف","الحقيبة"];
  s.memory=[
    {id:"m1",pattern:"تأجيل المهام المسائية بعد 20:00",evidence:6,confidence:"متوسطة"},
    {id:"m2",pattern:"البدء أسهل بعد تقسيم المهمة لخطوة دقيقتين",evidence:7,confidence:"عالية"}
  ];
  s.achievements=[{id:"ac1",text:"مثال: أنجزت أول مهمة بدون تأجيل",date:"2026-12-08"}];
  s.chat=[{role:"bot",text:"أهلًا بك في رفيقي 🌸 أنا معك خطوة بخطوة، خطوة واحدة صغيرة في كل مرة. قل لي: ما أول شيء في بالك الآن؟"}];
  return s;
}
function load(){
  try{
    var raw=localStorage.getItem(KEY);
    if(raw){
      var s=JSON.parse(raw);
      /* دمج آمن مع الافتراضيات الحالية (لو نسخة أقدم ناقصها حقول جديدة) */
      var merged=blank();
      Object.keys(s||{}).forEach(function(k){ merged[k]=s[k]; });
      merged.version=8;
      return merged;
    }
  }catch(e){}
  /* أول تحميل على هذا الجهاز/المستخدم: حالة فاضية تمامًا — لا زرع. */
  var s2=blank(); save(s2); return s2;
}
function save(s){ try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){} }
var state=load();
function uid(p){return (p||"id")+"-"+Date.now().toString(36)+"-"+Math.floor(Math.random()*1e6).toString(36);}
function exportJSON(){
  var blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="rafiqi-data.json"; a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
}
function importJSON(file,cb){
  var r=new FileReader();
  r.onload=function(){ try{var s=JSON.parse(r.result); state=Object.assign(blank(),s); state.version=8; save(state); cb(null);}catch(e){cb(e);} };
  r.readAsText(file);
}
/* مسح كل البيانات: يرجع لحالة فاضية تمامًا (مش بيانات مثال). */
function deleteAll(){
  localStorage.removeItem(KEY); state=blank(); save(state);
}
/* زرع بيانات المثال العامة يدويًا فقط — لا يُستدعى أبدًا تلقائيًا. */
function resetExamples(){ state=seedExamples(); save(state); }
window.RafiqiStore={state:function(){return state;},save:function(){save(state);},uid:uid,exportJSON:exportJSON,importJSON:importJSON,deleteAll:deleteAll,resetExamples:resetExamples,KEY:KEY,deviceKey:deviceKey,blank:blank};
})();
