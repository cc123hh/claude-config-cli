#!/bin/bash

# 自动发布脚本
# 用法: ./scripts/publish.sh [patch|minor|major]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 包名
PACKAGE_NAME="@cc123hh/claude-config-cli"

# 打印带颜色的信息
print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

# 检查命令是否存在
check_command() {
    if ! command -v "$1" &> /dev/null; then
        print_error "$1 未安装"
        exit 1
    fi
}

# 获取当前版本号
get_current_version() {
    node -p "require('./package.json').version"
}

# 主函数
main() {
    local version_type="${1:-patch}"

    echo "========================================"
    echo "  🚀 NPM 自动发布脚本"
    echo "========================================"
    echo ""

    # 验证版本类型
    if [[ ! "$version_type" =~ ^(patch|minor|major)$ ]]; then
        print_error "版本类型必须是: patch, minor, 或 major"
        echo "用法: ./scripts/publish.sh [patch|minor|major]"
        exit 1
    fi

    # 检查必要命令
    print_info "检查必要工具..."
    check_command "git"
    check_command "npm"
    check_command "node"
    print_success "所有工具已就绪"
    echo ""

    # 获取当前版本
    CURRENT_VERSION=$(get_current_version)
    print_info "当前版本: ${CURRENT_VERSION}"
    print_info "更新类型: ${version_type}"
    echo ""

    # 1. 检查 git 状态
    print_info "检查 Git 状态..."
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        print_error "当前目录不是 Git 仓库"
        exit 1
    fi

    # 检查是否有未提交的修改
    if [ -n "$(git status --porcelain)" ]; then
        print_warning "检测到未提交的修改:"
        git status -s
        echo ""
        read -p "是否继续? (y/N): " -n 1 -r
        echo ""
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_info "已取消发布"
            exit 0
        fi
    else
        print_success "工作区干净"
    fi
    echo ""

    # 2. 运行测试
    print_info "运行测试套件..."
    if npm run test; then
        print_success "测试通过"
    else
        print_error "测试失败"
        read -p "是否继续发布? (y/N): " -n 1 -r
        echo ""
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_info "已取消发布"
            exit 0
        fi
    fi
    echo ""

    # 3. 编译项目
    print_info "编译项目..."
    npm run build
    print_success "编译完成"
    echo ""

    # 4. 检查 dist 目录
    print_info "检查 dist 目录..."
    if [ ! -d "dist" ]; then
        print_error "dist 目录不存在"
        exit 1
    fi

    if [ ! -f "dist/index.js" ]; then
        print_error "dist/index.js 不存在"
        exit 1
    fi
    print_success "dist 目录检查通过"
    echo ""

    # 5. 检查 npm 登录状态
    print_info "检查 npm 登录状态..."
    if ! npm whoami &> /dev/null; then
        print_error "未登录 npm"
        print_info "请运行: npm login"
        exit 1
    fi
    NPM_USER=$(npm whoami)
    print_success "已登录 npm: ${NPM_USER}"
    echo ""

    # 6. 确认发布
    echo "========================================"
    print_info "发布信息确认:"
    echo "  包名: ${PACKAGE_NAME}"
    echo "  当前版本: ${CURRENT_VERSION}"
    echo "  更新类型: ${version_type}"
    echo "  Git 分支: $(git branch --show-current)"
    echo "========================================"
    echo ""
    read -p "确认发布? (y/N): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "已取消发布"
        exit 0
    fi

    # 7. 更新版本号
    print_info "更新版本号 (${version_type})..."
    NEW_VERSION=$(npm version "${version_type}" --no-git-tag-version | tr -d 'v')
    print_success "新版本: ${NEW_VERSION}"
    echo ""

    # 8. 提交版本更新
    print_info "提交版本更新到 Git..."
    git add package.json
    if [ -f "package-lock.json" ]; then
        git add package-lock.json
    fi
    git commit -m "chore: bump version to ${NEW_VERSION}"
    print_success "已提交版本更新"
    echo ""

    # 9. 推送到远程（可选）
    read -p "是否推送到远程仓库? (y/N): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git push
        print_success "已推送到远程"
    fi
    echo ""

    # 10. 创建 git 标签
    git tag -a "v${NEW_VERSION}" -m "Release v${NEW_VERSION}"
    print_success "已创建标签 v${NEW_VERSION}"
    echo ""

    # 11. 推送标签
    read -p "是否推送标签到远程? (y/N): " -n 1 -r
    echo ""
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git push origin "v${NEW_VERSION}"
        print_success "已推送标签"
    fi
    echo ""

    # 12. 发布到 npm
    print_info "发布到 npm..."
    if npm publish --access public; then
        print_success "发布成功! 🎉"
    else
        print_error "发布失败"
        exit 1
    fi
    echo ""

    # 13. 验证发布
    print_info "验证发布..."
    echo "等待 npm 索引更新 (3 秒)..."
    sleep 3

    if npm view "${PACKAGE_NAME}@${NEW_VERSION}" version &> /dev/null; then
        print_success "包已可在 npm 上获取"
    else
        print_warning "包可能尚未完全发布，请稍后手动验证"
    fi
    echo ""

    # 完成
    echo "========================================"
    print_success "发布完成! 🚀"
    echo ""
    echo "包名: ${PACKAGE_NAME}"
    echo "版本: ${NEW_VERSION}"
    echo ""
    echo "安装方式:"
    echo "  npm install -g ${PACKAGE_NAME}"
    echo "  npx ${PACKAGE_NAME}"
    echo "========================================"
}

# 捕获中断信号
trap 'print_error "脚本被中断"; exit 1' INT TERM

# 运行主函数
main "$@"
