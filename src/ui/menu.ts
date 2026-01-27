/**
 * UI 交互菜单模块
 * 使用 inquirer 实现交互式菜单
 */

import inquirer from "inquirer";
import { Preset } from "../types.js";
import * as display from "./display.js";
import readline from "readline";
import { emitKeypressEvents } from "readline";
import chalk from "chalk";

/**
 * 主菜单选项
 */
export type MainMenuChoice =
  | "select_preset"
  | "manual_input"
  | "manage_presets"
  | "view_config"
  | "edit_config"
  | "exit";

/**
 * 预设管理子菜单选项
 */
export type PresetManageChoice = "list" | "add" | "delete" | "edit" | "open_editor" | "back";

/**
 * 底部提示信息
 */
const FOOTER_HINT = "  ↑↓ 切换  |  Enter 确认  |  q 退出";
const FOOTER_HINT_BACK = "  ↑↓ 切换  |  Enter 确认  |  q 返回";

/**
 * 自定义列表提示，支持 q 键退出
 */
class ListPromptWithQuit {
  private rl: readline.Interface;
  private selectedIndex = 0;
  private choices: { name: string; value: string }[];
  private message: string;
  private hint: string;
  private resolve!: (value: string) => void;
  private headerLines: number;

  constructor(
    message: string,
    choices: { name: string; value: string }[],
    hint: string,
    headerLines: number = 0
  ) {
    this.message = message;
    this.choices = choices;
    this.hint = hint;
    this.headerLines = headerLines;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    // Enable keypress events
    emitKeypressEvents(process.stdin);
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(true);
    }
  }

  async run(): Promise<string> {
    return new Promise((resolve) => {
      this.resolve = resolve;
      this.render();

      process.stdin.on("keypress", this.onKeypress.bind(this));
    });
  }

  private render(): void {
    // 移动光标到菜单开始位置（保留标题和配置区域）
    if (this.headerLines > 0) {
      process.stdout.write(`\x1b[${this.headerLines};1H`);
    }
    // 清除从当前位置到屏幕底部的内容
    process.stdout.write("\x1b[J");

    console.log(chalk.bold(this.message));
    console.log();

    this.choices.forEach((choice, index) => {
      if (index === this.selectedIndex) {
        // 选中项使用绿色高亮
        console.log(chalk.green("> " + choice.name));
      } else {
        console.log("  " + choice.name);
      }
    });

    console.log();
    console.log(chalk.gray(this.hint));
  }

  private onKeypress(_str: string, key: { name?: string; sequence?: string; ctrl?: boolean }) {
    if (key.name === "q" || key.sequence === "q") {
      this.cleanup();
      this.resolve("exit");
      return;
    }

    if (key.name === "up") {
      this.selectedIndex =
        this.selectedIndex > 0
          ? this.selectedIndex - 1
          : this.choices.length - 1;
      this.render();
    } else if (key.name === "down") {
      this.selectedIndex =
        this.selectedIndex < this.choices.length - 1
          ? this.selectedIndex + 1
          : 0;
      this.render();
    } else if (key.name === "return") {
      this.cleanup();
      this.resolve(this.choices[this.selectedIndex].value);
    } else if (key.name === "c" && key.ctrl) {
      this.cleanup();
      process.exit(0);
    }
  }

  private cleanup(): void {
    process.stdin.removeListener("keypress", this.onKeypress.bind(this));
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }
    this.rl.close();
  }
}

/**
 * 显示主菜单并获取选择（支持 q 键退出）
 */
export async function showMainMenu(headerLines: number = 0): Promise<MainMenuChoice> {
  const prompt = new ListPromptWithQuit(
    "请选择操作:",
    [
      { name: "1) 从预设配置选择", value: "select_preset" },
      { name: "2) 手动输入配置", value: "manual_input" },
      { name: "3) 管理预设配置", value: "manage_presets" },
      { name: "4) 查看当前配置", value: "view_config" },
      { name: "5) 编辑配置文件", value: "edit_config" },
    ],
    FOOTER_HINT,
    headerLines
  );

  return (await prompt.run()) as MainMenuChoice;
}

/**
 * 显示预设选择菜单（支持 q 键返回）
 */
export async function selectPreset(presets: Preset[]): Promise<Preset | null> {
  if (presets.length === 0) {
    display.showWarning("暂无预设配置");
    await waitForContinue();
    return null;
  }

  const choices = presets.map((preset, index) => ({
    name: `${index + 1}) ${preset.name}`,
    value: JSON.stringify(preset),
  }));

  const prompt = new ListPromptWithQuit(
    "选择预设配置:",
    choices,
    FOOTER_HINT_BACK
  );

  const result = await prompt.run();
  if (result === "exit") {
    return null;
  }
  return JSON.parse(result) as Preset;
}

/**
 * 显示预设管理子菜单（支持 q 键返回）
 */
export async function showPresetManageMenu(): Promise<PresetManageChoice> {
  const prompt = new ListPromptWithQuit(
    "管理预设配置:",
    [
      { name: "1) 列出所有预设", value: "list" },
      { name: "2) 添加新预设", value: "add" },
      { name: "3) 删除预设", value: "delete" },
      { name: "4) 编辑预设", value: "edit" },
      { name: "5) 用编辑器打开配置文件", value: "open_editor" },
    ],
    FOOTER_HINT_BACK
  );

  const result = await prompt.run();
  // q 键映射为 back
  return (result === "exit" ? "back" : result) as PresetManageChoice;
}

/**
 * 手动输入配置
 */
export async function inputConfig(): Promise<{
  url: string;
  token: string;
} | null> {
  const { url } = await inquirer.prompt([
    {
      type: "input",
      name: "url",
      message: "请输入 Base URL:",
      validate: (input: string) => {
        if (!input.trim()) {
          return "URL 不能为空";
        }
        return true;
      },
    },
  ]);

  const { token } = await inquirer.prompt([
    {
      type: "input",
      name: "token",
      message: "请输入 API Token:",
      validate: (input: string) => {
        if (!input.trim()) {
          return "Token 不能为空";
        }
        return true;
      },
    },
  ]);

  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: `确认应用以下配置?\nURL: ${url}\nToken: ${display.maskToken(token)}`,
      default: false,
    },
  ]);

  if (!confirm) {
    display.showWarning("已取消");
    return null;
  }

  return { url: url.trim(), token: token.trim() };
}

/**
 * 添加新预设
 */
export async function addPreset(): Promise<Preset | null> {
  const { name } = await inquirer.prompt([
    {
      type: "input",
      name: "name",
      message: "预设名称:",
      validate: (input: string) => {
        if (!input.trim()) {
          return "名称不能为空";
        }
        return true;
      },
    },
  ]);

  const { url } = await inquirer.prompt([
    {
      type: "input",
      name: "url",
      message: "Base URL:",
      validate: (input: string) => {
        if (!input.trim()) {
          return "URL 不能为空";
        }
        return true;
      },
    },
  ]);

  const { token } = await inquirer.prompt([
    {
      type: "input",
      name: "token",
      message: "API Token (可选，直接回车跳过):",
    },
  ]);

  return {
    name: name.trim(),
    url: url.trim(),
    token: token.trim() || undefined,
  };
}

/**
 * 删除预设（支持 q 键返回）
 */
export async function deletePreset(presets: Preset[]): Promise<Preset | null> {
  if (presets.length === 0) {
    display.showWarning("暂无预设配置");
    await waitForContinue();
    return null;
  }

  const choices = presets.map((preset, index) => ({
    name: `${index + 1}) ${preset.name}`,
    value: JSON.stringify(preset),
  }));

  const prompt = new ListPromptWithQuit(
    "选择要删除的预设:",
    choices,
    FOOTER_HINT_BACK
  );

  const result = await prompt.run();
  if (result === "exit") {
    return null;
  }

  const selected = JSON.parse(result) as Preset;

  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: `确认删除预设 "${selected.name}"?`,
      default: false,
    },
  ]);

  if (!confirm) {
    display.showWarning("已取消");
    return null;
  }

  return selected;
}

/**
 * 编辑预设（支持 q 键返回）
 */
export async function editPreset(
  presets: Preset[],
): Promise<{ original: Preset; updated: Preset } | null> {
  if (presets.length === 0) {
    display.showWarning("暂无预设配置");
    await waitForContinue();
    return null;
  }

  const choices = presets.map((preset, index) => ({
    name: `${index + 1}) ${preset.name}`,
    value: JSON.stringify(preset),
  }));

  const prompt = new ListPromptWithQuit(
    "选择要编辑的预设:",
    choices,
    FOOTER_HINT_BACK
  );

  const result = await prompt.run();
  if (result === "exit") {
    return null;
  }

  const selected = JSON.parse(result) as Preset;

  const { url } = await inquirer.prompt([
    {
      type: "input",
      name: "url",
      message: "新 URL (留空保持原值):",
      default: selected.url,
    },
  ]);

  const { token } = await inquirer.prompt([
    {
      type: "input",
      name: "token",
      message: "新 Token (留空保持原值):",
      default: selected.token || "",
    },
  ]);

  return {
    original: selected,
    updated: {
      name: selected.name,
      url: url.trim(),
      token: token.trim() || undefined,
    },
  };
}

/**
 * 等待用户按键继续
 */
export async function waitForContinue(): Promise<void> {
  await inquirer.prompt([
    {
      type: "input",
      name: "continue",
      message: "按回车键继续...",
    },
  ]);
}

/**
 * 等待用户按键继续（简写）
 */
export async function pressEnterToContinue(): Promise<void> {
  await waitForContinue();
}
