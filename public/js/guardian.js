/* رفيقي — guardian.js | حارس السوشيال: تسجيل ذاتي + حد متفق عليه + عودة من التشتت بالاتفاق */
/* v7 — الحارس شغال بالاتفاق مش بالقفل القسري:
   رفيقي ميقدرش يقفل تطبيق تاني من نفسه بالقوة، فبيسأل سؤال اختيار واحد:
   «نقفله احنا ولا هتلتزم؟»
   - «اقفلهولي»: رفيقي يعمل اللي يقدر عليه — شاشة هادية وخطوة عودة صغيرة،
     وأنت اللي بتقفل التطبيق بنفسك.
   - «أنا هلتزم»: المستخدم يقفل الفيس بنفسه، والاتفاق بيتسجّل كعقد التزام
     في لحظة هدوء مع متابعة لطيفة («التزمت؟»).
   - التزم وحافظ على الاتفاق: نجمة وتشجيع (النجوم بتزيد بس، مفيش خصم أبدًا).
   - رجع وملتزمش: ملاحظة لطيفة من غير لوم ولا عقاب خالص، وحلول تانية
     (حدّ أقصر — بيقلل حد العقد فعلًا — وقت مختلف، استراحة الأول، خطوة أصغر).
   كل خطوة بتتسجّل تلقائيًا في قاعدة البيانات المركزية (registry.js)،
   وحالة الاتفاق المفتوح بتتحفظ فتكمّل بعد إعادة تحميل الصفحة. */
(function(){
"use strict";
function S(){return window.RafiqiStore.state();}
/* v6 — تسجيل تلقائي في قاعدة البيانات المركزية (registry.js) — بصمت، ولا يفشل أبدًا. */
function rec(c,a,d){ try{ if(window.RafiqiRegistry) window.RafiqiRegistry.record(c,a,d); }catch(e){} }
function g(){ var s=S(); if(!s.guardian) s.guardian={limitMin:60,todayMin:0,log:[]}; return s.guardian; }

function setLimit(min){var s=S(); g().limitMin=Math.max(5,parseInt(min,10)||60); window.RafiqiStore.save();}
function addMinutes(min){
  var s=S(); var gg=g(); gg.todayMin+=Math.max(0,parseInt(min,10)||0); window.RafiqiStore.save();
  rec("social","سجّل وقت سوشيال",min+" دقيقة");
  var pct=Math.round(100*gg.todayMin/Math.max(1,gg.limitMin));
  if(pct>=100) return "وصلتي للحد اللي اتفقنا عليه ("+gg.limitMin+" دقيقة). مش لوم — خلينا نرجع لحاجة واحدة صغيرة دلوقتي؟ 🌸";
  if(pct>=80) return "قربتي من الحد: "+gg.todayMin+" من "+gg.limitMin+" دقيقة. فاضل شوية بس.";
  return "سجلت "+gg.todayMin+" دقيقة من "+gg.limitMin+" — لسه في مساحة. 👍";
}

/* الحدث المفتوح الحالي (اتفاق تشتت لسه مخلصش) — يتحفظ في الحالة فيعيش بعد إعادة التحميل */
function openEvent(){ var gg=g(); return gg.current||null; }

/* 1) المستخدم اتشتت في السوشيال — نبدأ بالسؤال الصادق، مش بوعد قفل قسري */
function socialDistraction(what){
  var s=S(); var gg=g();
  var ev={id:window.RafiqiStore.uid("soc"), what:what||"سوشيال ميديا", at:new Date().toISOString(), closeChoice:null, keptPromise:null, resolved:false};
  gg.current=ev;
  gg.log.push({what:ev.what, at:ev.at, closeChoice:null, keptPromise:null});
  s.memory.push({id:window.RafiqiStore.uid("m"),pattern:"تشتت بسبب: "+ev.what,evidence:1,confidence:"منخفضة"});
  window.RafiqiStore.save();
  rec("social","اتشتت في السوشيال",ev.what);
  return "حصل خير، مفيش لوم خالص. 🌸 بصراحة: أنا مقدرش أقفل تطبيق تاني من نفسي بالقوة — التطبيق اللي بيقفل الفيس ده مش في إيدي. لكن نقدر نتفق مع بعض دلوقتي:\n\nنقفله احنا ولا هتلتزم؟\n• «اقفلهولي»: أهدّي الدنيا حواليكي وأديكي خطوة عودة صغيرة، وأنتِ تقفليه بنفسك.\n• «أنا هلتزم»: تقفليه بنفسك دلوقتي، وأنا أسجّل اتفاقنا وأسألك بعد شوية: التزمت؟";
}

/* 2) اختيار المستخدم: «اقفلهولي» أو «أنا هلتزم» */
function socialCloseChoice(choice){
  var s=S(); var gg=g(); var ev=gg.current;
  if(!ev) return "مفيش تشتت مفتوح دلوقتي — لو اتشتت دوسي «اتشتت في السوشيال – رجّعني».";
  ev.closeChoice=(choice==="rafiqi")?"rafiqi":"self";
  var logEntry=gg.log[gg.log.length-1]; if(logEntry) logEntry.closeChoice=ev.closeChoice;
  window.RafiqiStore.save();
  if(ev.closeChoice==="rafiqi"){
    rec("social","اختار: اقفلهولي","خطوة عودة هادية");
    return "تمام، أنا معاكي. 💜 اقفلي الفيس بنفسك دلوقتي — خد نفس عميق واحد… وخلص. خطوتك الصغيرة الجاية: افتحي مهمة واحدة بس من غير ما تفكري في الباقي. لما ترجعي دوسي «رجعت — نكمل خطوة صغيرة».";
  }
  rec("social","اتفاق: أنا هلتزم","عقد التزام مسجّل");
  return "اتفقنا 🤝 سجّلت اتفاقك: أنتِ هتقفيلي الفيس بنفسك دلوقتي. أنا مصدقاكي، وهسألك بعد شوية بهدوء: التزمت؟ — من غير أي ضغط، ومن غير أي عقاب لو حصل غير كده.";
}

/* 3) المتابعة اللطيفة بعد الاتفاق: التزم ولا لأ؟ */
function socialPromiseResult(kept){
  var s=S(); var gg=g(); var ev=gg.current;
  if(!ev || ev.closeChoice!=="self") return "مفيش اتفاق مفتوح أسألك عنه — لو اتشتت دوسي «اتشتت في السوشيال – رجّعني».";
  ev.keptPromise=!!kept; ev.resolved=true;
  var logEntry=gg.log[gg.log.length-1]; if(logEntry) logEntry.keptPromise=ev.keptPromise;
  window.RafiqiStore.save();
  if(kept){
    rec("social","التزم بالاتفاق ⭐","حافظ على الاتفاق");
    var found=null;
    for(var i=0;i<s.memory.length;i++){ if(s.memory[i].pattern.indexOf("أنا هلتزم")===0){ found=s.memory[i]; break; } }
    if(found){ found.evidence=(found.evidence||0)+1; }
    else s.memory.push({id:window.RafiqiStore.uid("m"),pattern:"اتفاق «أنا هلتزم» بينفع",evidence:1,confidence:"منخفضة"});
    s.achievements.push({id:window.RafiqiStore.uid("ac"),text:"⭐ التزمت باتفاق السوشيال وقفلت الفيس بنفسي",date:new Date().toISOString().slice(0,10)});
    window.RafiqiStore.save();
    return "⭐ برافو عليكي! التزمتي باتفاقك وقفلتي الفيس بنفسك — دي نجمة ليكي، والنجوم بتزيد بس وعمرها ما بتتخصم. كده أثبتّي لنفسك إن الاتفاق بينفع. يلا نكمّل خطوة صغيرة؟";
  }
  /* ملتزمش: ملاحظة لطيفة من غير لوم ولا عقاب + حلول تانية — والحد الأقصر بيقلل حد العقد فعلًا */
  var oldLimit=gg.limitMin;
  gg.limitMin=Math.max(5,gg.limitMin-10);
  window.RafiqiStore.save();
  rec("social","رجع وملتزمش — حلول تانية","الحد قل من "+oldLimit+" إلى "+gg.limitMin+" دقيقة");
  return "لاحظت إنك رجعت — مفيش مشكلة خالص، ولا لوم ولا عقاب. 💛 الاتفاق مش عقوبة، هو تجربة بنتعلم منها. جرّبي حل تاني من دول:\n• حدّ أقصر: قللت حدّك اليومي من "+oldLimit+" إلى "+gg.limitMin+" دقيقة عشان يبقى أسهل.\n• وقت مختلف: جرّبي السوشيال في وقت معين بس (مثلًا بعد المذاكرة).\n• استراحة الأول: خدي 5 دقائق راحة وبعدين ارجعي لمهمة واحدة صغيرة.\n• خطوة أصغر: بدل ما تقفلي الفيس كله، اقفلي تبويب واحد بس دلوقتي.";
}

/* 4) خطوة العودة بعد «اقفلهولي» — المستخدم رجع فعلًا */
function socialReturn(){
  var s=S(); var gg=g(); var ev=gg.current;
  if(ev && ev.closeChoice==="rafiqi" && !ev.resolved){
    ev.resolved=true; ev.keptPromise=null;
    var logEntry=gg.log[gg.log.length-1]; if(logEntry) logEntry.keptPromise=null;
    window.RafiqiStore.save();
    rec("social","رجع من التشتت","خطوة عودة بعد «اقفلهولي»");
  }
  return "رجعتي! ده أهم إنجاز دلوقتي. 🎉 احفظي مكانك لو تحبي، واختاري خطوة واحدة صغيرة نكمل بيها. التشتت اتسجل في ذاكرتك السلوكية عشان نتعلم منه، مش عشان نلومك.";
}

/* توافق خلفي: الزر القديم كان بيرجع رسالة واحدة — دلوقتي بيبدأ سؤال الاتفاق */
function distractionReturn(what){ return socialDistraction(what); }
function pct(){var gg=g(); return Math.min(100,Math.round(100*gg.todayMin/Math.max(1,gg.limitMin)));}
window.RafiqiGuardian={setLimit:setLimit,addMinutes:addMinutes,distractionReturn:distractionReturn,socialDistraction:socialDistraction,socialCloseChoice:socialCloseChoice,socialPromiseResult:socialPromiseResult,socialReturn:socialReturn,openEvent:openEvent,pct:pct};
})();
