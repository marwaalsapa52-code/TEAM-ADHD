-- رفيقي — Supabase migration 0004 (v7 — ديسمبر 2026)
-- حارس السوشيال بالاتفاق مش بالقفل القسري (مطابق للهجرة 0014 في البرنامج الحي):
-- كل حدث تشتت يسجّل اختيار المستخدم (نقفله احنا ولا هتلتزم؟)
-- ونتيجة الاتفاق (التزم ولا رجع وملتزمش) — من غير أي عقاب، للقياس فقط.
-- يُنفَّذ بعد 0001 و 0002 و 0003 من لوحة Supabase: SQL Editor ثم لصق هذا الملف ثم Run.

-- 19) عمودا الاتفاق في سجل وقت السوشيال
alter table if exists social_logs
  add column if not exists close_choice text check (close_choice in ('rafiqi','self'));
alter table if exists social_logs
  add column if not exists kept_promise boolean;

-- استعلام جاهز للباحثة: كم حد اختار «أنا هلتزم»؟ وكم حد التزم فعلًا؟
-- select close_choice, count(*) as events_count,
--        count(*) filter (where kept_promise = true) as kept_count
-- from social_logs where close_choice is not null group by close_choice;
