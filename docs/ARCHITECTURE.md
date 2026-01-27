# Claude CLI - TypeScript 实现方案

## 项目概述

将现有的 `claude-cli.sh` shell 脚本改写为 Node.js/TypeScript 版本，提供更好的跨平台兼容性、类型安全和可维护性。

## 技术栈

- **运行时**: Node.js (>= 18)
- **语言**: TypeScript
- **交互式 UI**: inquirer
- **彩色输出**: chalk
- **配置格式**: JSON
- **发布方式**: npx (无需安装)

## 功能需求分析

### 核心功能

1. **配置管理**
   - 读取 Claude Code 配置文件 (`~/.claude/settings.json`)
   - 更新 `ANTHROPIC_BASE_URL` 和 `ANTHROPIC_AUTH_TOKEN`
   - 显示当前配置（Token 脱敏）

2. **预设管理**
   - 从 JSON 文件加载预设配置
   - 添加、删除、编辑预设
   - 列出所有预设
   - 选择预设并应用到配置

3. **交互式菜单**
   - 主菜单：选择预设、手动输入、管理预设、查看配置、编辑配置文件、退出
   - 子菜单：预设管理的各项操作

## 系统架构

```mermaid
graph TB
    A[index.ts 主入口] --> B[config/manager.ts]
    A --> C[presets/manager.ts]
    A --> D[ui/menu.ts]
    A --> E[ui/display.ts]

    D --> F[inquirer 交互]
    E --> G[chalk 彩色输出]

    B --> H[~/.claude/settings.json]
    C --> I[presets.json]

    style A fill:#e1f5ff
    style B fill:#fff4e1
    style C fill:#fff4e1
    style D fill:#e8f5e9
    style E fill:#e8f5e9
    style H fill:#f3e5f5
    style I fill:#f3e5f5
```

## 项目结构

```
claude-cli/
├── src/
│   ├── index.ts              # 主入口
│   ├── types.ts              # TypeScript 类型定义
│   ├── config/
│   │   └── manager.ts        # Claude 配置管理
│   ├── presets/
│   │   └── manager.ts        # 预设配置管理
│   └── ui/
│       ├── menu.ts           # 菜单系统
│       └── display.ts        # 显示输出
├── package.json
├── tsconfig.json
├── README.md
└── presets.json              # 预设配置文件
```

## 用户流程图

```mermaid
flowchart TD
    Start[启动 claude-cli] --> MainMenu[主菜单]

    MainMenu --> P1[选择预设]
    MainMenu --> P2[手动输入]
    MainMenu --> P3[管理预设]
    MainMenu --> P4[查看配置]
    MainMenu --> P5[编辑配置文件]
    MainMenu --> P6[退出]

    P1 --> PresetList[预设列表]
    PresetList --> ApplyPreset[应用预设]
    ApplyPreset --> Success[配置已更新]
    Success --> MainMenu

    P2 --> InputURL[输入 URL]
    InputURL --> InputToken[输入 Token]
    InputToken --> Confirm[确认]
    Confirm --> Success
    Confirm --> Cancel[取消]
    Cancel --> MainMenu

    P3 --> SubMenu[预设管理子菜单]
    SubMenu --> S1[列出预设]
    SubMenu --> S2[添加预设]
    SubMenu --> S3[删除预设]
    SubMenu --> S4[编辑预设]
    SubMenu --> S0[返回]

    S1 --> ShowPresets[显示所有预设]
    ShowPresets --> SubMenu

    S2 --> AddName[输入名称]
    AddName --> AddURL[输入 URL]
    AddURL --> AddToken[输入 Token]
    AddToken --> AddSuccess[预设已添加]
    AddSuccess --> SubMenu

    S3 --> DelList[选择预设]
    DelList --> DelConfirm[确认删除]
    DelConfirm --> DelSuccess[已删除]
    DelConfirm --> DelCancel[取消]
    DelSuccess --> SubMenu
    DelCancel --> SubMenu

    S4 --> EditList[选择预设]
    EditList --> EditURL[编辑 URL]
    EditURL --> EditToken[编辑 Token]
    EditToken --> EditSuccess[已更新]
    EditSuccess --> SubMenu

    S0 --> MainMenu

    P4 --> ShowConfig[显示当前配置]
    ShowConfig --> MainMenu

    P5 --> OpenEditor[打开编辑器]
    OpenEditor --> MainMenu

    P6 --> Exit[退出程序]

    style Start fill:#e1f5ff
    style MainMenu fill:#fff4e1
    style Success fill:#c8e6c9
    style Exit fill:#ffcdd2
```

## 模块设计

### 1. 类型定义 (types.ts)

```typescript
// Claude 配置
interface ClaudeConfig {
  env: {
    ANTHROPIC_BASE_URL?: string;
    ANTHROPIC_AUTH_TOKEN?: string;
  };
}

// 预设配置
interface Preset {
  name: string;
  url: string;
  token?: string;
}

// 预设文件格式
interface PresetsFile {
  presets: Preset[];
}
```

### 2. 配置管理 (config/manager.ts)

**职责**:

- 读取 `~/.claude/settings.json`
- 更新配置项
- 获取当前配置
- Token 脱敏显示

**主要方法**:

- `readConfig()`: 读取配置文件
- `updateConfig(url, token)`: 更新配置
- `getCurrentConfig()`: 获取当前配置
- `maskToken(token)`: Token 脱敏

### 3. 预设管理 (presets/manager.ts)

**职责**:

- 读取/保存预设 JSON 文件
- CRUD 操作（增删改查）
- 查找预设

**主要方法**:

- `loadPresets()`: 加载预设
- `savePresets(presets)`: 保存预设
- `addPreset(preset)`: 添加预设
- `deletePreset(name)`: 删除预设
- `updatePreset(name, preset)`: 更新预设
- `findPreset(name)`: 查找预设

### 4. UI 系统 (ui/)

#### menu.ts - 菜单系统

**职责**:

- 使用 inquirer 创建交互式菜单
- 处理用户选择
- 调用相应功能模块

**主要菜单**:

- 主菜单
- 预设选择菜单
- 预设管理子菜单

#### display.ts - 显示输出

**职责**:

- 使用 chalk 实现彩色输出
- 显示配置信息
- 显示预设列表
- 显示标题和分隔符

### 5. 主入口 (index.ts)

**职责**:

- 初始化各模块
- 启动主循环
- 错误处理

## 配置文件格式

### presets.json

```json
{
  "presets": [
    {
      "name": "智谱 AI (BigModel)",
      "url": "https://open.bigmodel.cn/api/anthropic",
      "token": "aab6c231db5d48518f5d7bacd21f5e48.jXkxrAN2PJLr3a9b"
    },
    {
      "name": "Anthropic 官方",
      "url": "https://api.anthropic.com"
    },
    {
      "name": "本地代理 (localhost)",
      "url": "http://localhost:8000"
    }
  ]
}
```

## 依赖包

```json
{
  "dependencies": {
    "inquirer": "^9.2.0",
    "chalk": "^5.3.0"
  },
  "devDependencies": {
    "@types/inquirer": "^9.0.0",
    "@types/node": "^20.0.0",
    "typescript": "^5.3.0",
    "ts-node": "^10.9.0"
  }
}
```

## npx 可执行性配置

在 `package.json` 中配置：

```json
{
  "name": "@your-scope/claude-cli",
  "version": "1.0.0",
  "bin": {
    "claude-cli": "./dist/index.js"
  },
  "files": ["dist", "presets.json"]
}
```

## 实现优势

### 相比 shell 脚本的优势

1. **跨平台兼容性**
   - Windows、macOS、Linux 统一运行
   - 无需依赖系统特定工具（如 jq）

2. **类型安全**
   - TypeScript 编译时类型检查
   - 减少运行时错误

3. **更好的可维护性**
   - 模块化设计
   - 清晰的代码结构
   - 易于测试

4. **更友好的交互**
   - inquirer 提供更好的用户体验
   - 支持自动补全、验证等

5. **易于分发**
   - 通过 npm/npx 直接使用
   - 无需手动安装脚本

6. **扩展性强**
   - 易于添加新功能
   - 可以集成更多 npm 生态工具

## 迁移计划

1. 创建 TypeScript 项目结构
2. 实现核心模块（配置管理、预设管理）
3. 实现 UI 系统
4. 迁移现有预设配置到 JSON 格式
5. 测试所有功能
6. 发布到 npm

## 使用方式

```bash
# 直接使用 npx 运行（无需安装）
npx @your-scope/claude-cli

# 全局安装后使用
npm install -g @your-scope/claude-cli
claude-cli
```

## 注意事项

1. 保持与原 shell 脚本相同的功能
2. 确保配置文件路径兼容
3. 处理文件不存在等边界情况
4. 提供清晰的错误提示
