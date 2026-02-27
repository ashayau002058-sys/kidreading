import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Supabase 配置
// 请在 Supabase 控制台创建项目后，将以下值替换为您的项目配置
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// 检查是否配置了 Supabase
export const isSupabaseConfigured = supabaseUrl.startsWith('http') && supabaseAnonKey.length > 0

// 创建 Supabase 客户端（仅在配置有效时）
export const supabase: SupabaseClient | null = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

// 数据库类型定义
export interface UserProfile {
  id: string
  email: string
  child_name: string
  child_age: number
  child_grade: string
  created_at: string
}

export interface AssessmentRecord {
  id: string
  user_id: string
  score: number
  literacy_score: number      // 识字能力
  fluency_score: number       // 阅读流利度
  comprehension_score: number // 阅读理解
  vocabulary_score: number    // 词汇量
  reasoning_score: number     // 推理能力
  answers: number[]
  created_at: string
}

export interface ReadingProgress {
  id: string
  user_id: string
  books_read: number
  total_reading_time: number
  current_streak: number
  last_reading_date: string
  created_at: string
  updated_at: string
}

/*
Supabase 数据库表结构 SQL:

-- 用户资料表
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  child_name text,
  child_age integer,
  child_grade text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 评估记录表
create table assessment_records (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade not null,
  score integer not null,
  literacy_score integer,
  fluency_score integer,
  comprehension_score integer,
  vocabulary_score integer,
  reasoning_score integer,
  answers jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 阅读进度表
create table reading_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users on delete cascade unique not null,
  books_read integer default 0,
  total_reading_time integer default 0,
  current_streak integer default 0,
  last_reading_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 启用 RLS
alter table profiles enable row level security;
alter table assessment_records enable row level security;
alter table reading_progress enable row level security;

-- RLS 策略
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

create policy "Users can view own records" on assessment_records for select using (auth.uid() = user_id);
create policy "Users can insert own records" on assessment_records for insert with check (auth.uid() = user_id);

create policy "Users can view own progress" on reading_progress for select using (auth.uid() = user_id);
create policy "Users can update own progress" on reading_progress for update using (auth.uid() = user_id);
create policy "Users can insert own progress" on reading_progress for insert with check (auth.uid() = user_id);
*/
