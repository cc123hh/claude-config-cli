# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个用于管理 Claude API 配置的命令行工具。该工具帮助用户管理 API URL 和 Token 预设，支持多种 AI 服务平台（官方 API、Kimi、智谱 AI、本地代理等）。

## 开发命令

### 常用命令
```bash
# 安装依赖
npm install

# 开发模式（直接运行源码）
npm run dev

# 编译 TypeScript
npm run build

# 运行编译后的版本
npm start

# 运行测试套件
npm test

# 本地开发时的 CLI 命令
# 使用开发模式时，直接运行: npm run dev
# 使用编译版本时，使用: ./dist/index.js 或 ./claude-cli 或 ccc
```

### 单个测试执行
```bash
# 编译后运行测试
npm run test

# 单独运行测试文件（需要先编译）
npx ts-node test/test-suite.ts
```

## 架构设计

### 核心模块结构

1. **入口模块** (`src/index.ts`)
   - 主 CLI 程序入口
   - 处理用户交互和主菜单循环
   - 配置错误处理和恢复机制

2. **配置管理** (`src/config/manager.ts`)
   - 读写 `~/.claude/settings.json`
   - 管理 API URL、Token 和模型配置
   - Token 脱敏处理
   - 配置解析错误处理（`ConfigParseError`）

3. **预设管理** (`src/presets/manager.ts`)
   - 管理 `presets.json` 文件
   - 添加、删除、编辑预设配置
   - 支持带模型配置的预设

4. **用户界面** (`src/ui/`)
   - `menu.ts`: 交互式菜单实现
   - `display.ts`: 显示格式化和彩色输出

### 配置文件结构

1. **Claude 配置文件** (`~/.claude/settings.json`)
   ```json
   {
     "env": {
       "ANTHROPIC_BASE_URL": "https://api.anthropic.com",
       "ANTHROPIC_AUTH_TOKEN": "your-token-here",
       "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-3-haiku-20240101",
       "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-3-sonnet-20240101",
       "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-3-opus-20240101"
     }
   }
   ```

2. **预设配置文件** (`presets.json`)
   ```json
   {
     "presets": [
       {
         "name": "服务名称",
         "url": "https://api.example.com",
         "token": "可选的 token",
         "models": {
           "haiku": "haiku-model-name",
           "sonnet": "sonnet-model-name",
           "opus": "opus-model-name"
         }
       }
     ]
   }
   ```

### 环境变量映射

- `ANTHROPIC_BASE_URL`: API 服务器地址
- `ANTHROPIC_AUTH_TOKEN`: 认证令牌
- `ANTHROPIC_DEFAULT_HAIKU_MODEL`: 默认 Haiku 模型
- `ANTHROPIC_DEFAULT_SONNET_MODEL`: 默认 Sonnet 模型
- `ANTHROPIC_DEFAULT_OPUS_MODEL`: 默认 Opus 模型

### 错误处理机制

- 配置文件格式错误时，提供编辑器修复选项
- 递归重试机制避免无限循环
- 友好的中文错误提示

## 开发注意事项

1. **TypeScript 类型定义** (`src/types.ts`)
   - 所有核心接口和类型定义
   - `ConfigInfo`: 当前配置信息
   - `Preset`: 预设配置
   - `ClaudeConfig`: Claude 配置文件格式

2. **跨平台支持**
   - 自动检测操作系统选择默认编辑器
   - 支持环境变量 `EDITOR` 自定义编辑器

3. **测试覆盖**
   - 单元测试覆盖所有核心功能
   - 使用临时目录进行隔离测试
   - 测试配置读写、更新、错误处理等

4. **发布流程**
   - 使用 `npm run prepublishOnly` 自动编译
   - CLI 命令为 `ccc`
   - 使用软链接 `ccc -> claude-cli` 便于开发
   - 自动发布脚本：`./scripts/publish.sh [patch|minor|major]`

## 发布脚本

### 本地发布

```bash
# 发布 patch 版本 (0.0.1 -> 0.0.2)
npm run publish:patch

# 发布 minor 版本 (0.0.1 -> 0.1.0)
npm run publish:minor

# 发布 major 版本 (0.0.1 -> 1.0.0)
npm run publish:major

# 或直接运行脚本
./scripts/publish.sh patch
```

脚本会自动执行：
1. 检查 Git 状态（提示未提交修改）
2. 运行测试套件
3. 编译项目
4. 检查 dist 目录
5. 检查 npm 登录状态
6. 更新版本号
7. 提交 Git 并创建标签
8. 推送到远程（可选）
9. 发布到 npm
10. 验证发布

### CI/CD 自动发布

GitHub Actions 工作流 `.github/workflows/publish.yml` 配置：

1. 在 GitHub 仓库设置中添加 `NPM_TOKEN` Secret
2. 推送标签触发自动发布：

```bash
# 创建并推送标签
git tag -a v0.1.0 -m "Release v0.1.0"
git push origin v0.1.0
```

GitHub Actions 会自动：
- 运行测试
- 编译项目
- 发布到 npm