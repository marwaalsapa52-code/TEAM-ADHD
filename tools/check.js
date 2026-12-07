/* رفيقي — tools/check.js (v8)
 * فحص سريع لسلامة المشروع قبل الرفع: ملفات موجودة؟ JSON سليم؟
 * ملفات HTML تشير إلى ملفات JS موجودة فعلاً؟ لا مفاتيح حقيقية في الملفات؟
 * + فحوصات v8: عزل الخصوصية (لا اسم افتراضي)، لا شرح ملفات، لا قائمة
 * مساعدين، المحادثة مخفية في البداية، الأقسام الخمسة مفتوحة، رحلة الدخول.
 * الاستخدام: node tools/check.js   (أو: npm run check)
 * يطبع PASS/FAIL لكل فحص ويخرج برمز 1 عند أي فشل.
 */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
let failures = 0;

function check(name, ok, detail) {
  console.log((ok ? "PASS" : "FAIL") + "  " + name + (detail ? " — " + detail : ""));
  if (!ok) failures++;
}

function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function read(rel) { return fs.readFileSync(path.join(root, rel), "utf8"); }

const required = [
  "package.json", "vercel.json", ".env.example", ".gitignore", "README.md",
  "api/health.js", "api/chat.js", "api/lib/agent.js",
  "public/index.html", "public/css/style.css",
  "public/js/store.js", "public/js/agent.js", "public/js/tasks.js",
  "public/js/tracking.js", "public/js/braindump.js",
  "public/js/calendar.js", "public/js/notifications.js", "public/js/focus.js",
  "public/js/voice.js", "public/js/film.js", "public/js/steps.js", "public/js/calm.js",
  "public/js/guardian.js", "public/js/finance.js",
  "public/js/messaging.js", "public/js/dailylife.js", "public/js/supporter.js",
  "public/js/supabase.js", "public/js/registry.js", "public/js/app.js",
  "public/assets/hero.svg", "public/assets/icon.svg",
  "public/assets/dashboard.webp", "public/assets/bg-calm.webp",
  "public/audio/README.md",
  "supabase/migrations/0001_rafiqi_schema.sql", "supabase/migrations/0002_rafiqi_v5.sql",
  "supabase/migrations/0003_registry.sql", "supabase/migrations/0004_social_agreement.sql",
  "supabase/migrations/0005_per_user_isolation.sql",
  "supabase/config.toml", "supabase/README.md",
  "tools/seed-examples.js", "tools/check.js",
  "docs/rafiqi-master-complete-v3.2.md",
];
for (const f of required) check("exists: " + f, exists(f));
// v8 — وحدة شرح الملفات محذوفة نهائيًا
check("tutor module deleted", !exists("public/js/tutor.js"));

for (const f of ["package.json", "vercel.json"]) {
  try { JSON.parse(read(f)); check("valid JSON: " + f, true); }
  catch (e) { check("valid JSON: " + f, false, e.message); }
}

// كل ملف js مشار إليه في index.html موجود فعلاً؟
const html = exists("public/index.html") ? read("public/index.html") : "";
const scripts = [...html.matchAll(/src="(js\/[^"]+)"/g)].map((m) => m[1]);
for (const s of scripts) check("script referenced: " + s, exists("public/" + s));
check("index.html references js files", scripts.length >= 19, scripts.length + " scripts");

// (تُبنى العبارات الممنوعة من مقطعين حتى لا تظهر حرفياً داخل ملف الفحص نفسه)
const FORBIDDEN_VOICE = "صوت " + "القراءة";
const FORBIDDEN_TOOLS = "أدوات " + "تانية";
const FORBIDDEN_ASSISTANTS = "كل " + "المساعدين";
const FORBIDDEN_SHOW_ALL = "اعرض لي " + "جميع";
const FORBIDDEN_ALL_AT_ONCE = "كل حاجة " + "ورا بعضها";
const FORBIDDEN_EXPLAIN_FILE = "اشرح لي " + "ملفك";
const FORBIDDEN_EXPLAIN_FILES = "شرح " + "ملفاتي";
const publicText = ["public/index.html", "public/css/style.css"]
  .concat([...html.matchAll(/src="(js\/[^"]+)"/g)].map((m) => "public/" + m[1]))
  .map((f) => { try { return read(f); } catch (e) { return ""; } }).join("\n");
check("no voice-settings card", !publicText.includes(FORBIDDEN_VOICE));
check("no tools-again button", !publicText.includes(FORBIDDEN_TOOLS));
check("no assistants directory", !publicText.includes(FORBIDDEN_ASSISTANTS));
check("no show-all-agents option", !publicText.includes(FORBIDDEN_SHOW_ALL));
check("no all-at-once phrase", !publicText.includes(FORBIDDEN_ALL_AT_ONCE));
check("no explain-my-file", !publicText.includes(FORBIDDEN_EXPLAIN_FILE));
check("no explain-my-files", !publicText.includes(FORBIDDEN_EXPLAIN_FILES));
check("no tutor module references", !publicText.includes("RafiqiTutor") && !publicText.includes("tutor.js"));
check("no file upload for explanation", !html.includes("tutor-file") && !html.includes("tutor-text") && !html.includes("tutor-run"));
// «شرح سريع» ممنوعة كجولة/زر — مسموح بها فقط كعبارة زر الفيلم «شرح سريع — فيلم قصير»
const explainStripped = publicText.split("شرح سريع — فيلم قصير").join("");
check("no quick-explain except film button", !explainStripped.includes("شرح " + "سريع"));
check("film button phrase present", html.includes("شرح سريع — فيلم قصير"));
check("no intro tour code", !publicText.includes("TOUR_STEPS") && !publicText.includes("maybeTour") && !publicText.includes("openTour"));
check("film pause button exists (film-play)", read("public/js/film.js").includes('id="film-play"'));
check("version is 8.0.0", JSON.parse(read("package.json")).version === "8.0.0");
check("health version is 8.0.0", read("api/health.js").includes('"8.0.0"'));
check("braindump journey present", publicText.includes("RafiqiBrainDump") && exists("public/js/braindump.js"));
check("tracking module present", publicText.includes("RafiqiTracking") && exists("public/js/tracking.js"));
check("feeling routing present", read("public/js/app.js").includes("routeFeeling"));
check("single-column home present", read("public/index.html").includes("home-col"));
// v6 — قاعدة البيانات المركزية + سجل التتبع + خطوات «حالتي الآن»
check("registry module present", publicText.includes("RafiqiRegistry") && exists("public/js/registry.js"));
check("database panel present", read("public/js/app.js").includes("renderDatabase") && read("public/index.html").includes("database-box"));
check("registry tables in migration 0003", read("supabase/migrations/0003_registry.sql").includes("registry_users") && read("supabase/migrations/0003_registry.sql").includes("registry_events") && read("supabase/migrations/0003_registry.sql").includes("registry_daily"));
check("tracking log panel present", read("public/js/tracking.js").includes("سجل التتبع"));
check("now steps present", read("public/index.html").includes("now-step-energy") && read("public/index.html").includes("now-step-feel") && read("public/index.html").includes("now-step-next"));
check("registry serial id present", publicText.includes("RFQ-0001"));
// v7 — حارس السوشيال بالاتفاق مش بالقفل القسري
check("social agreement question present", read("public/js/guardian.js").includes("نقفله احنا ولا هتلتزم؟"));
check("social agreement functions present", read("public/js/guardian.js").includes("socialCloseChoice") && read("public/js/guardian.js").includes("socialPromiseResult") && read("public/js/guardian.js").includes("socialReturn"));
check("social agreement honest wording", read("public/js/guardian.js").includes("مقدرش أقفل تطبيق تاني من نفسي بالقوة"));
check("social agreement reward no punishment", read("public/js/guardian.js").includes("النجوم بتزيد بس") && read("public/js/guardian.js").includes("لاحظت إنك رجعت"));
check("guardian flow container present", read("public/index.html").includes("guardian-flow") && read("public/index.html").includes("اتشتت في السوشيال – رجّعني"));
check("social agreement migration 0004", read("supabase/migrations/0004_social_agreement.sql").includes("close_choice") && read("supabase/migrations/0004_social_agreement.sql").includes("kept_promise"));

// ---------- v8 ----------
// 1) عزل الخصوصية: لا اسم افتراضي ولا بيانات مزروعة عند أول تحميل
const storeJs = read("public/js/store.js");
const seedJs = read("tools/seed-examples.js");
check("no default user name in store", !/name\s*:\s*"مروة"/.test(storeJs) && !storeJs.includes('name:"مروة"'));
check("no default user name in seed", !/name\s*:\s*"مروة"/.test(seedJs) && !seedJs.includes("مروة"));
check("store starts empty (blank first load)", storeJs.includes("function blank()") && storeJs.includes("حالة فاضية تمامًا"));
check("per-device key isolation in store", storeJs.includes("rafiqi-device-key-v1") && storeJs.includes("rafiqi-state-v8-"));
check("per-device key isolation in registry", read("public/js/registry.js").includes("rafiqi-registry-v8-"));
check("deleteAll resets to empty", storeJs.includes("function deleteAll()") && !/deleteAll\(\)\{[^}]*seed\(\)/.test(storeJs));
check("migration 0005 has owner_key", read("supabase/migrations/0005_per_user_isolation.sql").includes("owner_key"));
// 2) الميكروفون: إذن حقيقي + لوحة تفعيل
const voiceJs = read("public/js/voice.js");
check("mic permission requested (getUserMedia)", voiceJs.includes("getUserMedia"));
check("mic activation panel present", voiceJs.includes("showMicPanel") && voiceJs.includes("فعّل الميكروفون"));
check("mic panel manual steps present", voiceJs.includes("علامة القفل") && voiceJs.includes("إعدادات الموقع"));
// 3) خطوات المستخدم: مراجعة + تقسيم + زر التعديل + حفظ التقدم
const stepsJs = read("public/js/steps.js");
const agentJs = read("public/js/agent.js");
check("user steps review present", agentJs.includes("reviewUserSteps") && stepsJs.includes("راجع خطواتي"));
check("fix-step button present", stepsJs.includes("الخطوة دي فيها مشكلة — عدّلها لي") && agentJs.includes("fixStepText"));
check("steps progress saved per task", stepsJs.includes("rafiqi-my-steps-v8-") && stepsJs.includes("savePlan"));
check("16-stage flow present", stepsJs.includes("المرحلة") && stepsJs.includes("من 16") && stepsJs.includes("orchestratorAnalysis"));
check("orchestrator analysis visible", agentJs.includes("orchestratorAnalysis") && stepsJs.includes("تحليل رفيقي"));
// 4) المحادثة مخفية في البداية وتظهر بالطرق الأربع فقط
check("chat hidden by default", html.includes('id="home-chat-card"') && html.includes('id="home-chat-card" style="display:none"'));
check("chat reveal once via four ways", read("public/js/app.js").includes("revealChat") && html.includes("quick-dump-btn") && html.includes("interrupt-btn"));
check("direct chat goes to dashboard without chat", read("public/js/app.js").includes('completeEntry("chat")') && read("public/js/app.js").includes("من غير ما") && !/completeEntry\("chat"\)[^}]*revealChat/.test(read("public/js/app.js")));
// 5) دمج المهام + ساعدني دلوقتي 4+4
check("single open-full-tasks button", html.includes("افتح قائمة مهامي كاملة") && !html.includes("افتح قائمة المهام"));
check("help-now show more/less", html.includes("sit-more-btn") && html.includes("عرض المزيد") && read("public/js/app.js").includes("عرض أقل"));
// 6) دخول البرنامج: فيلم أولًا + شاشة أزرار من غير زر مهامي في البانر
{
  const heroButtons = html.split('<div class="row" style="margin-top:12px">')[1].split("</div>")[0];
  check("no tasks button in hero banner", !heroButtons.includes("مهامي"));
}
check("hero has film + step + talk + braindump + focus + read + calm", html.includes("شرح سريع — فيلم قصير") && html.includes("خطوة بخطوة — حاجة واحدة بس") && html.includes("اتكلم مع رفيقي") && html.includes("تركيز عميق") && html.includes("اسمع الصفحة") && html.includes("زر الهدوء SOS"));
// 7) الأقسام الخمسة مفتوحة من غير عناوين أقسام
check("five sections present", ["sec-tasks", "sec-focus", "sec-feelings", "sec-life", "sec-progress"].every((id) => html.includes('id="' + id + '"')));
check("section separators present", html.includes("section-sep"));
check("no h2 section titles", !/<h2[^>]*>(مهامي|تركيزي|مشاعري|حياتي|تقدّمي)/.test(html));
// 8) القائمة الجانبية: أول عنصر الصفحة الرئيسية، ولا «اتكلم مع رفيقي»، ولا قائمة مساعدين
{
  const sidebar = html.split('<aside class="sidebar"')[1].split("</aside>")[0];
  const firstNav = sidebar.match(/data-view="([^"]+)"/);
  check("sidebar first item is home", firstNav && firstNav[1] === "home");
  check("no talk-with-rafiqi in sidebar", !sidebar.includes("اتكلم مع رفيقي"));
}
// 9) رحلة الدخول: ترحيب + ابدأ رحلتك + اختيار طريقتين بس
check("welcome screen present", html.includes("welcome-screen") && html.includes("ابدأ رحلتك") && html.includes("أهلاً بك في رفيقي"));
check("mode choice has two ways only", html.includes("mode-screen") && html.includes("امشِ معايا خطوة بخطوة") && html.includes("تحدث مع رفيقي مباشرة") && !html.includes("اعرض لي جميع"));
check("entry flow wired (afterFilm)", read("public/js/app.js").includes("afterFilm") && read("public/js/film.js").includes("afterFilm"));

// لا مفاتيح حقيقية في الملفات (باستثناء هذا الملف نفسه الذي يذكر الأنماط)
const secretRe = /(gsk_[A-Za-z0-9]{10,}|AIza[0-9A-Za-z_-]{10,}|sk-[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/;
const scanDirs = ["api", "public", "supabase", "tools"];
let dirty = [];
function scan(dir) {
  for (const name of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, name.name);
    if (name.isDirectory()) { scan(rel); continue; }
    if (/\.(js|json|md|sql|toml|html|css)$/.test(name.name)) {
      const content = read(rel);
      if (secretRe.test(content)) dirty.push(rel);
    }
  }
}
scanDirs.forEach(scan);
check("no real secrets in files", dirty.length === 0, dirty.join(", ") || "clean");
check("no .env file committed", !exists(".env"));

console.log(failures === 0 ? "\nAll checks passed." : "\n" + failures + " check(s) failed.");
process.exit(failures === 0 ? 0 : 1);
