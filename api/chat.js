/* رفيقي — api/chat.js | Vercel Serverless Function
 * يرد الوكيل على رسالة واحدة.
 *
 * الأمان ضد خطأ 500 الذي ظهر لمروة (FUNCTION_INVOCATION_FAILED):
 * - لا يرمي استثناء أبداً إلى Vercel: كل خطوة داخل try/catch، وأي فشل
 *   يرجع رداً قائماً على القواعد مع status 200.
 * - مفاتيح LLM اختيارية تماماً: بدونها يعمل الرد القائم على القواعد.
 * - المفاتيح لا تُسجَّل في أي سجلّ أبداً.
 *
 * POST /api/chat  { "message": "..." }
 * -> { reply, problem_type, ladder_level, ladder_name, step,
 *      suggested_task, safety, source: "rule-based" | "groq" | "gemini" }
 */
"use strict";

const { agentReply } = require("./lib/agent");

function readBody(req) {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  return req.body;
}

async function tryGroq(prompt) {
  const key = (process.env.GROQ_API_KEY || "").trim();
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    return text ? String(text).trim() : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryGemini(prompt) {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
    return text ? String(text).trim() : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") {
      res.status(405).json({ error: "Method not allowed. Use POST with {\"message\": \"...\"}." });
      return;
    }
    const body = readBody(req);
    const message = String(body.message || "").trim();
    if (!message) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    const base = agentReply(message);
    if (base.safety) {
      res.status(200).json(Object.assign({}, base, { source: "rule-based" }));
      return;
    }

    // LLM اختياري: جرّب Groq ثم Gemini، وعند أي فشل ارجع للقواعد بهدوء.
    const llmText = (await tryGroq(message)) || (await tryGemini(message));
    if (llmText) {
      const source = process.env.GROQ_API_KEY ? "groq" : "gemini";
      res.status(200).json(Object.assign({}, base, {
        reply: llmText + "\n\nخطوة صغيرة: " + base.step,
        source,
      }));
      return;
    }
    res.status(200).json(Object.assign({}, base, { source: "rule-based" }));
  } catch (e) {
    // لا نرمي الاستثناء أبداً: نرجع رداً آمناً بدل خطأ 500.
    try {
      const fallback = agentReply("أهلاً");
      res.status(200).json(Object.assign({}, fallback, { source: "rule-based" }));
    } catch (e2) {
      res.status(200).json({ reply: "أنا معك. خلينا نبدأ بخطوة صغيرة مدتها دقيقتان فقط.", problem_type: "general", ladder_level: 2, ladder_name: "اقتراح خطوة صغيرة", step: "ابدأ بخطوة مدتها دقيقتان.", suggested_task: null, safety: false, source: "rule-based" });
    }
  }
};
