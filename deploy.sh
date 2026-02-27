#!/bin/bash

# ============================================
# 童阅慧 - 一键部署脚本
# ============================================

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置变量
APP_NAME="kid-reading"
APP_DIR=$(pwd)
PORT=${PORT:-3000}

# 打印带颜色的消息
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 打印横幅
print_banner() {
    echo ""
    echo -e "${BLUE}============================================${NC}"
    echo -e "${BLUE}       童阅慧 - 儿童阅读评估系统${NC}"
    echo -e "${BLUE}           一键部署脚本 v1.0${NC}"
    echo -e "${BLUE}============================================${NC}"
    echo ""
}

# 检查命令是否存在
check_command() {
    if ! command -v $1 &> /dev/null; then
        return 1
    fi
    return 0
}

# 检查 Node.js 版本
check_node() {
    log_info "检查 Node.js 环境..."
    
    if ! check_command node; then
        log_error "未找到 Node.js，请先安装 Node.js 18+"
        log_info "安装命令: curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt-get install -y nodejs"
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        log_error "Node.js 版本过低，需要 18+，当前版本: $(node -v)"
        exit 1
    fi
    
    log_success "Node.js 版本: $(node -v)"
}

# 检查 npm
check_npm() {
    log_info "检查 npm..."
    
    if ! check_command npm; then
        log_error "未找到 npm"
        exit 1
    fi
    
    log_success "npm 版本: $(npm -v)"
}

# 检查并安装 PM2
check_pm2() {
    log_info "检查 PM2..."
    
    if ! check_command pm2; then
        log_warn "PM2 未安装，正在安装..."
        npm install -g pm2
    fi
    
    log_success "PM2 版本: $(pm2 -v)"
}

# 安装依赖
install_dependencies() {
    log_info "安装项目依赖..."
    
    if [ -f "package-lock.json" ]; then
        npm ci --production=false
    else
        npm install
    fi
    
    log_success "依赖安装完成"
}

# 构建项目
build_project() {
    log_info "构建项目..."
    
    npm run build
    
    if [ $? -eq 0 ]; then
        log_success "项目构建成功"
    else
        log_error "项目构建失败"
        exit 1
    fi
}

# 创建 PM2 配置文件
create_pm2_config() {
    log_info "创建 PM2 配置文件..."
    
    cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: '${APP_NAME}',
    script: 'npm',
    args: 'start',
    cwd: '${APP_DIR}',
    instances: 'max',
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: ${PORT}
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: ${PORT}
    }
  }]
}
EOF
    
    log_success "PM2 配置文件创建完成"
}

# 启动应用
start_app() {
    log_info "启动应用..."
    
    # 停止已有实例
    pm2 delete ${APP_NAME} 2>/dev/null || true
    
    # 启动新实例
    pm2 start ecosystem.config.js --env production
    
    # 保存 PM2 配置
    pm2 save
    
    log_success "应用启动成功"
}

# 设置开机自启
setup_startup() {
    log_info "设置开机自启..."
    
    pm2 startup systemd -u $USER --hp $HOME 2>/dev/null || pm2 startup
    pm2 save
    
    log_success "开机自启设置完成"
}

# 显示状态
show_status() {
    echo ""
    echo -e "${GREEN}============================================${NC}"
    echo -e "${GREEN}           部署完成！${NC}"
    echo -e "${GREEN}============================================${NC}"
    echo ""
    echo -e "应用名称: ${BLUE}${APP_NAME}${NC}"
    echo -e "运行端口: ${BLUE}${PORT}${NC}"
    echo -e "访问地址: ${BLUE}http://localhost:${PORT}${NC}"
    echo ""
    echo -e "${YELLOW}常用命令:${NC}"
    echo -e "  查看状态: ${BLUE}pm2 status${NC}"
    echo -e "  查看日志: ${BLUE}pm2 logs ${APP_NAME}${NC}"
    echo -e "  重启应用: ${BLUE}pm2 restart ${APP_NAME}${NC}"
    echo -e "  停止应用: ${BLUE}pm2 stop ${APP_NAME}${NC}"
    echo ""
    
    pm2 status
}

# 仅构建模式
build_only() {
    print_banner
    check_node
    check_npm
    install_dependencies
    build_project
    log_success "构建完成！运行 'npm start' 启动应用"
}

# 完整部署
full_deploy() {
    print_banner
    check_node
    check_npm
    check_pm2
    install_dependencies
    build_project
    create_pm2_config
    start_app
    setup_startup
    show_status
}

# 显示帮助
show_help() {
    echo "用法: ./deploy.sh [选项]"
    echo ""
    echo "选项:"
    echo "  --build-only    仅构建，不启动服务"
    echo "  --port PORT     指定运行端口 (默认: 3000)"
    echo "  --help          显示帮助信息"
    echo ""
    echo "示例:"
    echo "  ./deploy.sh                    # 完整部署"
    echo "  ./deploy.sh --build-only       # 仅构建"
    echo "  ./deploy.sh --port 8080        # 使用 8080 端口"
}

# 解析参数
BUILD_ONLY=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --build-only)
            BUILD_ONLY=true
            shift
            ;;
        --port)
            PORT="$2"
            shift 2
            ;;
        --help)
            show_help
            exit 0
            ;;
        *)
            log_error "未知参数: $1"
            show_help
            exit 1
            ;;
    esac
done

# 主函数
main() {
    if [ "$BUILD_ONLY" = true ]; then
        build_only
    else
        full_deploy
    fi
}

# 执行
main
