-- رفيقي — Supabase migration 0005 (v8 — ديسمبر 2026)
-- عزل بيانات كل مستخدم (مطابق للهجرة 0015 في البرنامج الحي
-- drizzle/0015_per_user_data_isolation.sql):
-- كل جدول يأخذ عمود owner_key — مفتاح الجهاز/المستخدم الخاص بصاحب الصف —
-- فلا مستخدم يرى بيانات مستخدم آخر أبدًا. الصفوف القديمة تأخذ القيمة
-- 'legacy' (بيانات ما قبل العزل)، والصفوف الجديدة تُكتب بمفتاح جهاز صاحبها.
-- يُنفَّذ بعد 0001 و 0002 و 0003 و 0004 من لوحة Supabase: SQL Editor ثم لصق
-- هذا الملف ثم Run.
--
-- ملاحظة أمان: سياسات RLS في هذه النسخة التعليمية مفتوحة للمفتاح العام
-- (anon) مثل باقي الهجرات، لأن رفيقي بلا تسجيل دخول بعد. في نسخة إنتاج
-- حقيقية: اربط كل صف بمفتاح جهاز صاحبه (owner_key) وقيّد السياسات عليه،
-- فلا يقرأ أحد إلا صفه هو.

-- 20) عمود العزل في جداول 0001 (المهام والمواعيد والتذكير والإشعارات...)
alter table if exists tasks
  add column if not exists owner_key text not null default 'legacy';
alter table if exists appointments
  add column if not exists owner_key text not null default 'legacy';
alter table if exists reminders
  add column if not exists owner_key text not null default 'legacy';
alter table if exists notifications
  add column if not exists owner_key text not null default 'legacy';
alter table if exists focus_logs
  add column if not exists owner_key text not null default 'legacy';
alter table if exists patterns
  add column if not exists owner_key text not null default 'legacy';
alter table if exists social_logs
  add column if not exists owner_key text not null default 'legacy';
alter table if exists expenses
  add column if not exists owner_key text not null default 'legacy';
alter table if exists purchases
  add column if not exists owner_key text not null default 'legacy';
alter table if exists message_drafts
  add column if not exists owner_key text not null default 'legacy';
alter table if exists items
  add column if not exists owner_key text not null default 'legacy';
alter table if exists supporter_settings
  add column if not exists owner_key text not null default 'legacy';
alter table if exists reviews
  add column if not exists owner_key text not null default 'legacy';
alter table if exists day_state
  add column if not exists owner_key text not null default 'legacy';

-- 21) عمود العزل في سجل القياس اليومي (0002) — ويوم كل مستخدم مستقل
alter table if exists daily_logs
  add column if not exists owner_key text not null default 'legacy';

-- 22) عمود العزل في جداول قاعدة البيانات المركزية (0003)
alter table if exists registry_users
  add column if not exists owner_key text not null default 'legacy';
alter table if exists registry_events
  add column if not exists owner_key text not null default 'legacy';
alter table if exists registry_daily
  add column if not exists owner_key text not null default 'legacy';

-- 23) فهارس على مفتاح المالك — كل استعلامات التطبيق تفلتر به أولًا
create index if not exists idx_tasks_owner on tasks(owner_key);
create index if not exists idx_appointments_owner on appointments(owner_key);
create index if not exists idx_reminders_owner on reminders(owner_key);
create index if not exists idx_notifications_owner on notifications(owner_key);
create index if not exists idx_focus_logs_owner on focus_logs(owner_key);
create index if not exists idx_patterns_owner on patterns(owner_key);
create index if not exists idx_social_logs_owner on social_logs(owner_key);
create index if not exists idx_expenses_owner on expenses(owner_key);
create index if not exists idx_purchases_owner on purchases(owner_key);
create index if not exists idx_message_drafts_owner on message_drafts(owner_key);
create index if not exists idx_items_owner on items(owner_key);
create index if not exists idx_supporter_settings_owner on supporter_settings(owner_key);
create index if not exists idx_reviews_owner on reviews(owner_key);
create index if not exists idx_day_state_owner on day_state(owner_key);
create index if not exists idx_daily_logs_owner on daily_logs(owner_key);
create index if not exists idx_registry_users_owner on registry_users(owner_key);
create index if not exists idx_registry_events_owner on registry_events(owner_key);
create index if not exists idx_registry_daily_owner on registry_daily(owner_key);

-- 24) يوم كل مستخدم مستقل في سجل القياس: نفس اليوم لمالكين مختلفين صفان
-- (في البرنامج الحي: CREATE UNIQUE INDEX daily_logs_day_owner_unique
--  على (day_key, owner_key) — وهنا نفس الفكرة على (day, owner_key)).
create unique index if not exists idx_daily_logs_day_owner_unique
  on daily_logs(day, owner_key);

-- استعلام جاهز للباحثة: تأكيد أن كل صف له مالك، ولا صف بلا مالك
-- select owner_key, count(*) as rows_count from tasks group by owner_key;
-- select count(*) as orphan_rows from tasks where owner_key is null or owner_key = '';
