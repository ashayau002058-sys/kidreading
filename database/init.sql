-- ============================================
-- 童阅慧 - 数据库初始化脚本
-- 适用于 Supabase / PostgreSQL
-- ============================================

-- 启用必要扩展
create extension if not exists "uuid-ossp";

-- ============================================
-- 1. 用户资料表
-- ============================================
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  child_name text not null,
  child_age integer check (child_age >= 3 and child_age <= 15),
  child_grade text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table profiles is '用户资料表 - 存储家长和孩子的基本信息';
comment on column profiles.child_name is '孩子姓名或昵称';
comment on column profiles.child_age is '孩子年龄（3-15岁）';
comment on column profiles.child_grade is '年级（学前班-六年级）';

-- ============================================
-- 2. 评估记录表
-- ============================================
create table if not exists assessment_records (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  score integer not null check (score >= 0 and score <= 100),
  literacy_score integer check (literacy_score >= 0 and literacy_score <= 100),
  fluency_score integer check (fluency_score >= 0 and fluency_score <= 100),
  comprehension_score integer check (comprehension_score >= 0 and comprehension_score <= 100),
  vocabulary_score integer check (vocabulary_score >= 0 and vocabulary_score <= 100),
  reasoning_score integer check (reasoning_score >= 0 and reasoning_score <= 100),
  answers jsonb default '[]'::jsonb,
  assessment_type text default 'standard',
  duration_seconds integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table assessment_records is '评估记录表 - 存储每次阅读能力评估的详细结果';
comment on column assessment_records.score is '综合得分（0-100）';
comment on column assessment_records.literacy_score is '识字能力得分';
comment on column assessment_records.fluency_score is '阅读流利度得分';
comment on column assessment_records.comprehension_score is '阅读理解得分';
comment on column assessment_records.vocabulary_score is '词汇量得分';
comment on column assessment_records.reasoning_score is '推理能力得分';
comment on column assessment_records.answers is '答题详情 JSON';

-- ============================================
-- 3. 阅读进度表
-- ============================================
create table if not exists reading_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade unique not null,
  books_read integer default 0 check (books_read >= 0),
  total_reading_time integer default 0 check (total_reading_time >= 0),
  current_streak integer default 0 check (current_streak >= 0),
  longest_streak integer default 0 check (longest_streak >= 0),
  last_reading_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table reading_progress is '阅读进度表 - 记录阅读统计数据';
comment on column reading_progress.books_read is '已读书籍数量';
comment on column reading_progress.total_reading_time is '累计阅读时长（分钟）';
comment on column reading_progress.current_streak is '当前连续阅读天数';

-- ============================================
-- 4. 阅读计划表
-- ============================================
create table if not exists reading_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  book_title text,
  plan_type text not null check (plan_type in ('必读', '练习', '训练', '拓展')),
  duration_minutes integer default 20,
  scheduled_date date not null,
  completed boolean default false,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table reading_plans is '阅读计划表 - 每日阅读任务';

-- ============================================
-- 5. 成就表
-- ============================================
create table if not exists achievements (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  achievement_key text not null,
  title text not null,
  description text,
  icon text,
  unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, achievement_key)
);

comment on table achievements is '成就表 - 用户解锁的成就徽章';

-- ============================================
-- 6. 索引
-- ============================================
create index if not exists idx_assessment_records_user_id on assessment_records(user_id);
create index if not exists idx_assessment_records_created_at on assessment_records(created_at desc);
create index if not exists idx_assessment_records_user_created on assessment_records(user_id, created_at desc);
create index if not exists idx_reading_plans_user_date on reading_plans(user_id, scheduled_date);
create index if not exists idx_achievements_user_id on achievements(user_id);

-- ============================================
-- 7. 启用 RLS（行级安全策略）
-- ============================================
alter table profiles enable row level security;
alter table assessment_records enable row level security;
alter table reading_progress enable row level security;
alter table reading_plans enable row level security;
alter table achievements enable row level security;

-- ============================================
-- 8. RLS 策略 - profiles
-- ============================================
create policy "profiles_select_own" on profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_own" on profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on profiles
  for update using (auth.uid() = id);

-- ============================================
-- 9. RLS 策略 - assessment_records
-- ============================================
create policy "assessment_select_own" on assessment_records
  for select using (auth.uid() = user_id);

create policy "assessment_insert_own" on assessment_records
  for insert with check (auth.uid() = user_id);

-- ============================================
-- 10. RLS 策略 - reading_progress
-- ============================================
create policy "progress_select_own" on reading_progress
  for select using (auth.uid() = user_id);

create policy "progress_insert_own" on reading_progress
  for insert with check (auth.uid() = user_id);

create policy "progress_update_own" on reading_progress
  for update using (auth.uid() = user_id);

-- ============================================
-- 11. RLS 策略 - reading_plans
-- ============================================
create policy "plans_select_own" on reading_plans
  for select using (auth.uid() = user_id);

create policy "plans_insert_own" on reading_plans
  for insert with check (auth.uid() = user_id);

create policy "plans_update_own" on reading_plans
  for update using (auth.uid() = user_id);

create policy "plans_delete_own" on reading_plans
  for delete using (auth.uid() = user_id);

-- ============================================
-- 12. RLS 策略 - achievements
-- ============================================
create policy "achievements_select_own" on achievements
  for select using (auth.uid() = user_id);

create policy "achievements_insert_own" on achievements
  for insert with check (auth.uid() = user_id);

-- ============================================
-- 13. 自动更新 updated_at 触发器
-- ============================================
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger update_profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at_column();

create trigger update_reading_progress_updated_at
  before update on reading_progress
  for each row execute function update_updated_at_column();

-- ============================================
-- 14. 新用户注册时自动创建 profile 的触发器
-- ============================================
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  
  insert into public.reading_progress (user_id)
  values (new.id);
  
  return new;
end;
$$ language plpgsql security definer;

-- 仅在触发器不存在时创建
do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function handle_new_user();
  end if;
end;
$$;

-- ============================================
-- 完成
-- ============================================
