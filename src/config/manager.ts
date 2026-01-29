/**
 * Claude 配置管理模块
 * 负责读取和更新 ~/.claude/settings.json
 */

import fs from "fs";
import fsSync from "fs/promises";
import path from "path";
import os from "os";
import { ClaudeConfig, ConfigInfo, ClaudeOnboardingConfig } from "../types.js";

/**
 * 配置文件解析错误
 */
export class ConfigParseError extends Error {
  constructor(
    message: string,
    public readonly configPath: string,
  ) {
    super(message);
    this.name = "ConfigParseError";
  }
}

/**
 * 获取用户主目录（跨平台）
 */
function getHomeDir(): string {
  return (
    process.env.HOME ||
    process.env.USERPROFILE ||
    (process.env.HOMEDRIVE && process.env.HOMEPATH
      ? process.env.HOMEDRIVE + process.env.HOMEPATH
      : "") ||
    os.homedir() ||
    ""
  );
}

/**
 * Claude 配置管理器
 */
export class ClaudeConfigManager {
  private configPath: string;
  private readonly settingsPaths = [
    path.join(getHomeDir(), ".claude", "settings.json"),
    path.join(getHomeDir(), ".claude.json"),
  ];

  constructor(configPath?: string) {
    this.configPath = configPath || this.findConfigPath();
  }

  /**
   * 读取配置文件
   */
  async readConfig(): Promise<ClaudeConfig> {
    try {
      const content = await fsSync.readFile(this.configPath, "utf-8");
      return JSON.parse(content);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        return { env: {} };
      }
      // JSON 解析错误
      if (error instanceof SyntaxError) {
        throw new ConfigParseError(
          `配置文件格式错误: ${error.message}`,
          this.configPath,
        );
      }
      throw new Error(`读取配置文件失败: ${error}`);
    }
  }

  /**
   * 写入配置文件
   */
  async writeConfig(config: ClaudeConfig): Promise<void> {
    const dir = path.dirname(this.configPath);
    await fsSync.mkdir(dir, { recursive: true });
    await fsSync.writeFile(
      this.configPath,
      JSON.stringify(config, null, 2),
      "utf-8",
    );
  }

  /**
   * 更新配置
   */
  async updateConfig(
    url?: string,
    token?: string,
    models?: {
      haiku?: string;
      sonnet?: string;
      opus?: string;
    },
  ): Promise<void> {
    const config = await this.readConfig();
    // 确保 config.env 存在
    if (!config.env) {
      config.env = {};
    }
    if (url) {
      config.env.ANTHROPIC_BASE_URL = url;
    }
    if (token) {
      config.env.ANTHROPIC_AUTH_TOKEN = token;
    }
    if (models) {
      // 模型配置映射：模型字段名 -> 环境变量名
      const modelConfigMap: Record<
        string,
        keyof typeof config.env
      > = {
        haiku: "ANTHROPIC_DEFAULT_HAIKU_MODEL",
        sonnet: "ANTHROPIC_DEFAULT_SONNET_MODEL",
        opus: "ANTHROPIC_DEFAULT_OPUS_MODEL",
      };

      // 统一处理三个模型的配置
      for (const [modelKey, envKey] of Object.entries(modelConfigMap)) {
        const value = models[modelKey as keyof typeof models];
        if (value !== undefined) {
          if (value) {
            config.env[envKey] = value;
          } else {
            delete config.env[envKey];
          }
        }
      }
    }
    await this.writeConfig(config);
  }

  /**
   * 获取当前配置
   */
  async getCurrentConfig(): Promise<ConfigInfo> {
    const config = await this.readConfig();
    return {
      url: config.env?.ANTHROPIC_BASE_URL,
      token: config.env?.ANTHROPIC_AUTH_TOKEN,
      haikuModel: config.env?.ANTHROPIC_DEFAULT_HAIKU_MODEL,
      sonnetModel: config.env?.ANTHROPIC_DEFAULT_SONNET_MODEL,
      opusModel: config.env?.ANTHROPIC_DEFAULT_OPUS_MODEL,
    };
  }

  /**
   * Token 脱敏处理
   * 例如: aab6c231...jXkxrAN
   */
  static maskToken(token: string): string {
    if (!token || token.length <= 12) {
      return "****";
    }
    return `${token.slice(0, 8)}...${token.slice(-4)}`;
  }

  /**
   * 检查配置文件是否存在
   */
  async exists(): Promise<boolean> {
    // 优先检查 settings.json
    const settingsPath = path.join(getHomeDir(), ".claude", "settings.json");
    try {
      await fsSync.access(settingsPath);
      return true;
    } catch {
      // settings.json 不存在，检查 .claude.json
      try {
        await fsSync.access(this.configPath);
        // 如果是 .claude.json，需要检查是否包含我们的配置结构
        if (this.configPath.includes(".claude.json")) {
          const content = await fsSync.readFile(this.configPath, "utf-8");
          const config = JSON.parse(content);
          return config.env !== undefined || config.hasCompletedOnboarding === true;
        }
        return true;
      } catch {
        return false;
      }
    }
  }

  /**
   * 按优先级查找配置文件
   */
  private findConfigPath(): string {
    // 返回第一个存在的文件路径
    for (const path of this.settingsPaths) {
      try {
        fs.accessSync(path);
        return path;
      } catch {
        // 文件不存在，继续查找
      }
    }
    // 如果都不存在，返回首选路径
    return this.settingsPaths[0];
  }

  /**
   * 初始化配置文件
   */
  async initializeConfig(): Promise<void> {
    const claudeDir = path.join(getHomeDir(), ".claude");

    // 创建 .claude 目录
    await fsSync.mkdir(claudeDir, { recursive: true });

    // 临时设置配置路径为 settings.json
    const settingsPath = path.join(getHomeDir(), ".claude", "settings.json");
    this.configPath = settingsPath;

    // 创建空的 settings.json
    const emptyConfig: ClaudeConfig = { env: {} };
    await this.writeConfig(emptyConfig);

    // 创建兼容性标记文件 ~/.claude.json
    const onboardingConfig: ClaudeOnboardingConfig = {
      hasCompletedOnboarding: true,
    };
    const onboardingPath = path.join(getHomeDir(), ".claude.json");
    await fsSync.writeFile(
      onboardingPath,
      JSON.stringify(onboardingConfig, null, 2),
      "utf-8"
    );

    // 确保最终配置路径为 settings.json
    this.configPath = settingsPath;
  }

  /**
   * 检查是否已经完成初始化
   */
  async hasCompletedOnboarding(): Promise<boolean> {
    // 读取当前配置文件
    try {
      const content = await fsSync.readFile(this.configPath, "utf-8");
      const config = JSON.parse(content);

      // 如果是 settings.json，认为初始化完成
      if (this.configPath.includes("settings.json")) {
        return true;
      }

      // 如果是 .claude.json，检查是否有我们的 onboarding 标记
      if (this.configPath.includes(".claude.json")) {
        return config.hasCompletedOnboarding === true;
      }
    } catch {
      return false;
    }

    // 默认返回 false
    return false;
  }

  /**
   * 获取配置文件路径
   */
  getConfigPath(): string {
    return this.configPath;
  }

  /**
   * 获取所有配置文件路径（用于调试）
   */
  getSettingsPaths(): string[] {
    return this.settingsPaths;
  }
}
