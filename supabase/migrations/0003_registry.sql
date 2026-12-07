-- رفيقي — Supabase migration 0003 (v6 — ديسمبر 2026)
-- قاعدة البيانات المركزية للباحثة (back end داخل التطبيق):
-- كل مستخدم يأخذ رقمًا مسلسلًا تلقائيًا (RFQ-0001، RFQ-0002...) من أول استخدام،
-- وكل ما يفعله يُسجَّل تلقائيًا كحدث بوقته مرتبطًا برقمه،
-- وصف تقدم يومي لكل مستخدم — لقياس كم حد استفاد من كل جزء في رفيقي.
-- يُنفَّذ بعد 0001 و 0002 من لوحة Supabase: SQL Editor ثم لصق هذا الملف ثم Run.
-- النسخة المحلية (localStorage) تعمل بالكامل من غير Supabase؛
-- المزامنة مع هذه الجداول تتم تلقائيًا عند ضبط SUPABASE_URL / SUPABASE_ANON_KEY.

-- 16) المستخدمون — رقم مسلسل مختلف لكل مستخدم
create table if not exists registry_users (
  id text primary key,                       -- مثال: RFQ-0001
  name text not null default 'مستخدم',
  age_band text not null default 'adult' check (age_band in ('child','teen','adult')),
  created_at timestamptz not null default now(),
  last_login timestamptz not null default now()
);

-- 17) سجل الأحداث — كل فعل للمستخدم بوقته، مرتبط برقمه
create table if not exists registry_events (
  id text primary key,                       -- معرّف الحدث من التطبيق
  user_id text not null references registry_users(id) on delete cascade,
  category text not null,                    -- login / tasks / focus / study / support / social / braindump / chat / calm / state / play / appoint / finance
  action text not null,                      -- مثال: «أضاف مهمة جديدة»، «أنهى جلسة تركيز»
  detail text not null default '',
  created_at timestamptz not null default now()
);

-- 18) التقدم اليومي — صف واحد لكل مستخدم في كل يوم
create table if not exists registry_daily (
  user_id text not null references registry_users(id) on delete cascade,
  date date not null,
  events_count integer not null default 0,
  tasks_done integer not null default 0,
  focus_minutes integer not null default 0,
  usage_minutes integer not null default 0,
  primary key (user_id, date)
);

create index if not exists idx_registry_events_user on registry_events(user_id);
create index if not exists idx_registry_events_cat on registry_events(category);
create index if not exists idx_registry_events_at on registry_events(created_at);
create index if not exists idx_registry_daily_date on registry_daily(date);

-- تفعيل RLS بسياسات مفتوحة للمفتاح العام (نسخة تعليمية بلا تسجيل دخول).
-- في نسخة إنتاج حقيقية: اربط كل صف بمستخدم (auth.uid()) وقيّد السياسات عليه،
-- واجعل لوحة قاعدة البيانات للباحثة فقط (دور researcher).
alter table registry_users enable row level security;
alter table registry_events enable row level security;
alter table registry_daily enable row level security;

do $$
declare t text;
begin
  for t in select unnest(array['registry_users','registry_events','registry_daily'])
  loop
    if not exists (select 1 from pg_policies where tablename = t and policyname = 'rafiqi demo access') then
      execute format('create policy "rafiqi demo access" on %I for all to anon using (true) with check (true)', t);
    end if;
  end loop;
end $$;

-- استعلام جاهز للباحثة: كم حد استفاد من كل جزء؟
-- select category, count(distinct user_id) as users_count, count(*) as events_count
-- from registry_events group by category order by users_count desc;
