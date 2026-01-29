/**
 * 预设配置管理模块
 * 负责管理 presets.json 文件
 */

import fsSync from "fs/promises";
import path from "path";
import os from "os";
import { Preset, PresetInfo, PresetsFile } from "../types.js";

/**
 * 按优先级查找预设文件路径
 */
function findPresetsPath(): string {
  const possiblePaths = [
    path.join(os.homedir(), ".claude", "presets.json"),
    path.join(process.cwd(), "presets.json"),
  ];

  // 返回首选路径，不检查是否存在（简化实现）
  return possiblePaths[0];
}

/**
 * 预设管理器
 */
export class PresetManager {
  private presetsPath: string;

  constructor(presetsPath?: string) {
    this.presetsPath = presetsPath || findPresetsPath();
  }

  /**
   * 加载预设
   */
  async loadPresets(): Promise<Preset[]> {
    try {
      const content = await fsSync.readFile(this.presetsPath, "utf-8");
      const data = JSON.parse(content) as PresetsFile;
      return data.presets || [];
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        // 文件不存在，创建默认配置
        await this.savePresets([]);
        return [];
      }
      throw new Error(`加载预设文件失败: ${error}`);
    }
  }

  /**
   * 保存预设
   */
  async savePresets(presets: Preset[]): Promise<void> {
    const dir = path.dirname(this.presetsPath);
    await fsSync.mkdir(dir, { recursive: true });
    const data: PresetsFile = { presets };
    await fsSync.writeFile(
      this.presetsPath,
      JSON.stringify(data, null, 2),
      "utf-8",
    );
  }

  /**
   * 添加预设
   */
  async addPreset(preset: Preset): Promise<void> {
    const presets = await this.loadPresets();
    const existingIndex = presets.findIndex((p) => p.name === preset.name);
    if (existingIndex !== -1) {
      throw new Error(`预设 "${preset.name}" 已存在`);
    }
    presets.push(preset);
    await this.savePresets(presets);
  }

  /**
   * 删除预设
   */
  async deletePreset(name: string): Promise<void> {
    let presets = await this.loadPresets();
    const index = presets.findIndex((p) => p.name === name);
    if (index === -1) {
      throw new Error(`预设 "${name}" 不存在`);
    }
    presets.splice(index, 1);
    await this.savePresets(presets);
  }

  /**
   * 更新预设
   */
  async updatePreset(name: string, updates: Partial<Preset>): Promise<void> {
    let presets = await this.loadPresets();
    const index = presets.findIndex((p) => p.name === name);
    if (index === -1) {
      throw new Error(`预设 "${name}" 不存在`);
    }
    presets[index] = { ...presets[index], ...updates };
    await this.savePresets(presets);
  }

  /**
   * 获取所有预设
   */
  async getAllPresets(): Promise<Preset[]> {
    return await this.loadPresets();
  }

  /**
   * 列出所有预设（用于显示）
   */
  async listPresets(): Promise<PresetInfo[]> {
    const presets = await this.loadPresets();
    return presets.map((p) => ({
      name: p.name,
      url: p.url,
      token: p.token,
      models: p.models,
    }));
  }

  /**
   * 获取预设文件路径
   */
  getPresetsPath(): string {
    return this.presetsPath;
  }
}
