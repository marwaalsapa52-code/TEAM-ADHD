/* رفيقي — api/health.js | Vercel Serverless Function
 * فحص صحة بسيط: يرجع ok دائماً، ولا يحتاج أي مفتاح.
 * وجوده يثبت أن دوال api/ تعمل، حتى بدون أي متغيرات بيئة.
 */
"use strict";

module.exports = function handler(req, res) {
  res.status(200).json({
    status: "ok",
    app: "rafiqi",
    version: "8.0.0",
    llm: Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY),
    supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
  });
};
