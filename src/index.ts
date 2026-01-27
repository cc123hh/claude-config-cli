#!/usr/bin/env node

/**
 * Claude API 配置管理工具
 * Node.js/TypeScript 版本
 */

import { spawn } from "child_process";
import { ClaudeConfigManager } from "./config/manager.js";
import { PresetManager } from "./presets/manager.js";
import * as display from "./ui/display.js";
import * as menu from "./ui/menu.js";

/**
 * 获取默认编辑器（跨平台）
 */
function getDefaultEditor(): string {
  // Windows
  if (process.platform === "win32") {
    return process.env.EDITOR || "notepad";
  }
  // macOS/Linux
  return process.env.EDITOR || "vi";
}

/**
 * 主程序类
 */
class ClaudeCli {
  private configManager: ClaudeConfigManager;
  private presetManager: PresetManager;
  private running = true;

  constructor() {
    this.configManager = new ClaudeConfigManager();
    this.presetManager = new PresetManager();
  }

  /**
   * 检查依赖
   */
  private async checkDependencies(): Promise<void> {
    const configExists = await this.configManager.exists();
    if (!configExists) {
      console.error("错误: Claude Code 配置文件不存在");
      console.error("请确保 Claude Code 已正确安装并初始化");
      process.exit(1);
    }
  }

  /**
   * 显示主界面
   */
  private async showMainScreen(): Promise<void> {
    console.clear();
    display.showHeader();
    const config = await this.configManager.getCurrentConfig();
    display.showCurrentConfig(config.url, config.token);
  }

  /**
   * 从预设选择配置
   */
  private async selectPreset(): Promise<void> {
    const presets = await this.presetManager.getAllPresets();
    const selected = await menu.selectPreset(presets);

    if (!selected) return;

    await this.showMainScreen();
    display.showApplyConfig(selected.name, selected.url, selected.token);

    await this.configManager.updateConfig(selected.url, selected.token);
    display.showSuccess("配置已更新!");
    await menu.pressEnterToContinue();
  }

  /**
   * 手动输入配置
   */
  private async manualInput(): Promise<void> {
    await this.showMainScreen();
    display.showManualInput();

    const result = await menu.inputConfig();
    if (!result) return;

    await this.showMainScreen();
    await this.configManager.updateConfig(result.url, result.token);
    display.showSuccess("配置已更新!");
    await menu.pressEnterToContinue();
  }

  /**
   * 管理预设
   */
  private async managePresets(): Promise<void> {
    while (true) {
      await this.showMainScreen();
      const choice = await menu.showPresetManageMenu();

      switch (choice) {
        case "list":
          await this.listAllPresets();
          break;
        case "add":
          await this.addPreset();
          break;
        case "delete":
          await this.deletePreset();
          break;
        case "edit":
          await this.editPreset();
          break;
        case "open_editor":
          await this.openPresetsInEditor();
          break;
        case "back":
          return;
      }
    }
  }

  /**
   * 列出所有预设
   */
  private async listAllPresets(): Promise<void> {
    await this.showMainScreen();
    const presets = await this.presetManager.listPresets();
    display.showAllPresets(presets);
    await menu.pressEnterToContinue();
  }

  /**
   * 添加预设
   */
  private async addPreset(): Promise<void> {
    await this.showMainScreen();
    const newPreset = await menu.addPreset();

    if (!newPreset) return;

    try {
      await this.presetManager.addPreset(newPreset);
      display.showSuccess("预设已添加!");
    } catch (error) {
      display.showError((error as Error).message);
    }
    await menu.pressEnterToContinue();
  }

  /**
   * 删除预设
   */
  private async deletePreset(): Promise<void> {
    const presets = await this.presetManager.getAllPresets();
    const selected = await menu.deletePreset(presets);

    if (!selected) return;

    try {
      await this.presetManager.deletePreset(selected.name);
      display.showSuccess("已删除");
    } catch (error) {
      display.showError((error as Error).message);
    }
    await menu.pressEnterToContinue();
  }

  /**
   * 编辑预设
   */
  private async editPreset(): Promise<void> {
    const presets = await this.presetManager.getAllPresets();
    const result = await menu.editPreset(presets);

    if (!result) return;

    try {
      await this.presetManager.updatePreset(
        result.original.name,
        result.updated,
      );
      display.showSuccess("预设已更新");
    } catch (error) {
      display.showError((error as Error).message);
    }
    await menu.pressEnterToContinue();
  }

  /**
   * 查看当前配置
   */
  private async viewConfig(): Promise<void> {
    await this.showMainScreen();
    const config = await this.configManager.getCurrentConfig();
    console.log("完整配置信息:");
    console.log(chalk.yellow(`URL:   ${config.url || "(未设置)"}`));
    if (config.token) {
      console.log(chalk.yellow(`Token: ${display.maskToken(config.token)}`));
    } else {
      console.log(chalk.red("Token: (未设置)"));
    }
    console.log("");
    await menu.pressEnterToContinue();
  }

  /**
   * 用编辑器打开预设配置文件
   */
  private async openPresetsInEditor(): Promise<void> {
    await this.showMainScreen();
    const presetsPath = this.presetManager.getPresetsPath();

    // 确保文件存在
    await this.presetManager.loadPresets();

    console.log(chalk.yellow("即将用编辑器打开预设配置文件..."));
    console.log(`文件路径: ${presetsPath}`);
    console.log("");
    await menu.pressEnterToContinue();

    const editor = getDefaultEditor();
    const child = spawn(editor, [presetsPath], {
      stdio: "inherit",
      shell: true,
    });

    return new Promise((resolve) => {
      child.on("close", () => {
        resolve();
      });
    });
  }

  /**
   * 编辑配置文件
   */
  private async editConfig(): Promise<void> {
    await this.showMainScreen();
    console.log(chalk.yellow("即将打开配置文件..."));
    const configPath = this.configManager.getConfigPath();
    console.log(`配置文件路径: ${configPath}`);
    console.log("");
    await menu.pressEnterToContinue();

    const editor = getDefaultEditor();
    const child = spawn(editor, [configPath], {
      stdio: "inherit",
      shell: true,
    });

    return new Promise((resolve) => {
      child.on("close", () => {
        resolve();
      });
    });
  }

  /**
   * 退出程序
   */
  private async exit(): Promise<void> {
    await this.showMainScreen();
    console.log("[refresh] sourcing ~/.zshrc");
    // 显示再见消息并退出
    display.showGoodbye();
    this.running = false;
    process.exit(0);
  }

  /**
   * 获取标题和配置区域行数
   */
  private getHeaderLines(): number {
    // showHeader: 4行 (3行边框+空行) + showCurrentConfig: 7行 = 11行
    return 11;
  }

  /**
   * 主循环
   */
  private async mainLoop(): Promise<void> {
    while (this.running) {
      console.clear();
      display.showHeader();
      const config = await this.configManager.getCurrentConfig();
      display.showCurrentConfig(config.url, config.token);

      const choice = await menu.showMainMenu(this.getHeaderLines());

      switch (choice) {
        case "select_preset":
          await this.selectPreset();
          break;
        case "manual_input":
          await this.manualInput();
          break;
        case "manage_presets":
          await this.managePresets();
          break;
        case "view_config":
          await this.viewConfig();
          break;
        case "edit_config":
          await this.editConfig();
          break;
        case "exit":
          await this.exit();
          return;
      }
    }
  }

  /**
   * 运行程序
   */
  async run(): Promise<void> {
    try {
      await this.checkDependencies();
      await this.mainLoop();
    } catch (error) {
      console.error("程序运行出错:", error);
      process.exit(1);
    }
  }
}

// 导入 chalk 用于主程序
import chalk from "chalk";

// 运行程序
const cli = new ClaudeCli();
cli.run();
