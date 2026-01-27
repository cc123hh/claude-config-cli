# 发布到 npm 指南

## 前置条件

1. 拥有 npm 账号（https://www.npmjs.com/signup）
2. 已登录 npm CLI

## 发布步骤

### 1. 确保代码完整

```bash
# 检查是否有未提交的修改
git status

# 编译项目
npm run build

# 确保 dist 目录存在
ls -la dist/
```

### 2. 登录 npm

```bash
npm login
```

输入用户名、密码和邮箱（会收到 OTP 验证码）。

### 3. 检查包名是否可用

当前包名：`@cc123hh/claude-code-config-cli`

如果你想使用不带 scope 的名字，需要先检查是否可用：

```bash
npm view claude-cli  # 如果报错说明可用
```

### 4. 发布包

```bash
# 发布到 npm
npm publish --access public
```

⚠️ **注意**：Scoped 包（带 @ 的）默认是私有的，需要使用 `--access public` 参数。

### 5. 验证发布

```bash
# 查看包信息
npm view @cc123hh/claude-code-config-cli

# 测试安装
npm install -g @cc123hh/claude-code-config-cli

# 或使用 npx 直接运行
npx @cc123hh/claude-code-config-cli
```

## 更新版本

### 1. 更新版本号

```bash
# 自动更新 patch 版本 (1.0.0 -> 1.0.1)
npm version patch

# 或手动更新 minor 版本 (1.0.0 -> 1.1.0)
npm version minor

# 或手动更新 major 版本 (1.0.0 -> 2.0.0)
npm version major
```

### 2. 重新发布

```bash
npm publish --access public
```

## 常见问题

### Q: 包名已被占用？

使用 scoped 包名，如 `@your-username/claude-cli`

### Q: 发布失败，提示需要验证邮箱？

去 npm 官网验证邮箱后再试。

### Q: 如何撤销发布？

```bash
npm unpublish @cc123hh/claude-code-config-cli@1.0.0 --force
```

⚠️ 注意：npm 只允许撤销 72 小时内的版本。

## 发布后的使用方式

### 方式1：npx（无需安装）

```bash
npx @cc123hh/claude-code-config-cli
```

### 方式2：全局安装

```bash
npm install -g @cc123hh/claude-code-config-cli
claude-cli
```

### 方式3：本地安装

```bash
npm install @cc123hh/claude-code-config-cli
npx claude-cli
```

## 包信息

- **名称**: `@cc123hh/claude-code-config-cli`
- **版本**: `1.0.0`
- **入口**: `dist/index.js`
- **可执行命令**: `claude-cli`
- **依赖**: chalk, inquirer

## 下一步

发布成功后，可以：

1. 在 README 中添加安装说明
2. 分享到社区
3. 设置 GitHub Actions 自动发布
