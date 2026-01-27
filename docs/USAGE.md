# Claude CLI - 本地使用指南

## 快速开始

### 方法一：直接运行（推荐）

```bash
# 在项目目录下
./claude-cli
```

### 方法二：使用 npm

```bash
# 在项目目录下
npm start
```

### 方法三：直接运行 Node

```bash
node dist/index.js
```

## 添加到 PATH（可选）

如果你希望从任何地方都能运行 `claude-cli`，可以添加到 PATH：

### 临时添加（当前终端会话）

```bash
export PATH="$PATH:/Users/cc123hh/scripts/auto-claude"
claude-cli
```

### 永久添加（推荐）

编辑 `~/.zshrc` 或 `~/.bash_profile`：

```bash
echo 'export PATH="$PATH:/Users/cc123hh/scripts/auto-claude"' >> ~/.zshrc
source ~/.zshrc
```

然后就可以在任何地方运行：

```bash
claude-cli
```

## 创建别名（推荐）

在 `~/.zshrc` 中添加：

```bash
alias claude-config='cd /Users/cc123hh/scripts/auto-claude && ./claude-cli'
```

然后使用：

```bash
claude-config
```

## 重新编译

如果修改了源代码，需要重新编译：

```bash
npm run build
```

## 目录结构

```
/Users/cc123hh/scripts/auto-claude/
├── claude-cli          # 入口脚本
├── src/                # TypeScript 源码
├── dist/               # 编译后的 JavaScript
├── presets.json        # 预设配置
└── ...
```
