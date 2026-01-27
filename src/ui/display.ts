/**
 * UI 显示模块
 * 使用 chalk 实现彩色终端输出
 */

import chalk from "chalk";
import { ClaudeConfigManager } from "../config/manager.js";

// 重新导出 maskToken 以便使用
export const maskToken = ClaudeConfigManager.maskToken;

/**
 * 显示标题
 */
export function showHeader(): void {
  console.log(chalk.cyan.bold("╔════════════════════════════════════════╗"));
  console.log(chalk.cyan.bold("║    Claude API 配置管理工具               ║"));
  console.log(chalk.cyan.bold("╚════════════════════════════════════════╝"));
  console.log("");
}

/**
 * 显示分隔线
 */
export function showDivider(): void {
  console.log(chalk.gray("┌────────────────────────────────────────────┐"));
}

/**
 * 显示当前配置
 */
export function showCurrentConfig(
  url?: string,
  token?: string,
  models?: {
    haiku?: string;
    sonnet?: string;
    opus?: string;
  },
): void {
  console.log(chalk.blue.bold("当前配置:"));
  showDivider();

  if (url) {
    console.log(chalk.yellow(`URL:     ${url}`));
  } else {
    console.log(chalk.red("URL:     未设置"));
  }

  if (token) {
    const masked = maskToken(token);
    console.log(chalk.yellow(`Token:   ${masked}`));
  } else {
    console.log(chalk.red("Token:   未设置"));
  }

  if (models) {
    console.log(chalk.gray("├────────────────────────────────────────────┤"));
    console.log(chalk.blue.bold("模型配置:"));
    if (models.haiku) {
      console.log(chalk.yellow(`Haiku:   ${models.haiku}`));
    } else {
      console.log(chalk.red("Haiku:   未设置"));
    }
    if (models.sonnet) {
      console.log(chalk.yellow(`Sonnet:  ${models.sonnet}`));
    } else {
      console.log(chalk.red("Sonnet:  未设置"));
    }
    if (models.opus) {
      console.log(chalk.yellow(`Opus:    ${models.opus}`));
    } else {
      console.log(chalk.red("Opus:    未设置"));
    }
  }

  console.log(chalk.gray("└────────────────────────────────────────────┘"));
  console.log("");
}

/**
 * 显示所有预设详情
 */
export function showAllPresets(
  presets: Array<{
    name: string;
    url: string;
    token?: string;
    models?: { haiku?: string; sonnet?: string; opus?: string };
  }>,
): void {
  console.log(chalk.bold("所有预设配置:"));
  console.log("");
  console.log(
    chalk.gray("┌──────────────────────────────────────────────────────────┐"),
  );

  if (presets.length === 0) {
    console.log(
      chalk.red(
        "│ 暂无预设配置                                               │",
      ),
    );
  } else {
    presets.forEach((preset) => {
      console.log(chalk.yellow(`│ ${preset.name}`));
      console.log(chalk.gray(`│   URL:   ${preset.url}`));
      if (preset.token) {
        console.log(chalk.gray(`│   Token: ${maskToken(preset.token)}`));
      } else {
        console.log(chalk.red(`│   Token: (未设置)`));
      }
      // 显示模型配置
      if (preset.models) {
        console.log(chalk.gray("│   模型:"));
        console.log(
          chalk.gray(
            `│     Haiku:  ${preset.models.haiku || chalk.red("(未设置)")}`,
          ),
        );
        console.log(
          chalk.gray(
            `│     Sonnet: ${preset.models.sonnet || chalk.red("(未设置)")}`,
          ),
        );
        console.log(
          chalk.gray(
            `│     Opus:   ${preset.models.opus || chalk.red("(未设置)")}`,
          ),
        );
      }
      console.log(chalk.gray("│"));
    });
  }

  console.log(
    chalk.gray("└──────────────────────────────────────────────────────────┘"),
  );
  console.log("");
}

/**
 * 显示成功消息
 */
export function showSuccess(message: string): void {
  console.log(chalk.green(`✓ ${message}`));
  console.log("");
}

/**
 * 显示错误消息
 */
export function showError(message: string): void {
  console.log(chalk.red(`错误: ${message}`));
  console.log("");
}

/**
 * 显示警告消息
 */
export function showWarning(message: string): void {
  console.log(chalk.yellow(`警告: ${message}`));
  console.log("");
}

/**
 * 显示分隔线
 */
export function showSection(title: string): void {
  console.log("");
  console.log(chalk.cyan.bold(`─ ${title} ─`));
  console.log("");
}

/**
 * 显示应用配置信息
 */
export function showApplyConfig(
  name: string,
  url: string,
  token?: string,
): void {
  console.log(chalk.green("正在应用配置..."));
  console.log("");
  console.log(chalk.yellow(`预设名称: ${name}`));
  console.log(chalk.yellow(`URL:      ${url}`));
  if (token) {
    console.log(chalk.yellow(`Token:    ${maskToken(token)}`));
  }
  console.log("");
}

/**
 * 显示再见信息
 */
export function showGoodbye(): void {
  console.log("");
  console.log(chalk.green("再见! 👋"));
  console.log("");
}
