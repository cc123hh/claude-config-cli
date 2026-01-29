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
  | "manage_presets"
  | "edit_config"
  | "exit";

/**
 * 预设管理子菜单选项
 */
export type PresetManageChoice =
  | "list"
  | "add"
  | "delete"
  | "edit"
  | "open_editor"
  | "back";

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
  private renderHeader: (() => void) | null;
  private boundOnKeypress: (
    _str: string,
    key: { name?: string; sequence?: string; ctrl?: boolean },
  ) => void;

  constructor(
    message: string,
    choices: { name: string; value: string }[],
    hint: string,
    renderHeader: (() => void) | null = null,
  ) {
    this.message = message;
    this.choices = choices;
    this.hint = hint;
    this.renderHeader = renderHeader;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    // 预先绑定 onKeypress 方法，确保添加和移除时使用同一个函数引用
    this.boundOnKeypress = this.onKeypress.bind(this);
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

      process.stdin.on("keypress", this.boundOnKeypress);
    });
  }

  private render(): void {
    // 清屏并重新渲染整个界面
    console.clear();

    // 渲染标题和配置（如果有）
    if (this.renderHeader) {
      this.renderHeader();
    }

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

  private onKeypress(
    _str: string,
    key: { name?: string; sequence?: string; ctrl?: boolean },
  ) {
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
    process.stdin.removeListener("keypress", this.boundOnKeypress);
    if (process.stdin.isTTY) {
      process.stdin.setRawMode(false);
    }
    this.rl.close();
  }
}

/**
 * 显示主菜单并获取选择（支持 q 键退出）
 */
export async function showMainMenu(
  renderHeader: (() => void) | null = null,
): Promise<MainMenuChoice> {
  const prompt = new ListPromptWithQuit(
    "请选择操作:",
    [
      { name: "1) 从预设配置选择", value: "select_preset" },
      { name: "2) 管理预设配置", value: "manage_presets" },
      { name: "3) 编辑配置文件", value: "edit_config" },
    ],
    FOOTER_HINT,
    renderHeader,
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
    FOOTER_HINT_BACK,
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
    FOOTER_HINT_BACK,
  );

  const result = await prompt.run();
  // q 键映射为 back
  return (result === "exit" ? "back" : result) as PresetManageChoice;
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

  // 询问是否配置模型
  console.clear();
  console.log(chalk.cyan.bold("─ 模型配置 ─"));
  console.log();

  const { configModels } = await inquirer.prompt([
    {
      type: "confirm",
      name: "configModels",
      message: "是否为预设配置模型?",
      default: false,
    },
  ]);

  let models: { haiku?: string; sonnet?: string; opus?: string } | undefined;
  if (configModels) {
    models = await inputModels();
  }

  return {
    name: name.trim(),
    url: url.trim(),
    token: token.trim() || undefined,
    models,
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
    FOOTER_HINT_BACK,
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
    FOOTER_HINT_BACK,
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

  // 配置模型
  console.clear();
  console.log(chalk.cyan.bold("─ 模型配置 ─"));
  console.log();
  console.log(chalk.yellow("当前预设的模型配置:"));
  console.log(
    chalk.gray(`  Haiku:  ${selected.models?.haiku || chalk.red("(未设置)")}`),
  );
  console.log(
    chalk.gray(`  Sonnet: ${selected.models?.sonnet || chalk.red("(未设置)")}`),
  );
  console.log(
    chalk.gray(`  Opus:   ${selected.models?.opus || chalk.red("(未设置)")}`),
  );
  console.log();

  const { configModels } = await inquirer.prompt([
    {
      type: "confirm",
      name: "configModels",
      message: "是否配置模型?",
      default: false,
    },
  ]);

  let models = selected.models;
  if (configModels) {
    models = await inputModels(selected.models);
  }

  return {
    original: selected,
    updated: {
      name: selected.name,
      url: url.trim(),
      token: token.trim() || undefined,
      models,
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
 * 模型配置菜单选项
 */
export type ModelConfigChoice = "haiku" | "sonnet" | "opus" | "done";

/**
 * 模型配置子菜单
 */
export async function inputModels(currentModels?: {
  haiku?: string;
  sonnet?: string;
  opus?: string;
}): Promise<{
  haiku?: string;
  sonnet?: string;
  opus?: string;
}> {
  const models = {
    haiku: currentModels?.haiku,
    sonnet: currentModels?.sonnet,
    opus: currentModels?.opus,
  };

  while (true) {
    display.showSection("模型配置");
    console.log(chalk.yellow("当前模型配置:"));
    console.log(
      chalk.gray(`  Haiku:  ${models.haiku || chalk.red("(未设置)")}`),
    );
    console.log(
      chalk.gray(`  Sonnet: ${models.sonnet || chalk.red("(未设置)")}`),
    );
    console.log(
      chalk.gray(`  Opus:   ${models.opus || chalk.red("(未设置)")}`),
    );
    console.log("");

    const { choice } = await inquirer.prompt([
      {
        type: "list",
        name: "choice",
        message: "请选择:",
        choices: [
          { name: "1) 配置 Haiku 模型", value: "haiku" },
          { name: "2) 配置 Sonnet 模型", value: "sonnet" },
          { name: "3) 配置 Opus 模型", value: "opus" },
          { name: "4) 完成配置", value: "done" },
        ],
      },
    ]);

    if (choice === "done") {
      return models;
    }

    const modelName =
      choice === "haiku" ? "Haiku" : choice === "sonnet" ? "Sonnet" : "Opus";
    const currentValue = models[choice as keyof typeof models];

    const { value } = await inquirer.prompt([
      {
        type: "input",
        name: "value",
        message: `输入 ${modelName} 模型名称:`,
        default: currentValue || "",
      },
    ]);

    if (value.trim()) {
      models[choice as keyof typeof models] = value.trim();
    } else {
      // 设置为空字符串，让 updateConfig 能正确清除配置
      models[choice as keyof typeof models] = "";
    }
  }
}

/**
 * 显示初始化确认菜单
 */
export async function showInitConfirmMenu(): Promise<boolean> {
  console.clear();
  display.showHeader();
  console.log(chalk.yellow.bold("检测到未初始化的 Claude Code 环境"));
  console.log("");
  console.log("当前没有找到 Claude Code 的配置文件。");
  console.log("需要初始化配置文件才能使用 CLI 工具。");
  console.log("");

  const answer = await inquirer.prompt([
    {
      type: "confirm",
      name: "initialize",
      message: "是否现在初始化配置文件？",
      default: true,
    },
  ]);

  return answer.initialize;
}

/**
 * 等待用户按键继续（简写）
 */
export async function pressEnterToContinue(): Promise<void> {
  await waitForContinue();
}
