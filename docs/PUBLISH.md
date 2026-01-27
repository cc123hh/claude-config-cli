# 发布到 npm 指南

## 前置条件

1. 拥有 npm 账号（https://www.npmjs.com/signup）
2. 已启用 2FA（双因素认证）- npm 现在强制要求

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

### 2. 登录 npm（支持 2FA）

```bash
npm login
```

系统会提示：

- Username: 你的 npm 用户名
- Password: 你的 npm 密码
- Enter one-time password: 你的 2FA 验证码（从 Authenticator app 获取）

### 3. 发布包

#### 方式 A：交互式输入 2FA 验证码（推荐）

```bash
npm publish --access public
# 会提示输入 OTP 验证码
```

#### 方式 B：直接提供 2FA 验证码

```bash
npm publish --access public --otp 123456
```

⚠️ **注意**：Scoped 包（带 @ 的）默认是私有的，需要使用 `--access public` 参数。

### 4. 验证发布

```bash
# 查看包信息
npm view @cc123hh/claude-config-cli

# 测试安装
npm install -g @cc123hh/claude-config-cli

# 或使用 npx 直接运行
npx @cc123hh/claude-config-cli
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
# 输入 2FA 验证码
```

## 常见问题

### Q: 发布失败，提示需要 2FA？

**原因**：npm 现在强制要求所有账户启用 2FA 才能发布包。

**解决方案**：

1. 登录 npm 官网：https://www.npmjs.com
2. 点击右上角头像 → **Account** → **Two-Factor Authentication**
3. 按照提示启用 2FA（推荐使用 Authenticator app）
4. 启用后重新尝试发布

### Q: Classic Token 已撤销？

npm 已于 2024 年撤销所有 Classic Token。现在必须使用：

- **Web 登录** + **2FA 验证码**（推荐）
- 或 Granular Access Token（用于 CI/CD）

### Q: 包名已被占用？

使用 scoped 包名，如 `@your-username/claude-config-cli`

### Q: 发布失败，提示需要验证邮箱？

去 npm 官网验证邮箱后再试。

### Q: 如何撤销发布？

```bash
npm unpublish @cc123hh/claude-config-cli@1.0.0 --force
```

⚠️ 注意：npm 只允许撤销 72 小时内的版本。

## 发布后的使用方式

### 方式1：npx（无需安装）

```bash
npx @cc123hh/claude-config-cli
```

### 方式2：全局安装

```bash
npm install -g @cc123hh/claude-config-cli
claude-config-cli
```

### 方式3：本地安装

```bash
npm install @cc123hh/claude-config-cli
npx claude-config-cli
```

## 包信息

- **名称**: `@cc123hh/claude-config-cli`
- **版本**: `0.0.1`
- **入口**: `dist/index.js`
- **可执行命令**: `claude-config-cli`
- **依赖**: chalk, inquirer

## CI/CD 自动化发布（可选）

如果使用 GitHub Actions 自动发布，需要创建 Granular Access Token：

1. npm 官网 → Access Tokens → Generate New Token → **Granular Access Token**
2. 配置权限：
   - Packages and scopes: 选择你的包，权限 **Read and write**
   - 设置过期时间
3. 将 token 添加到 GitHub Secrets：`NPM_TOKEN`
4. 在 GitHub Actions 中使用：
   ```yaml
   - run: npm publish --access public
     env:
       NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
   ```

## 下一步

发布成功后，可以：

1. 在 README 中添加安装说明
2. 分享到社区
3. 设置 GitHub Actions 自动发布
