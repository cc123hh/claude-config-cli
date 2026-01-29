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
    ANTHROPIC_DEFAULT_HAIKU_MODEL?: string;
    ANTHROPIC_DEFAULT_SONNET_MODEL?: string;
    ANTHROPIC_DEFAULT_OPUS_MODEL?: string;
  };
}

/**
 * 预设配置接口
 */
export interface Preset {
  name: string;
  url: string;
  token?: string;
  models?: {
    haiku?: string;
    sonnet?: string;
    opus?: string;
  };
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
  haikuModel?: string;
  sonnetModel?: string;
  opusModel?: string;
}

/**
 * 初始化配置接口
 */
export interface ClaudeOnboardingConfig {
  hasCompletedOnboarding: boolean;
}

/**
 * 带初始化标记的配置接口（向后兼容）
 */
export interface ClaudeConfigWithOnboarding extends ClaudeConfig {
  hasCompletedOnboarding?: boolean;
}

/**
 * 预设信息
 */
export interface PresetInfo {
  name: string;
  url: string;
  token?: string;
  models?: {
    haiku?: string;
    sonnet?: string;
    opus?: string;
  };
}
