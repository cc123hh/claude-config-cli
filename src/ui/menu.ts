/**
 * UI 交互菜单模块
 * 使用 inquirer 实现交互式菜单
 */

import inquirer from "inquirer";
import { Preset } from "../types.js";
import * as display from "./display.js";

/**
 * 主菜单选项
 */
type MainMenuChoice =
  | "select_preset"
  | "manual_input"
  | "manage_presets"
  | "view_config"
  | "edit_config"
  | "exit";

/**
 * 预设管理子菜单选项
 */
type PresetManageChoice = "list" | "add" | "delete" | "edit" | "back";

/**
 * 显示主菜单并获取选择
 */
export async function showMainMenu(): Promise<MainMenuChoice> {
  const { choice } = await inquirer.prompt([
    {
      type: "list",
      name: "choice",
      message: "请选择操作:",
      choices: [
        { name: "1) 从预设配置选择", value: "select_preset" },
        { name: "2) 手动输入配置", value: "manual_input" },
        { name: "3) 管理预设配置", value: "manage_presets" },
        { name: "4) 查看当前配置", value: "view_config" },
        { name: "5) 编辑配置文件", value: "edit_config" },
        { name: "6) 退出", value: "exit" },
      ],
    },
  ]);
  return choice;
}

/**
 * 显示预设选择菜单
 */
export async function selectPreset(presets: Preset[]): Promise<Preset | null> {
  if (presets.length === 0) {
    display.showWarning("暂无预设配置");
    await waitForContinue();
    return null;
  }

  const choices = presets.map((preset, index) => ({
    name: `${index + 1}) ${preset.name}`,
    value: preset,
  }));
  choices.push({ name: "0) 返回主菜单", value: null as unknown as Preset });

  const { selected } = await inquirer.prompt([
    {
      type: "list",
      name: "selected",
      message: "选择预设配置:",
      choices,
    },
  ]);
  return selected;
}

/**
 * 显示预设管理子菜单
 */
export async function showPresetManageMenu(): Promise<PresetManageChoice> {
  const { choice } = await inquirer.prompt([
    {
      type: "list",
      name: "choice",
      message: "管理预设配置:",
      choices: [
        { name: "1) 列出所有预设", value: "list" },
        { name: "2) 添加新预设", value: "add" },
        { name: "3) 删除预设", value: "delete" },
        { name: "4) 编辑预设", value: "edit" },
        { name: "0) 返回主菜单", value: "back" },
      ],
    },
  ]);
  return choice;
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
 * 删除预设
 */
export async function deletePreset(presets: Preset[]): Promise<Preset | null> {
  if (presets.length === 0) {
    display.showWarning("暂无预设配置");
    await waitForContinue();
    return null;
  }

  const choices = presets.map((preset, index) => ({
    name: `${index + 1}) ${preset.name}`,
    value: preset,
  }));
  choices.push({ name: "0) 返回", value: null as unknown as Preset });

  const { selected } = await inquirer.prompt([
    {
      type: "list",
      name: "selected",
      message: "选择要删除的预设:",
      choices,
    },
  ]);

  if (!selected) return null;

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
 * 编辑预设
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
    value: preset,
  }));
  choices.push({ name: "0) 返回", value: null as unknown as Preset });

  const { selected } = await inquirer.prompt([
    {
      type: "list",
      name: "selected",
      message: "选择要编辑的预设:",
      choices,
    },
  ]);

  if (!selected) return null;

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
