-- رفيقي — Supabase migration 0001: مخطط قاعدة البيانات
-- يُنفَّذ من لوحة Supabase: SQL Editor ثم لصق هذا الملف كاملاً ثم Run.
-- الجداول مطابقة لتصميم v3.2 (docs/rafiqi-master-complete-v3.2.md) — 14 جدولاً.
-- ملاحظة أمان: سياسات RLS هنا مفتوحة للمفتاح العام (anon) لأن رفيقي
-- نسخة تعليمية لمشروع تخرج بلا تسجيل دخول بعد. في نسخة إنتاج حقيقية
-- اربط كل صف بمستخدم (auth.uid()) وقيّد السياسات عليه.

create extension if not exists "pgcrypto";

-- 1) المهام — دورة حياة من 8 حالات
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  age_band text not null default 'adult' check (age_band in ('child','teen','adult')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  state text not null default 'not_started' check (state in (
    'not_started','in_progress','paused','needs_help','done','postponed','cancelled','waiting')),
  due_at timestamptz,
  estimated_minutes integer,
  actual_minutes integer,
  steps jsonb not null default '[]'::jsonb,
  saved_place text,
  is_example boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) المواعيد المهمة (التقويم) — كل موعد يرتبط بمهمة
create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete set null,
  title text not null,
  starts_at timestamptz not null,
  important boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3) التذكيرات (قبل الموعد بـ 10 و 5 دقائق)
create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  appointment_id uuid references appointments(id) on delete cascade,
  remind_at timestamptz not null,
  minutes_before integer not null default 10,
  sent boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4) الإشعارات (داخل التطبيق)
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  body text not null default '',
  related_task_id uuid references tasks(id) on delete set null,
  is_read boolean not null default false,
  sent_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 5) جلسات التركيز
create table if not exists focus_logs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete set null,
  planned_minutes integer not null,
  actual_minutes integer,
  is_break boolean not null default false,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

-- 6) الذاكرة السلوكية (الأنماط المتعلمة من السلوك الفعلي)
create table if not exists patterns (
  id uuid primary key default gen_random_uuid(),
  pattern text not null,
  evidence_count integer not null default 1,
  confidence text not null default 'منخفضة' check (confidence in ('منخفضة','متوسطة','عالية')),
  trusted boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7) سجل وقت السوشيال ميديا (حارس السوشيال)
create table if not exists social_logs (
  id uuid primary key default gen_random_uuid(),
  minutes integer not null,
  log_date date not null default current_date,
  over_limit boolean not null default false,
  returned_to_task boolean,
  created_at timestamptz not null default now()
);

-- 8) المصروفات
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  amount_egp numeric(10,2) not null,
  week_code text,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9) مشتريات قائمة الانتظار 24 ساعة (الشراء الاندفاعي)
create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  amount_egp numeric(10,2) not null,
  status text not null default 'waiting' check (status in ('waiting','approved','rejected')),
  wait_until timestamptz not null,
  decided_at timestamptz,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10) مسودات الرسائل (مسودة الغضب لا تُرسل أبداً — تُحفظ فقط للتهدئة)
create table if not exists message_drafts (
  id uuid primary key default gen_random_uuid(),
  recipient text not null default '',
  body text not null,
  kind text not null default 'calm' check (kind in ('calm','angry')),
  sent boolean not null default false,
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);

-- 11) «أين وضعت أغراضي؟»
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  place text not null,
  created_at timestamptz not null default now()
);

-- 12) إعدادات الداعم (المشاركة مقفولة افتراضياً)
create table if not exists supporter_settings (
  id uuid primary key default gen_random_uuid(),
  sharing_enabled boolean not null default false,
  share_summary boolean not null default true,
  share_tasks boolean not null default true,
  supporter_name text not null default '',
  supporter_role text not null default '',
  updated_at timestamptz not null default now()
);

-- 13) المراجعة الأسبوعية اللطيفة
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  week_code text not null,
  summary text not null default '',
  what_worked text not null default '',
  what_was_hard text not null default '',
  keep_one text not null default '',
  change_one text not null default '',
  next_goal text not null default '',
  created_at timestamptz not null default now()
);

-- 14) حالة اليوم (طاقة 1-5، مزاج، خطوة تالية)
create table if not exists day_state (
  id uuid primary key default gen_random_uuid(),
  day date not null default current_date,
  energy integer check (energy between 1 and 5),
  mood text,
  next_step text,
  unique(day)
);

-- فهارس للاستعلامات الشائعة
create index if not exists idx_tasks_state on tasks(state);
create index if not exists idx_tasks_due on tasks(due_at);
create index if not exists idx_notifications_unread on notifications(is_read);
create index if not exists idx_reminders_due on reminders(remind_at) where sent = false;

-- تفعيل RLS بسياسات مفتوحة للمفتاح العام (نسخة تعليمية بلا تسجيل دخول)
alter table tasks enable row level security;
alter table appointments enable row level security;
alter table reminders enable row level security;
alter table notifications enable row level security;
alter table focus_logs enable row level security;
alter table patterns enable row level security;
alter table social_logs enable row level security;
alter table expenses enable row level security;
alter table purchases enable row level security;
alter table message_drafts enable row level security;
alter table items enable row level security;
alter table supporter_settings enable row level security;
alter table reviews enable row level security;
alter table day_state enable row level security;

do $$
declare t text;
begin
  for t in select unnest(array['tasks','appointments','reminders','notifications','focus_logs','patterns','social_logs','expenses','purchases','message_drafts','items','supporter_settings','reviews','day_state'])
  loop
    execute format('create policy "rafiqi demo access" on %I for all to anon using (true) with check (true)', t);
  end loop;
end $$;
