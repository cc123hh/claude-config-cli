/**
 * Claude CLI 类型定义
 */

/**
 * Claude 配置接口
 */
export interface ClaudeConfig {
  env: {
    ANTHROPIC_BASE_URL?: string;
    ANTHROPIC_AUTH_TOKEN?: string;
  };
}

/**
 * 预设配置接口
 */
export interface Preset {
  name: string;
  url: string;
  token?: string;
}

/**
 * 预设文件格式
 */
export interface PresetsFile {
  presets: Preset[];
}

/**
 * 配置信息
 */
export interface ConfigInfo {
  url?: string;
  token?: string;
}

/**
 * 预设信息
 */
export interface PresetInfo {
  name: string;
  url: string;
  token?: string;
}
