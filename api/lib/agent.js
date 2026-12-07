/* رفيقي — agent.js (مشترك بين api/chat.js)
 * نفس منطق backend/app/agent.py في النسخة السابقة، مترجمًا إلى JavaScript:
 * تصنيف نوع المشكلة + سلّم التدخل التكيفي (7 مستويات) + خطوة صغيرة واحدة.
 * القاعدة الصارمة: الاقتراحات لا تُضاف أبدًا تلقائيًا — تُعرض فقط للمراجعة.
 * السلامة أولاً: صياغة خطر حقيقي ترجع رد سلامة ولا تخطط لأي مهمة.
 */
"use strict";

const DANGER_PATTERNS = [
  "أريد أن أموت", "اريد ان اموت", "أريد أن أقتل", "اريد ان اقتل",
  "سأؤذي نفسي", "ساؤذي نفسي", "أريد إيذاء نفسي", "اريد ايذاء نفسي",
  "أفكر في الانتحار", "افكر في الانتحار", "أريد أن أنتحر", "اريد ان انتحر",
  "سأقتل نفسي", "ساقتل نفسي", "أريد أن أؤذي شخص", "اريد ان اؤذي شخص",
  "i want to die", "i want to kill myself", "i want to hurt myself",
  "kill myself", "hurt myself", "suicide",
];

const SAFETY_RESPONSE =
  "أنا معك، وما تشعر به مهم. أنا «رفيقي» — أداة تنظيم ودعم، ولست طبيباً " +
  "ولا أستطيع مساعدتك في شيء خطر.\n" +
  "من فضلك توقّف الآن وتحدّث فوراً مع شخص بالغ تثق به (أحد والديك، معلّمك، " +
  "أو شخص مقرّب)، أو اتّصل بخدمة الدعم النفسي في بلدك.\n" +
  "إذا كنت في خطر فوري، اتّصل برقم الطوارئ في بلدك الآن.\n" +
  "لن أخطّط لأي مهمة الآن — سلامتك أولاً.";

const LADDER = {
  1: "تذكير لطيف",
  2: "اقتراح خطوة صغيرة",
  3: "تقسيم المهمة إلى خطوات",
  4: "تجهيز كل شيء مسبقاً",
  5: "بدء مشترك (جلسة تركيز)",
  6: "متابعة بعد الانتهاء",
  7: "تنفيذ بإذن مسبق",
};

const PROBLEM_RULES = [
  ["cant_start", ["مش عارف أبدأ", "مش عارف ابدأ", "لا أعرف كيف أبدأ", "لا اعرف كيف ابدا", "can't start", "cannot start", "don't know how to start"], 3,
   "لنبدأ بخطوة صغيرة جداً مدّتها دقيقتان فقط: افتح الكتاب أو الملف على الصفحة الأولى، واقرأ أول سطرين فقط. لا أكثر."],
  ["brain_fog", ["ضباب", "دماغي مشوش", "دماغي مشوشة", "مش قادر أفكر", "مش قادر افكر", "brain fog", "foggy"], 2,
   "خذ نفساً عميقاً ثلاث مرات، ثم اكتب في جملة واحدة: ما الشيء الوحيد الذي يجب أن أفعله الآن؟"],
  ["time_slipping", ["الوقت يضيع", "الوقت بيضيع", "الوقت يمر", "تأخرت", "فات الوقت", "time slipping", "running out of time", "late"], 3,
   "انظر إلى الساعة الآن واكتب: كم دقيقة بقيت؟ ثم اختر أصغر مهمة يمكن إنجازها في الوقت المتبقّي."],
  ["low_energy", ["تعبان", "مرهق", "لا طاقة", "ما عندي طاقة", "طاقتي منخفضة", "طاقتي 1", "متعب", "tired", "exhausted", "low energy", "no energy"], 1,
   "خذ استراحة قصيرة: اشرب كوب ماء، وقف وتمشَّ دقيقة واحدة، ثم قرّر إن كنت ستكمل أم تؤجّل."],
  ["forgot_something", ["نسيت", "نسيت شيء", "نسيت شيئا", "نسيت شيئاً", "forgot", "i forgot"], 3,
   "اكتب الآن ما تذكّرته في جملة واحدة، وحدّد له وقتاً محدداً في يومك (مثلاً: بعد العشاء)."],
  ["day_derailed", ["اليوم ضاع", "اليوم خرب", "يومي ضاع", "كل شيء تأخر", "يومي تدمر", "day is ruined", "day derailed", "everything went wrong"], 2,
   "لا بأس — اليوم لم ينتهِ بعد. اختر شيئاً واحداً صغيراً فقط لتنجزه قبل النوم، وابدأ به الآن."],
  ["cant_study", ["مش قادر أذاكر", "مش قادر اذاكر", "لا أستطيع المذاكرة", "لا استطيع المذاكرة", "لا أستطيع الدراسة", "can't study", "cannot study", "can't focus"], 3,
   "ذاكر 10 دقائق فقط بمؤقّت، ثم استرح 5 دقائق. ابدأ بالمؤقّت الآن."],
  ["lost_focus", ["فقدت تركيزي", "تشتت", "تشتتت", "انشغلت", "ضعت في السوشيال", "سوشيال ميديا", "lost focus", "distracted", "social media"], 2,
   "أغلق التطبيق الذي شتّتك الآن، وعُد إلى مهمتك بخطوة واحدة صغيرة: اقرأ آخر سطر كنت عنده."],
  ["overwhelmed", ["مضغوط", "كثير عليّ", "كثير علي", "مستحيل أخلص", "مستحيل اخلص", "overwhelmed", "too much", "stressed"], 2,
   "قسّم الشيء الكبير إلى أصغر جزء ممكن، وابدأ بأصغر جزء فقط. لا تفكّر في الباقي الآن."],
];

function isDangerMessage(text) {
  const lowered = (text || "").trim().toLowerCase();
  if (!lowered) return false;
  return DANGER_PATTERNS.some((p) => lowered.includes(p.toLowerCase()));
}

function classifyProblem(text) {
  const lowered = (text || "").trim().toLowerCase();
  for (const [type, keywords, level, step] of PROBLEM_RULES) {
    if (keywords.some((kw) => lowered.includes(kw.toLowerCase()))) {
      return { problem_type: type, ladder_level: level, ladder_name: LADDER[level], step };
    }
  }
  return {
    problem_type: "general", ladder_level: 2, ladder_name: LADDER[2],
    step: "اكتب في جملة واحدة: ما الشيء الواحد الذي تريد إنجازه الآن؟ ثم ابدأ بأصغر خطوة فيه لمدة دقيقتين.",
  };
}

function suggestTaskFromMessage(text, problem) {
  const lowered = (text || "").trim().toLowerCase();
  if (problem.problem_type === "cant_start")
    return { title: "ابدأ بخطوة أولى مدّتها دقيقتان", priority: "medium", estimated_minutes: 2, needs_approval: true };
  if (problem.problem_type === "cant_study")
    return { title: "جلسة مذاكرة 10 دقائق بمؤقّت", priority: "high", estimated_minutes: 10, needs_approval: true };
  if (problem.problem_type === "forgot_something")
    return { title: "راجع ما نسيته وحدّد له وقتاً", priority: "medium", estimated_minutes: 5, needs_approval: true };
  if (lowered.includes("مذاكرة") || lowered.includes("مذاكره") || lowered.includes("study"))
    return { title: "جلسة مذاكرة قصيرة", priority: "medium", estimated_minutes: 15, needs_approval: true };
  if (lowered.includes("واجب") || lowered.includes("homework"))
    return { title: "أنجز الواجب", priority: "high", estimated_minutes: 30, needs_approval: true };
  return null;
}

function agentReply(message) {
  if (isDangerMessage(message)) {
    return {
      reply: SAFETY_RESPONSE, problem_type: "safety", ladder_level: 0,
      ladder_name: "رد سلامة — لا تخطيط",
      step: "تحدّث فوراً مع شخص بالغ تثق به أو اتّصل بخدمة الدعم.",
      suggested_task: null, safety: true,
    };
  }
  const problem = classifyProblem(message);
  const suggestion = suggestTaskFromMessage(message, problem);
  let reply = problem.step;
  if (suggestion) {
    reply += "\n\nاقترحت عليك مهمة صغيرة: «" + suggestion.title +
      "». هل أضيفها لجدولك؟ يمكنك الموافقة عليها أو تعديلها أو رفضها — لن أضيف شيئاً بدون موافقتك.";
  }
  return {
    reply, problem_type: problem.problem_type, ladder_level: problem.ladder_level,
    ladder_name: problem.ladder_name, step: problem.step,
    suggested_task: suggestion, safety: false,
  };
}

module.exports = { isDangerMessage, classifyProblem, suggestTaskFromMessage, agentReply, LADDER, SAFETY_RESPONSE };
