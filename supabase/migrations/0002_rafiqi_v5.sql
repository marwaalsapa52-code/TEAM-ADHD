-- رفيقي — Supabase migration 0002 (v5 — ديسمبر 2026)
-- إضافات طلب الدكتورة: سجل القياس اليومي + أسباب عدم إكمال المهام.
-- يُنفَّذ بعد 0001 من لوحة Supabase: SQL Editor ثم لصق هذا الملف ثم Run.

-- 15) سجل القياس اليومي (التتبّع لـ Google Sheets)
create table if not exists daily_logs (
  id uuid primary key default gen_random_uuid(),
  day date not null default current_date,
  energy integer check (energy between 1 and 5),
  mood text,
  tasks_done integer not null default 0,
  tasks_not_done integer not null default 0,
  incomplete_reasons jsonb not null default '{}'::jsonb,
  focus_minutes integer not null default 0,
  focus_sessions integer not null default 0,
  social_minutes integer not null default 0,
  unique(day)
);

-- سبب عدم إكمال المهمة — يُحفظ مع المهمة نفسها
alter table tasks add column if not exists incomplete_reason text not null default '';

-- تقرير الأهل: مفعّل فقط عند الطلب (لا إرسال تلقائي أبداً)
alter table supporter_settings add column if not exists parent_report_enabled boolean not null default false;

create index if not exists idx_daily_logs_day on daily_logs(day);

alter table daily_logs enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'daily_logs' and policyname = 'rafiqi demo access') then
    execute 'create policy "rafiqi demo access" on daily_logs for all to anon using (true) with check (true)';
  end if;
end $$;
