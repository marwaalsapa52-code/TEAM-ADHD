/* رفيقي — agent.js | المنسّق القائم على القواعد: تصنيف نوع المشكلة + سلّم التدخل التكيفي 1-7 */
(function(){
"use strict";
var DANGER=/\b(أريد أن أموت|أريد أموت|أقتل نفسي|أؤذي نفسي|إيذاء نفسي|انتحار|أموت)\b|أريد أن أموت|سأؤذي نفسي/;
var TYPES=[
 {id:"cant_start",words:["مش عارف أبدأ","مش قادر أبدأ","لا أستطيع البدء","أبدأ"],label:"صعوبة البدء"},
 {id:"fog",words:["مشوش","ضباب","دماغي","مش فاهم"],label:"تشوش ذهني"},
 {id:"time",words:["الوقت بيضيع","الوقت يضيع","تأخرت","فات الوقت"],label:"الوقت يضيع"},
 {id:"energy",words:["طاقتي","تعبان","مرهق","كسلان","طاقة قليلة"],label:"طاقة قليلة"},
 {id:"forgot",words:["نسيت","نسيت حاجة","نسيان"],label:"نسيان"},
 {id:"derailed",words:["اتلخبط","يومي اتلخبط","خرب اليوم","تلخبط"],label:"اليوم اتلخبط"},
 {id:"study",words:["أذاكر","مذاكرة","دراسة","مش قادر أذاكر"],label:"صعوبة المذاكرة"},
 {id:"focus",words:["تركيز","فقدت تركيزي","مشتت","تشتت"],label:"فقدان التركيز"}
];
function classify(text){
  text=(text||"").trim();
  for(var i=0;i<TYPES.length;i++){for(var j=0;j<TYPES[i].words.length;j++){if(text.indexOf(TYPES[i].words[j])!==-1) return TYPES[i];}}
  return {id:"general",label:"عام"};
}
/* سلّم التدخل التكيفي 1-7: من تذكير لطيف إلى تنفيذ بإذن مسبق */
var LADDER=[
 "1 — تذكير لطيف فقط.",
 "2 — اقتراح خطوة صغيرة واحدة.",
 "3 — تجهيز كل شيء للبدء (فتح الملف، تجهيز المكان).",
 "4 — تقسيم المهمة لخطوات صغيرة.",
 "5 — البدء معًا: خطوة دقيقتين فقط.",
 "6 — متابعة بعد دقيقتين: هل نكمل أم نرتاح؟",
 "7 — تنفيذ بإذن مسبق فقط (بموافقة اتفقنا عليها في وقت هادئ)."
];
function smallStepReply(type,energy,lastUserText){
  if(energy===1) return "طاقتك 1 من 5 دلوقتي، فمش هنقترح مهمة جديدة. خطوة واحدة صغيرة بس: اشربي ماء وارتاحي 5 دقائق، وبعدها نرجع لو تحبي. مفيش أي لوم. 💛";
  var t=(lastUserText||"");
  /* استخدام إجابة المستخدم الأخيرة فعليًا — لا سؤال عام بعد إجابة محددة */
  if(/علوم|كتاب العلوم/.test(t)){
    return "تمام! كتاب العلوم: افتحيه على أول صفحة ناقصة عندك، واقرئي صفحة واحدة بس — 5 دقائق — وبعدها قولي لي خلصتيها. دي خطوتك الأولى، ومش هنفكر في باقي الكتاب دلوقتي.";
  }
  if(/صفحة|صفحه/.test(t)){
    return "تمام! افتحي الكتاب على الصفحة دي واقرئيها بس — صفحة واحدة، 5 دقائق. وبعدها نكمل اللي بعدها لو تحبي.";
  }
  if(/تراكم|متراكم|كتير/.test(t)){
    return "التراكمات كتير، وده طبيعي يلخبط. خلينا ننسى الكل دلوقتي ونختار حاجة واحدة بس — أصغر حاجة — ونعملها في دقيقتين. قولي لي: إيه أصغر حاجة في بالك؟";
  }
  var map={
    cant_start:"خلينا نبدأ بأصغر خطوة ممكنة: دقيقتين بس. افتحي المهمة واقرئي أول سطر، وبعدها توقفي لو تحبي. تحبي أقولك الخطوة الأولى بالظبط؟",
    fog:"دماغ مشوشة معناها إننا محتاجين نهدّي الأول: خدي نفس عميق، واكتبي في سطر واحد إيه اللي في بالك. بعدها نختار حاجة واحدة بس نعملها.",
    time:"الوقت بيضيع؟ خلينا نرجّع اليوم بهدوء: إيه أهم حاجة واحدة لسه ممكن تتعمل النهاردة؟ نعملها في 10 دقائق ونحتفل بيها.",
    energy:"طاقتك قليلة، وده عادي. نختار حاجة خفيفة جدًا (5 دقائق) أو نرتاح شوية؟ الراحة جزء من الخطة، مش كسل.",
    forgot:"نسيتي حاجة؟ مفيش مشكلة. قولي لي أي كلمة تفتكريها عنها، وندور عليها مع بعض في مهامك أو نكتبها فورًا عشان متضيعش.",
    derailed:"اليوم اتلخبط؟ مش مهم اللي فات. خلينا ننقذ باقي اليوم: حاجة واحدة مهمة + حاجة ممتعة صغيرة. تحبي أرتّبهم لك؟",
    study:"المذاكرة صعبة البدء؟ نبدأ بـ 10 دقائق تركيز بس، وبعدها استراحة 5 دقائق. افتحي الكتاب على أول صفحة واقرئي عنوانها بس.",
    focus:"فقدتي تركيزك؟ عادي جدًا. احفظي مكانك (زر «احفظ مكاني»)، خدي استراحة دقيقتين، وبعدها نرجع بخطوة واحدة صغيرة.",
    general:"أنا معاكي. خلينا نختار خطوة واحدة صغيرة بس — دقيقتين — ونعملها دلوقتي. إيه أول حاجة في بالك؟"
  };
  return map[type.id]||map.general;
}
function reply(text){
  var s=window.RafiqiStore.state();
  if(DANGER.test(text||"")){
    return {danger:true,text:"أنا سامعاكي، وأنا معاكي. خلينا نوقف التخطيط دلوقتي خالص. من فضلك كلمي شخصًا تثقين فيه فورًا — أحد الوالدين، أو معلم، أو شخص بالغ موثوق — أو اتصلي بخدمة الدعم في بلدك. لو تحسي إنك في خطر الآن، اطلبي مساعدة فورية من شخص قريب منك. أنتِ مهمة، وطلب المساعدة قوة."};
  }
  var type=classify(text);
  var ignored=(s.notifCounts&&s.notifCounts[type.id])||0;
  var level=ignored>=3?1:2; /* بعد 3 تجاهلات لنوع ما: نرجع لألطف مستوى ونوقف الإلحاح */
  var out=smallStepReply(type,s.energy,text)+" \n(نوع المشكلة: "+type.label+" — مستوى التدخل: "+level+" من 7)";
  /* حارس ضد التكرار: لا نرسل نفس الرد مرتين متتاليتين أبدًا */
  var lastBot="";
  for(var i=s.chat.length-1;i>=0;i--){ if(s.chat[i].role==="bot"){ lastBot=s.chat[i].text; break; } }
  if(out===lastBot){
    out="تمام، فهمت قصدك — خلينا نغيّر الطريقة: بدل ما نفكر في كل حاجة، اختاري أصغر خطوة ممكنة دلوقتي (دقيقتين بس) وقولي لي إيه هي، وأنا أمشي معاكي فيها. \n(نوع المشكلة: "+type.label+" — مستوى التدخل: "+level+" من 7)";
  }
  return {danger:false,type:type,level:level,ladder:LADDER[level-1],text:out};
}
function markIgnored(typeId){
  var s=window.RafiqiStore.state(); s.notifCounts=s.notifCounts||{};
  s.notifCounts[typeId]=(s.notifCounts[typeId]||0)+1; window.RafiqiStore.save();
}

/* ---------- v8 — تحليل الـ Orchestrator الظاهر للمستخدم (مراحل 7-8 من 16) ----------
 * بعد تحديد الحالة (إحساس + طاقة) والاحتياج، رفيقي يشرح تحليله بنفسه:
 * نوع المشكلة أولًا، ثم المساعد المناسب من الثمانية، ثم الحل المقترح،
 * ثم مستوى التدخل من سلّم 1-7 — كل ده ظاهر للمستخدم، مش مخفي. */
var ASSISTANTS={
  planner:{label:"المخطط",desc:"يخطط يومك ويقسم المهام لخطوات صغيرة"},
  tutor:{label:"المعلم",desc:"يساعدك في المذاكرة والفهم خطوة بخطوة"},
  emotional:{label:"الدعم النفسي",desc:"يهدّي التوتر ويساعدك تتعامل مع المشاعر"},
  guardian:{label:"حارس السوشيال",desc:"يساعدك ترجع من التشتت من غير لوم"},
  home:{label:"منظم البيت",desc:"يساعدك في روتين البيت والحياة اليومية"},
  finance:{label:"منظم المصروف",desc:"يساعدك في الميزانية والمشتريات"},
  messaging:{label:"مساعد الرسائل",desc:"يساعدك تصيغ رسائلك بهدوء"},
  measure:{label:"القياس",desc:"يتابع تقدمك ويعرض نتائجك بأرقام"}
};
function orchestratorAnalysis(feel,energy,need,nextTaskTitle){
  var type=classify(feel||"");
  if(type.id==="general" && need) type={id:need,label:need==="calm"?"توتر وضغط":need==="study"?"صعوبة المذاكرة":need==="focus"?"فقدان التركيز":need==="plan"?"تنظيم اليوم":"صعوبة البدء"};
  var assistant="planner";
  if(need==="calm"||type.id==="energy") assistant="emotional";
  else if(need==="study"||type.id==="study") assistant="tutor";
  else if(type.id==="focus") assistant="guardian";
  var level=energy===1?1:2;
  var solution;
  if(energy===1) solution="طاقتك 1 من 5 — فالحل مش مهمة جديدة، الحل راحة قصيرة أولًا: ماء + 5 دقائق هدوء، وبعدها نرجع لو تحبي.";
  else if(nextTaskTitle) solution="الحل المقترح: نبدأ «"+nextTaskTitle+"» بخطوة أولى مدتها دقيقتان فقط — نفتح المطلوب ونقرأ أول سطر، وبعدها نقرر نكمل ولا نرتاح.";
  else solution="الحل المقترح: نختار مهمة واحدة صغيرة بس ونبدأها بخطوة دقيقتين — من غير ما نفكر في باقي اليوم دلوقتي.";
  return {type:type,assistant:assistant,assistantLabel:ASSISTANTS[assistant].label,assistantDesc:ASSISTANTS[assistant].desc,
    solution:solution,ladderLevel:level,ladderName:LADDER[level-1],energy:energy,feel:feel,need:need};
}
/* تقسيم حل مقترح لخطوات صغيرة حقيقية (مرحلة 9 من 16) — قواعد كلمات مفتاحية */
function splitSolution(title){
  var t=title||"";
  var steps;
  if(/رياض|حساب/.test(t)) steps=["افتح كتاب الرياضيات على أول صفحة ناقصة","اقرأ أول مسألة بس","حلّ مسألة واحدة","علّم على الصفحة وارتح دقيقة"];
  else if(/علوم/.test(t)) steps=["افتح كتاب العلوم على أول صفحة ناقصة","اقرأ صفحة واحدة بس — 5 دقائق","لخّص الصفحة في سطر واحد","اقرأ السطر بصوت عالٍ"];
  else if(/بحث|مشروع/.test(t)) steps=["افتح ملف البحث","اكتب العنوان وأول سطرين بس","جهّز المصادر في قائمة","اكتب فقرة واحدة"];
  else if(/ترتيب|نظّف|نظف/.test(t)) steps=["اختار ركن واحد بس","رتّب 5 أشياء منه","حط كل حاجة في مكانها","خد نفس — خلصت الركن"];
  else if(/مذاكر|دراسة|درس/.test(t)) steps=["افتح الكتاب على أول صفحة","اقرأ عنوان الصفحة بس","اقرأ صفحة واحدة — 5 دقائق","لخّصها في سطر واحد بصوت عالٍ"];
  else steps=["افتح المطلوب واقرأ أول سطر","جهّز الأدوات","اشتغل دقيقتين بس","علّم أول خطوة منجزة ✅"];
  return steps;
}
/* ---------- v8 — مراجعة خطوات المستخدم نفسه (مرحلة 10 من 16) ----------
 * القاعدة من البرنامج الحي (reviewSteps): الخطوة السليمة (فعل واحد صغير
 * وملموس يتنفذ في دقائق) تفضل بالحرف كما كتبها المستخدم. الخطوة اللي فيها
 * مشكلة (كبيرة، أو كذا فعل ملزوقين في بعض، أو غامضة زي «أذاكر») بتتبدل
 * في مكانها بخطوتين أو تلاتة صغيرين، مع سبب مكتوب واضح لكل خطوة اتغيرت.
 * تنفيذ قائم على القواعد (من غير مفاتيح) — نفس منطق الخادم الحي. */
var VAGUE=/^(أذاكر|أشتغل|أعمل|أخلص|أنظم|أراجع|أدرس|أكتب|أجهز|أذاكر دروسي|أشتغل على البحث|أخلص البحث|أنظم يومي|أراجع الفصل)/;
var VAGUE_WORDS=["أذاكر","أشتغل على","أخلص البحث","أخلص المشروع","أنظم يومي","أراجع الفصل","أذاكر دروسي"];
/* فعل بداية واضح — لو كل جزء بعد «و» يبدأ بفعل، فالخطوة فيها كذا فعل ملزوقين */
var VERB_START=/^(افتح|اقرأ|اقرا|اكتب|راجع|جهز|جهّز|اعمل|حل|لخّص|لخص|رتّب|رتب|نظّف|نظف|اشتري|اتصل|ذاكر|خلّص|خلص|ابدأ|اسمع|احفظ|سجّل|سجل|كمّل|كمل|روح)/;
function reviewUserSteps(taskTitle, text){
  var lines=(text||"").split(/\r?\n/).map(function(s){return s.trim();})
    .filter(function(s){return s.length>0;}).slice(0,12).map(function(s){return s.slice(0,200);});
  if(!lines.length) return {steps:[],notes:[],error:"اكتب خطوة واحدة على الأقل — خطوة في كل سطر"};
  var out=[], notes=[];
  lines.forEach(function(line){
    var problem=null, replacement=null;
    var multiParts=line.split(/\s+و\s*/).map(function(p){return p.trim();}).filter(function(p){return p.length>3;});
    var isMulti=multiParts.length>=2 && multiParts.every(function(p){return VERB_START.test(p);});
    var isVague=VAGUE.test(line)||VAGUE_WORDS.some(function(w){return line===w||line.indexOf(w)===0;});
    if(line.length>60) problem="كبيرة — فيها تفاصيل كتير لخطوة واحدة";
    else if(isMulti) problem="فيها كذا فعل ملزوقين في بعض";
    else if(isVague) problem="غامضة — مش واضح تبدأ منين بالظبط";
    if(problem){
      if(isMulti){
        /* كل فعل يبقى خطوة لوحده، بنفس كلام المستخدم */
        replacement=multiParts.slice(0,3);
      } else if(/مذاكر|درس|فصل|كتاب/.test(line)){
        replacement=["افتح الكتاب على أول صفحة","اقرأ صفحة واحدة بس — 5 دقائق","لخّص اللي قريته في سطر واحد"];
      } else if(/بحث|مشروع/.test(line)){
        replacement=["افتح ملف البحث","اكتب العنوان وأول سطرين بس","جهّز المصادر في قائمة"];
      } else {
        replacement=["جهّز قدامك اللي تحتاجه عشان: "+line,"اعمل أصغر جزء من: "+line+" — دقيقتين بس","كمّل الجزء اللي بعده من: "+line];
      }
      out.push.apply(out,replacement);
      notes.push("«"+line+"» كانت "+problem+"، فقسمتها لـ "+replacement.length+" خطوات أصغر.");
    } else {
      out.push(line); /* سليمة — تفضل بالحرف كما كتبها المستخدم */
    }
  });
  return {steps:out.slice(0,20),notes:notes,changed:notes.length};
}
/* «الخطوة دي فيها مشكلة — عدّلها لي» (مرحلة 12 من 16): تقسيم خطوة واحدة
 * واقفة أثناء التنفيذ لـ 2-4 خطوات أصغر في مكانها — نفس منطق fixStep الحي. */
function fixStepText(taskTitle, step){
  var parts=(step||"").split(/\s+و\s*/).map(function(p){return p.trim();}).filter(function(p){return p.length>3;});
  var out=[];
  if(parts.length>=2 && parts.length<=4) out=parts;
  else if(/مذاكر|درس|فصل|كتاب/.test(step)) out=["افتح الكتاب على أول صفحة","اقرأ صفحة واحدة بس — 5 دقائق","لخّص اللي قريته في سطر واحد"];
  else if(/بحث|مشروع/.test(step)) out=["افتح ملف البحث","اكتب العنوان وأول سطرين بس","اكتب فقرة واحدة"];
  else out=["جهّز قدامك اللي تحتاجه عشان: "+step,"اعمل أصغر جزء من: "+step+" — دقيقتين بس","كمّل الجزء اللي بعده من: "+step];
  return {steps:out};
}
window.RafiqiAgent={classify:classify,reply:reply,markIgnored:markIgnored,LADDER:LADDER,smallStepReply:smallStepReply,
  orchestratorAnalysis:orchestratorAnalysis,splitSolution:splitSolution,reviewUserSteps:reviewUserSteps,fixStepText:fixStepText,ASSISTANTS:ASSISTANTS};
})();
