#!/usr/bin/env node

/**
 * Claude API 配置管理工具
 * Node.js/TypeScript 版本
 */

import { spawn } from "child_process";
import inquirer from "inquirer";
import chalk from "chalk";

import { ClaudeConfigManager, ConfigParseError } from "./config/manager.js";
import { PresetManager } from "./presets/manager.js";
import { ConfigInfo } from "./types.js";
import * as display from "./ui/display.js";
import * as menu from "./ui/menu.js";

/**
 * 等待用户按键继续（简写）
 */
async function waitForEnter(): Promise<void> {
  await menu.waitForContinue();
}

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

    // 如果配置不存在且使用了 --init 参数，直接初始化
    if (!configExists && process.argv.includes("--init")) {
      await this.handleInitialization();
      return;
    }

    // 如果配置不存在，提示用户初始化
    if (!configExists) {
      // 检查是否使用了 --init 参数
      if (process.argv.includes("--init")) {
        await this.handleInitialization();
        return;
      }

      // 提示用户是否进行初始化
      const shouldInitialize = await menu.showInitConfirmMenu();
      if (shouldInitialize) {
        await this.handleInitialization();
      } else {
        console.log("取消初始化，程序退出");
        process.exit(0);
      }
    }

    // 检查是否已完成初始化流程
    if (!(await this.configManager.hasCompletedOnboarding())) {
      console.error("错误: Claude Code 初始化未完成");
      console.error("请运行 'ccc --init' 或确保配置文件包含有效的初始化标记");
      process.exit(1);
    }
  }

  /**
   * 处理初始化流程
   */
  private async handleInitialization(): Promise<void> {
    console.clear();
    display.showHeader();
    console.log(chalk.yellow.bold("开始初始化 Claude Code 配置..."));
    console.log("");

    try {
      // 创建配置文件
      await this.configManager.initializeConfig();

      console.log(chalk.green("✓ 配置文件已创建"));
      console.log(`  - ${this.configManager.getConfigPath()}`);

      // 检查是否已有 presets.json，如果没有也创建一个空的
      const presetExists = await this.presetManager.loadPresets();
      if (presetExists.length === 0) {
        console.log(chalk.green("✓ 创建空的预设配置文件"));
        console.log(`  - ${this.presetManager.getPresetsPath()}`);
      }

      console.log("");
      console.log(chalk.green.bold("初始化完成！"));
      console.log("");
      console.log("现在您可以开始使用 CLI 工具了。");
      console.log("使用 'ccc' 命令进入交互式菜单。");
      console.log("");

      // 等待用户按键后继续
      await menu.waitForContinue();
    } catch (error) {
      console.error(chalk.red("初始化失败:"));
      console.error(error);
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
    display.showCurrentConfig(config.url, config.token, {
      haiku: config.haikuModel,
      sonnet: config.sonnetModel,
      opus: config.opusModel,
    });
  }

  /**
   * 渲染配置头部（用于菜单回调）
   */
  private renderConfigHeader(config: ConfigInfo): void {
    console.clear();
    display.showHeader();
    display.showCurrentConfig(config.url, config.token, {
      haiku: config.haikuModel,
      sonnet: config.sonnetModel,
      opus: config.opusModel,
    });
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

    let models: { haiku?: string; sonnet?: string; opus?: string } | undefined;

    // 检查预设中是否有有效的模型配置（至少有一个模型名称）
    const hasValidModels =
      selected.models &&
      (selected.models.haiku || selected.models.sonnet || selected.models.opus);

    if (hasValidModels) {
      // 预设中有模型配置，直接使用
      models = selected.models;
    } else {
      // 预设中没有模型配置，询问用户是否添加
      console.log();
      const { configModels } = await inquirer.prompt([
        {
          type: "confirm",
          name: "configModels",
          message: "预设未配置模型，是否为此预设配置模型?",
          default: false,
        },
      ]);

      if (configModels) {
        models = await menu.inputModels();
      } else {
        // 用户选择不添加，清除三个模型配置
        models = { haiku: "", sonnet: "", opus: "" };
      }
    }

    await this.configManager.updateConfig(selected.url, selected.token, models);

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

    await this.openEditor(presetsPath);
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

    await this.openEditor(configPath);
  }

  /**
   * 退出程序
   */
  private async exit(): Promise<void> {
    await this.showMainScreen();
    // 显示再见消息并退出
    display.showGoodbye();
    this.running = false;
    process.exit(0);
  }

  /**
   * 主循环
   */
  private async mainLoop(): Promise<void> {
    while (this.running) {
      // 获取当前配置
      const config = await this.configManager.getCurrentConfig();

      // 首次渲染头部
      this.renderConfigHeader(config);

      // 传递 renderHeader 函数，让菜单在切换时可以重新渲染
      const choice = await menu.showMainMenu(() => {
        this.renderConfigHeader(config);
      });

      switch (choice) {
        case "select_preset":
          await this.selectPreset();
          break;
        case "manage_presets":
          await this.managePresets();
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
   * 打开编辑器编辑文件
   */
  private async openEditor(filePath: string): Promise<void> {
    const editor = getDefaultEditor();
    const child = spawn(editor, [filePath], {
      stdio: "inherit",
      shell: true,
    });

    await new Promise<void>((resolve) => {
      child.on("close", () => {
        resolve();
      });
    });
  }

  /**
   * 处理配置文件解析错误，返回是否应该重试
   */
  private async handleConfigParseError(
    error: ConfigParseError,
  ): Promise<boolean> {
    console.clear();
    console.log(
      chalk.red("╔══════════════════════════════════════════════════════════╗"),
    );
    console.log(
      chalk.red("║              配置文件格式错误                            ║"),
    );
    console.log(
      chalk.red("╚══════════════════════════════════════════════════════════╝"),
    );
    console.log();
    console.log(chalk.yellow("错误信息:"), error.message);
    console.log(chalk.yellow("文件路径:"), error.configPath);
    console.log();
    console.log("请选择操作:");
    console.log("  1) 使用编辑器打开配置文件进行修复");
    console.log("  2) 退出程序，自行修复后重新运行");
    console.log();

    const { choice } = await inquirer.prompt([
      {
        type: "list",
        name: "choice",
        message: "请选择:",
        choices: [
          { name: "1) 打开编辑器修复", value: "edit" },
          { name: "2) 退出程序", value: "exit" },
        ],
      },
    ]);

    if (choice === "edit") {
      console.log(chalk.yellow("\n正在打开编辑器..."));
      await this.openEditor(error.configPath);
      console.log(chalk.green("\n编辑器已关闭，重新加载配置...\n"));
      return true; // 返回 true 表示应该重试
    }
    // 用户选择退出
    console.log(chalk.yellow("\n请手动修复配置文件后重新运行。"));
    console.log(chalk.gray(`文件路径: ${error.configPath}`));
    process.exit(1);
  }

  /**
   * 运行程序
   */
  async run(): Promise<void> {
    // 使用循环处理配置解析错误，避免递归调用
    while (true) {
      try {
        await this.checkDependencies();
        await this.mainLoop();
        break; // 正常退出
      } catch (error) {
        if (error instanceof ConfigParseError) {
          const shouldRetry = await this.handleConfigParseError(error);
          if (!shouldRetry) {
            return; // 用户选择退出
          }
          // 继续循环，重试运行
        } else {
          console.error("程序运行出错:", error);
          process.exit(1);
        }
      }
    }
  }
}

// 运行程序
const cli = new ClaudeCli();
cli.run();
