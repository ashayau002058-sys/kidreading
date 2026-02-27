#!/bin/bash

# ============================================
# 童阅慧 - 数据库一键部署脚本
# ============================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)
SQL_FILE="${SCRIPT_DIR}/database/init.sql"

log_info()    { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[OK]${NC} $1"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $1"; }

print_banner() {
    echo ""
    echo -e "${CYAN}============================================${NC}"
    echo -e "${CYAN}       童阅慧 - 数据库部署脚本${NC}"
    echo -e "${CYAN}============================================${NC}"
    echo ""
}

# ============================================
# 方式一：Supabase 部署
# ============================================
deploy_supabase() {
    log_info "Supabase 数据库部署"
    echo ""

    # 检查是否安装了 supabase CLI
    if command -v supabase &> /dev/null; then
        log_success "检测到 Supabase CLI"
        echo ""
        echo -e "请选择 Supabase 部署方式："
        echo -e "  ${CYAN}1)${NC} 通过 Supabase CLI 部署"
        echo -e "  ${CYAN}2)${NC} 手动复制 SQL 到 Supabase 控制台"
        echo ""
        read -p "请选择 [1/2]: " sb_choice

        case $sb_choice in
            1)
                deploy_supabase_cli
                ;;
            2)
                deploy_supabase_manual
                ;;
            *)
                log_error "无效选择"
                exit 1
                ;;
        esac
    else
        log_warn "未检测到 Supabase CLI，使用手动部署方式"
        deploy_supabase_manual
    fi
}

deploy_supabase_cli() {
    log_info "通过 Supabase CLI 部署..."

    # 检查是否已链接项目
    if [ ! -f "supabase/.temp/project-ref" ]; then
        echo ""
        read -p "请输入 Supabase 项目 Reference ID: " PROJECT_REF
        read -p "请输入数据库密码: " -s DB_PASSWORD
        echo ""

        supabase link --project-ref "$PROJECT_REF" --password "$DB_PASSWORD"
    fi

    log_info "执行数据库迁移..."
    supabase db push --file "$SQL_FILE"

    log_success "Supabase 数据库部署完成！"
    echo ""
    echo -e "${YELLOW}接下来请设置环境变量:${NC}"
    echo -e "  NEXT_PUBLIC_SUPABASE_URL=https://${PROJECT_REF}.supabase.co"
    echo -e "  NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>"
}

deploy_supabase_manual() {
    echo ""
    echo -e "${GREEN}============================================${NC}"
    echo -e "${GREEN}  Supabase 手动部署步骤${NC}"
    echo -e "${GREEN}============================================${NC}"
    echo ""
    echo -e "${CYAN}步骤 1:${NC} 访问 https://supabase.com 创建项目"
    echo ""
    echo -e "${CYAN}步骤 2:${NC} 进入项目 -> SQL Editor"
    echo ""
    echo -e "${CYAN}步骤 3:${NC} 将以下文件的内容复制粘贴到 SQL Editor 并执行："
    echo -e "        ${BLUE}${SQL_FILE}${NC}"
    echo ""
    echo -e "${CYAN}步骤 4:${NC} 进入 Settings -> API 获取以下信息："
    echo -e "        - Project URL"
    echo -e "        - anon/public key"
    echo ""
    echo -e "${CYAN}步骤 5:${NC} 配置环境变量："
    echo -e "        NEXT_PUBLIC_SUPABASE_URL=<Project URL>"
    echo -e "        NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>"
    echo ""

    # 询问是否自动复制 SQL 到剪贴板
    if command -v pbcopy &> /dev/null; then
        read -p "是否将 SQL 复制到剪贴板？[y/N]: " copy_choice
        if [[ "$copy_choice" =~ ^[Yy]$ ]]; then
            cat "$SQL_FILE" | pbcopy
            log_success "SQL 已复制到剪贴板！请到 Supabase SQL Editor 粘贴执行"
        fi
    elif command -v xclip &> /dev/null; then
        read -p "是否将 SQL 复制到剪贴板？[y/N]: " copy_choice
        if [[ "$copy_choice" =~ ^[Yy]$ ]]; then
            cat "$SQL_FILE" | xclip -selection clipboard
            log_success "SQL 已复制到剪贴板！请到 Supabase SQL Editor 粘贴执行"
        fi
    fi
}

# ============================================
# 方式二：自托管 PostgreSQL 部署
# ============================================
deploy_postgres() {
    log_info "PostgreSQL 数据库部署"
    echo ""

    # 收集连接信息
    read -p "数据库主机 [localhost]: " DB_HOST
    DB_HOST=${DB_HOST:-localhost}

    read -p "数据库端口 [5432]: " DB_PORT
    DB_PORT=${DB_PORT:-5432}

    read -p "数据库名称 [kidreading]: " DB_NAME
    DB_NAME=${DB_NAME:-kidreading}

    read -p "数据库用户 [postgres]: " DB_USER
    DB_USER=${DB_USER:-postgres}

    read -p "数据库密码: " -s DB_PASSWORD
    echo ""

    CONNECTION_STRING="postgresql://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}"

    # 检查 psql
    if ! command -v psql &> /dev/null; then
        log_error "未找到 psql 命令，请安装 PostgreSQL 客户端"
        log_info "Ubuntu/Debian: sudo apt install postgresql-client"
        log_info "macOS: brew install postgresql"
        exit 1
    fi

    # 测试连接
    log_info "测试数据库连接..."
    if ! PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c '\q' 2>/dev/null; then
        log_error "数据库连接失败，请检查连接信息"
        exit 1
    fi
    log_success "数据库连接成功"

    # 创建数据库（如果不存在）
    log_info "创建数据库 ${DB_NAME}..."
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres \
        -c "SELECT 1 FROM pg_database WHERE datname = '${DB_NAME}'" | grep -q 1 || \
    PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres \
        -c "CREATE DATABASE ${DB_NAME}"
    log_success "数据库 ${DB_NAME} 就绪"

    # 创建自托管版本的 SQL（移除 auth.users 引用）
    log_info "生成自托管 SQL 并执行..."

    SELF_HOSTED_SQL=$(cat << 'ENDSQL'
-- 自托管版本 - 童阅慧数据库

create extension if not exists "uuid-ossp";

-- 用户表（替代 auth.users）
create table if not exists users (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  password_hash text not null,
  created_at timestamp with time zone default now() not null
);

-- 用户资料表
create table if not exists profiles (
  id uuid references users on delete cascade primary key,
  email text not null,
  child_name text not null,
  child_age integer check (child_age >= 3 and child_age <= 15),
  child_grade text,
  avatar_url text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- 评估记录表
create table if not exists assessment_records (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  score integer not null check (score >= 0 and score <= 100),
  literacy_score integer check (literacy_score >= 0 and literacy_score <= 100),
  fluency_score integer check (fluency_score >= 0 and fluency_score <= 100),
  comprehension_score integer check (comprehension_score >= 0 and comprehension_score <= 100),
  vocabulary_score integer check (vocabulary_score >= 0 and vocabulary_score <= 100),
  reasoning_score integer check (reasoning_score >= 0 and reasoning_score <= 100),
  answers jsonb default '[]'::jsonb,
  assessment_type text default 'standard',
  duration_seconds integer,
  created_at timestamp with time zone default now() not null
);

-- 阅读进度表
create table if not exists reading_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade unique not null,
  books_read integer default 0,
  total_reading_time integer default 0,
  current_streak integer default 0,
  longest_streak integer default 0,
  last_reading_date date,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

-- 阅读计划表
create table if not exists reading_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  title text not null,
  book_title text,
  plan_type text not null check (plan_type in ('必读', '练习', '训练', '拓展')),
  duration_minutes integer default 20,
  scheduled_date date not null,
  completed boolean default false,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

-- 成就表
create table if not exists achievements (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  achievement_key text not null,
  title text not null,
  description text,
  icon text,
  unlocked_at timestamp with time zone default now() not null,
  unique(user_id, achievement_key)
);

-- 索引
create index if not exists idx_assessment_user_created on assessment_records(user_id, created_at desc);
create index if not exists idx_plans_user_date on reading_plans(user_id, scheduled_date);
create index if not exists idx_achievements_user on achievements(user_id);

-- updated_at 触发器
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_profiles_updated_at on profiles;
create trigger update_profiles_updated_at
  before update on profiles
  for each row execute function update_updated_at_column();

drop trigger if exists update_reading_progress_updated_at on reading_progress;
create trigger update_reading_progress_updated_at
  before update on reading_progress
  for each row execute function update_updated_at_column();
ENDSQL
)

    echo "$SELF_HOSTED_SQL" | PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"

    if [ $? -eq 0 ]; then
        log_success "数据库表创建成功！"
        echo ""
        echo -e "${GREEN}============================================${NC}"
        echo -e "${GREEN}      PostgreSQL 数据库部署完成！${NC}"
        echo -e "${GREEN}============================================${NC}"
        echo ""
        echo -e "连接信息："
        echo -e "  主机: ${BLUE}${DB_HOST}${NC}"
        echo -e "  端口: ${BLUE}${DB_PORT}${NC}"
        echo -e "  数据库: ${BLUE}${DB_NAME}${NC}"
        echo -e "  用户: ${BLUE}${DB_USER}${NC}"
        echo ""
        echo -e "连接字符串："
        echo -e "  ${BLUE}postgresql://${DB_USER}:****@${DB_HOST}:${DB_PORT}/${DB_NAME}${NC}"
        echo ""

        # 列出创建的表
        echo -e "${YELLOW}已创建的表:${NC}"
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
            -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
    else
        log_error "数据库部署失败"
        exit 1
    fi
}

# ============================================
# 方式三：Docker PostgreSQL
# ============================================
deploy_docker() {
    log_info "Docker PostgreSQL 部署"

    if ! command -v docker &> /dev/null; then
        log_error "未找到 Docker，请先安装 Docker"
        exit 1
    fi

    read -p "数据库密码 [kidreading123]: " DB_PASSWORD
    DB_PASSWORD=${DB_PASSWORD:-kidreading123}

    read -p "映射端口 [5432]: " DB_PORT
    DB_PORT=${DB_PORT:-5432}

    DB_NAME="kidreading"
    CONTAINER_NAME="kidreading-db"

    # 停止已有容器
    docker stop $CONTAINER_NAME 2>/dev/null || true
    docker rm $CONTAINER_NAME 2>/dev/null || true

    log_info "启动 PostgreSQL 容器..."
    docker run -d \
        --name $CONTAINER_NAME \
        -e POSTGRES_DB=$DB_NAME \
        -e POSTGRES_PASSWORD=$DB_PASSWORD \
        -p ${DB_PORT}:5432 \
        -v kidreading_pgdata:/var/lib/postgresql/data \
        --restart unless-stopped \
        postgres:16-alpine

    log_info "等待数据库启动..."
    sleep 5

    # 等待数据库就绪
    for i in {1..30}; do
        if docker exec $CONTAINER_NAME pg_isready -U postgres &>/dev/null; then
            break
        fi
        sleep 1
    done

    if ! docker exec $CONTAINER_NAME pg_isready -U postgres &>/dev/null; then
        log_error "数据库启动超时"
        exit 1
    fi

    log_success "PostgreSQL 容器启动成功"

    # 执行初始化 SQL
    log_info "初始化数据库表..."

    docker exec -i $CONTAINER_NAME psql -U postgres -d $DB_NAME << 'ENDSQL'
create extension if not exists "uuid-ossp";

create table if not exists users (
  id uuid default uuid_generate_v4() primary key,
  email text unique not null,
  password_hash text not null,
  created_at timestamp with time zone default now() not null
);

create table if not exists profiles (
  id uuid references users on delete cascade primary key,
  email text not null,
  child_name text not null,
  child_age integer check (child_age >= 3 and child_age <= 15),
  child_grade text,
  avatar_url text,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table if not exists assessment_records (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  score integer not null check (score >= 0 and score <= 100),
  literacy_score integer check (literacy_score >= 0 and literacy_score <= 100),
  fluency_score integer check (fluency_score >= 0 and fluency_score <= 100),
  comprehension_score integer check (comprehension_score >= 0 and comprehension_score <= 100),
  vocabulary_score integer check (vocabulary_score >= 0 and vocabulary_score <= 100),
  reasoning_score integer check (reasoning_score >= 0 and reasoning_score <= 100),
  answers jsonb default '[]'::jsonb,
  assessment_type text default 'standard',
  duration_seconds integer,
  created_at timestamp with time zone default now() not null
);

create table if not exists reading_progress (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade unique not null,
  books_read integer default 0,
  total_reading_time integer default 0,
  current_streak integer default 0,
  longest_streak integer default 0,
  last_reading_date date,
  created_at timestamp with time zone default now() not null,
  updated_at timestamp with time zone default now() not null
);

create table if not exists reading_plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  title text not null,
  book_title text,
  plan_type text not null check (plan_type in ('必读', '练习', '训练', '拓展')),
  duration_minutes integer default 20,
  scheduled_date date not null,
  completed boolean default false,
  completed_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);

create table if not exists achievements (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references users on delete cascade not null,
  achievement_key text not null,
  title text not null,
  description text,
  icon text,
  unlocked_at timestamp with time zone default now() not null,
  unique(user_id, achievement_key)
);

create index if not exists idx_assessment_user_created on assessment_records(user_id, created_at desc);
create index if not exists idx_plans_user_date on reading_plans(user_id, scheduled_date);
create index if not exists idx_achievements_user on achievements(user_id);

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_profiles_updated_at on profiles;
create trigger update_profiles_updated_at
  before update on profiles for each row execute function update_updated_at_column();

drop trigger if exists update_reading_progress_updated_at on reading_progress;
create trigger update_reading_progress_updated_at
  before update on reading_progress for each row execute function update_updated_at_column();
ENDSQL

    if [ $? -eq 0 ]; then
        echo ""
        echo -e "${GREEN}============================================${NC}"
        echo -e "${GREEN}   Docker PostgreSQL 部署完成！${NC}"
        echo -e "${GREEN}============================================${NC}"
        echo ""
        echo -e "连接信息："
        echo -e "  主机: ${BLUE}localhost${NC}"
        echo -e "  端口: ${BLUE}${DB_PORT}${NC}"
        echo -e "  数据库: ${BLUE}${DB_NAME}${NC}"
        echo -e "  用户: ${BLUE}postgres${NC}"
        echo -e "  密码: ${BLUE}${DB_PASSWORD}${NC}"
        echo ""
        echo -e "连接字符串："
        echo -e "  ${BLUE}postgresql://postgres:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}${NC}"
        echo ""
        echo -e "${YELLOW}管理命令:${NC}"
        echo -e "  查看状态: ${BLUE}docker ps | grep ${CONTAINER_NAME}${NC}"
        echo -e "  查看日志: ${BLUE}docker logs ${CONTAINER_NAME}${NC}"
        echo -e "  进入数据库: ${BLUE}docker exec -it ${CONTAINER_NAME} psql -U postgres -d ${DB_NAME}${NC}"
        echo -e "  停止数据库: ${BLUE}docker stop ${CONTAINER_NAME}${NC}"
        echo -e "  启动数据库: ${BLUE}docker start ${CONTAINER_NAME}${NC}"
        echo ""
    else
        log_error "数据库初始化失败"
        exit 1
    fi
}

# ============================================
# 主菜单
# ============================================
show_help() {
    echo "用法: ./deploy-db.sh [选项]"
    echo ""
    echo "选项:"
    echo "  --supabase       部署到 Supabase"
    echo "  --postgres       部署到已有 PostgreSQL"
    echo "  --docker         使用 Docker 部署 PostgreSQL"
    echo "  --help           显示帮助"
}

main() {
    print_banner

    # 检查 SQL 文件
    if [ ! -f "$SQL_FILE" ]; then
        log_error "未找到数据库初始化文件: ${SQL_FILE}"
        exit 1
    fi

    # 解析参数
    case "${1:-}" in
        --supabase)
            deploy_supabase
            exit 0
            ;;
        --postgres)
            deploy_postgres
            exit 0
            ;;
        --docker)
            deploy_docker
            exit 0
            ;;
        --help)
            show_help
            exit 0
            ;;
    esac

    # 交互式菜单
    echo -e "请选择数据库部署方式："
    echo ""
    echo -e "  ${CYAN}1)${NC} Supabase 云数据库（推荐，免费额度充足）"
    echo -e "  ${CYAN}2)${NC} 已有 PostgreSQL 服务器"
    echo -e "  ${CYAN}3)${NC} Docker 一键部署 PostgreSQL"
    echo ""
    read -p "请选择 [1/2/3]: " choice

    case $choice in
        1)
            deploy_supabase
            ;;
        2)
            deploy_postgres
            ;;
        3)
            deploy_docker
            ;;
        *)
            log_error "无效选择"
            exit 1
            ;;
    esac
}

main "$@"
