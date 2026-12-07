/* رفيقي — tools/seed-examples.js (v8)
 * يملأ بيانات مثال عامة موسومة بـ«مثال» — يدويًا فقط (node tools/seed-examples.js).
 * v8: لا يزرع اسمًا شخصيًا ولا أي بيانات شخصية حقيقية أبدًا — ولا مواعيد
 * حقيقية ولا أسماء أشخاص حقيقيين. كل الأمثلة عامة وموسومة «مثال»، ولن تُزرع
 * أبدًا عند أول تحميل للتطبيق (أول تحميل يبدأ فاضيًا تمامًا — انظر store.js).
 * بدون SUPABASE_URL + SUPABASE_ANON_KEY: يطبع البيانات فقط ولا يرسل شيئاً.
 * معهما: يرسل المهام التسع إلى جدول tasks في Supabase عبر REST.
 * الاستخدام: node tools/seed-examples.js
 * (المفاتيح تُقرأ من متغيرات البيئة أو من ملف .env إن وُجد — لا تُكتب هنا أبداً.)
 */
"use strict";
const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}
loadEnv();

const EXAMPLE_TASKS = [
  { title: "[طفل] حل واجب الرياضيات — صفحة واحدة", age_band: "child", priority: "high", due_at: "2026-12-06T17:00:00+02:00", estimated_minutes: 20, state: "not_started", is_example: true },
  { title: "[طفل] ترتيب حقيبة المدرسة وتجهيز اللبس لبكرة", age_band: "child", priority: "medium", due_at: "2026-12-05T20:00:00+02:00", estimated_minutes: 10, state: "not_started", is_example: true },
  { title: "[طفل] قراءة قصة قصيرة 10 دقائق", age_band: "child", priority: "low", due_at: "2026-12-07T19:00:00+02:00", estimated_minutes: 10, state: "not_started", is_example: true },
  { title: "[مراهق] مراجعة درس العلوم وتلخيصه في 5 نقاط", age_band: "teen", priority: "high", due_at: "2026-12-07T18:00:00+02:00", estimated_minutes: 30, state: "not_started", is_example: true },
  { title: "[مراهق] تجهيز مشروع المدرسة — الجزء الأول", age_band: "teen", priority: "high", due_at: "2026-12-09T18:00:00+02:00", estimated_minutes: 45, state: "not_started", is_example: true },
  { title: "[مراهق] ترتيب غرفتي ومكان المذاكرة", age_band: "teen", priority: "medium", due_at: "2026-12-06T20:00:00+02:00", estimated_minutes: 15, state: "not_started", is_example: true },
  { title: "[بالغ] تجهيز ملف الشغل — أهم شغل اليوم", age_band: "adult", priority: "high", due_at: "2026-12-07T12:00:00+02:00", estimated_minutes: 60, state: "not_started", is_example: true },
  { title: "[بالغ] ترتيب ميزانية الأسبوع", age_band: "adult", priority: "medium", due_at: "2026-12-08T18:00:00+02:00", estimated_minutes: 20, state: "not_started", is_example: true },
  { title: "[بالغ] مشي 20 دقيقة وشرب ماء", age_band: "adult", priority: "low", due_at: "2026-12-05T19:00:00+02:00", estimated_minutes: 20, state: "not_started", is_example: true },
];

const EXAMPLE_EXTRA = {
  appointment: { title: "مثال: موعد مهم مع المعلم", starts_at: "2026-12-13T10:00:00+02:00", important: true, is_example: true },
  weekly_budget_egp: 500,
  expense_example: { label: "مثال: أدوات مدرسية", amount_egp: 75 },
  waiting_purchase_example: { label: "مثال: سماعات جديدة", amount_egp: 1200, status: "waiting" },
};

/* v6 — بيانات مثال لقاعدة البيانات المركزية للباحثة (كلها موسومة «مثال»).
 * كل مستخدم له رقم مسلسل مختلف، وأحداثه مرتبطة برقمه. */
const EXAMPLE_REGISTRY = {
  users: [
    { id: "RFQ-0001", name: "يوسف (مثال)", age_band: "child", created_at: "2026-12-05T09:00:00+02:00", last_login: "2026-12-07T10:00:00+02:00" },
    { id: "RFQ-0002", name: "سارة (مثال)", age_band: "teen", created_at: "2026-12-05T10:00:00+02:00", last_login: "2026-12-07T09:30:00+02:00" },
    { id: "RFQ-0003", name: "أحمد (مثال)", age_band: "adult", created_at: "2026-12-06T08:00:00+02:00", last_login: "2026-12-07T08:15:00+02:00" },
  ],
  events: [
    { id: "ev-ex-001", user_id: "RFQ-0001", category: "login", action: "دخول للتطبيق", detail: "فتح رفيقي", created_at: "2026-12-07T10:00:00+02:00" },
    { id: "ev-ex-002", user_id: "RFQ-0001", category: "tasks", action: "أنجز مهمة", detail: "حل واجب الرياضيات — صفحة واحدة", created_at: "2026-12-07T10:20:00+02:00" },
    { id: "ev-ex-003", user_id: "RFQ-0001", category: "focus", action: "أنهى جلسة تركيز", detail: "15 دقيقة", created_at: "2026-12-07T10:40:00+02:00" },
    { id: "ev-ex-004", user_id: "RFQ-0002", category: "study", action: "لخّص درسًا", detail: "درس العلوم", created_at: "2026-12-07T09:30:00+02:00" },
    { id: "ev-ex-005", user_id: "RFQ-0002", category: "braindump", action: "فضفضة دماغك", detail: "أفكار عن الامتحان والمشروع", created_at: "2026-12-07T09:45:00+02:00" },
    { id: "ev-ex-006", user_id: "RFQ-0003", category: "support", action: "صاغ رسالة", detail: "رسالة هادئة للمعلم", created_at: "2026-12-07T08:15:00+02:00" },
    { id: "ev-ex-007", user_id: "RFQ-0003", category: "tasks", action: "أضاف مهمة جديدة", detail: "تجهيز ملف الشغل", created_at: "2026-12-07T08:20:00+02:00" },
  ],
  daily: [
    { user_id: "RFQ-0001", date: "2026-12-07", events_count: 3, tasks_done: 1, focus_minutes: 15, usage_minutes: 25 },
    { user_id: "RFQ-0002", date: "2026-12-07", events_count: 2, tasks_done: 0, focus_minutes: 0, usage_minutes: 18 },
    { user_id: "RFQ-0003", date: "2026-12-07", events_count: 2, tasks_done: 0, focus_minutes: 0, usage_minutes: 12 },
  ],
};

async function main() {
  const url = (process.env.SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_ANON_KEY || "").trim();
  if (!url || !key) {
    console.log("Supabase غير مضبوط — لم يُرسل شيء. هذه بيانات المثال:");
    console.log(JSON.stringify({ tasks: EXAMPLE_TASKS, extra: EXAMPLE_EXTRA, registry: EXAMPLE_REGISTRY }, null, 2));
    console.log("\nللإرسال إلى Supabase: انسخ .env.example إلى .env وضع SUPABASE_URL و SUPABASE_ANON_KEY ثم أعد التشغيل.");
    return;
  }
  async function post(table, rows) {
    const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/" + table, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: "Bearer " + key, Prefer: "return=representation" },
      body: JSON.stringify(rows),
    });
    if (!r.ok) { console.error("فشل الإرسال إلى " + table + ":", r.status, await r.text()); return null; }
    return r.json();
  }
  const res = await post("tasks", EXAMPLE_TASKS);
  if (!res) process.exit(1);
  console.log("تم إرسال " + res.length + " مهمة مثال إلى Supabase.");
  /* v6 — بيانات مثال لقاعدة البيانات المركزية */
  const users = await post("registry_users", EXAMPLE_REGISTRY.users);
  if (users) console.log("تم إرسال " + users.length + " مستخدم مثال إلى registry_users.");
  const events = await post("registry_events", EXAMPLE_REGISTRY.events);
  if (events) console.log("تم إرسال " + events.length + " حدث مثال إلى registry_events.");
  const daily = await post("registry_daily", EXAMPLE_REGISTRY.daily);
  if (daily) console.log("تم إرسال " + daily.length + " صف تقدم يومي مثال إلى registry_daily.");
}

main().catch((e) => { console.error("خطأ:", e.message); process.exit(1); });
