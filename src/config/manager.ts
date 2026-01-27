/**
 * Claude 配置管理模块
 * 负责读取和更新 ~/.claude/settings.json
 */

import fs from "fs/promises";
import path from "path";
import os from "os";
import { ClaudeConfig, ConfigInfo } from "../types.js";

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

  constructor(configPath?: string) {
    this.configPath =
      configPath || path.join(getHomeDir(), ".claude", "settings.json");
  }

  /**
   * 读取配置文件
   */
  async readConfig(): Promise<ClaudeConfig> {
    try {
      const content = await fs.readFile(this.configPath, "utf-8");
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
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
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
    if (url) {
      config.env.ANTHROPIC_BASE_URL = url;
    }
    if (token) {
      config.env.ANTHROPIC_AUTH_TOKEN = token;
    }
    if (models) {
      if (models.haiku !== undefined) {
        if (models.haiku) {
          config.env.ANTHROPIC_DEFAULT_HAIKU_MODEL = models.haiku;
        } else {
          delete config.env.ANTHROPIC_DEFAULT_HAIKU_MODEL;
        }
      }
      if (models.sonnet !== undefined) {
        if (models.sonnet) {
          config.env.ANTHROPIC_DEFAULT_SONNET_MODEL = models.sonnet;
        } else {
          delete config.env.ANTHROPIC_DEFAULT_SONNET_MODEL;
        }
      }
      if (models.opus !== undefined) {
        if (models.opus) {
          config.env.ANTHROPIC_DEFAULT_OPUS_MODEL = models.opus;
        } else {
          delete config.env.ANTHROPIC_DEFAULT_OPUS_MODEL;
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
      url: config.env.ANTHROPIC_BASE_URL,
      token: config.env.ANTHROPIC_AUTH_TOKEN,
      haikuModel: config.env.ANTHROPIC_DEFAULT_HAIKU_MODEL,
      sonnetModel: config.env.ANTHROPIC_DEFAULT_SONNET_MODEL,
      opusModel: config.env.ANTHROPIC_DEFAULT_OPUS_MODEL,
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
    try {
      await fs.access(this.configPath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 获取配置文件路径
   */
  getConfigPath(): string {
    return this.configPath;
  }
}
