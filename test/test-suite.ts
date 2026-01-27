#!/usr/bin/env node
/**
 * 测试套件 - 验证程序核心功能
 */

import fs from "fs/promises";
import path from "path";
import os from "os";
import { ClaudeConfigManager, ConfigParseError } from "../dist/config/manager.js";
import { PresetManager } from "../dist/presets/manager.js";

// 颜色输出
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const RESET = "\x1b[0m";

let passed = 0;
let failed = 0;

function log(name: string, status: "pass" | "fail", message?: string) {
  const icon = status === "pass" ? "✓" : "✗";
  const color = status === "pass" ? GREEN : RED;
  console.log(`${color}${icon} ${name}${RESET}`);
  if (status === "pass") {
    passed++;
  } else {
    failed++;
  }
  if (message) {
    console.log(`  ${message}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

/**
 * 创建临时测试目录
 */
async function createTestDir(): Promise<string> {
  const tmpDir = path.join(os.tmpdir(), `claude-cli-test-${Date.now()}`);
  await fs.mkdir(tmpDir, { recursive: true });
  return tmpDir;
}

/**
 * 测试 1: ConfigManager - 创建和读取配置
 */
async function testConfigManagerBasics() {
  const testDir = await createTestDir();
  const configPath = path.join(testDir, "settings.json");
  const manager = new ClaudeConfigManager(configPath);

  try {
    // 测试读取不存在的配置
    const config = await manager.readConfig();
    assert(config !== null, "应该能读取空配置");
    assert(config.env !== undefined, "配置应该有 env 字段");

    // 测试写入配置
    await manager.writeConfig({
      env: {
        ANTHROPIC_BASE_URL: "https://test.api.com",
        ANTHROPIC_AUTH_TOKEN: "test-token-12345678",
      },
    });

    // 验证文件存在
    const exists = await manager.exists();
    assert(exists, "配置文件应该存在");

    // 测试读取已写入的配置
    const readConfig = await manager.readConfig();
    assert(
      readConfig.env.ANTHROPIC_BASE_URL === "https://test.api.com",
      "URL 应该正确"
    );
    assert(
      readConfig.env.ANTHROPIC_AUTH_TOKEN === "test-token-12345678",
      "Token 应该正确"
    );

    log("ConfigManager: 基本读写", "pass");

    // 测试 maskToken
    const masked = ClaudeConfigManager.maskToken("sk-ant-1234567890abcdefghijklmnop");
    assert(masked === "sk-ant-1...mnop", "maskToken 应该正确脱敏");
    log("ConfigManager: maskToken", "pass");

  } catch (error) {
    log("ConfigManager: 基本读写", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 2: ConfigManager - 更新配置
 */
async function testConfigManagerUpdate() {
  const testDir = await createTestDir();
  const configPath = path.join(testDir, "settings.json");
  const manager = new ClaudeConfigManager(configPath);

  try {
    // 测试更新 URL 和 Token
    await manager.updateConfig(
      "https://updated.api.com",
      "updated-token"
    );

    const config = await manager.getCurrentConfig();
    assert(config.url === "https://updated.api.com", "URL 应该被更新");
    assert(config.token === "updated-token", "Token 应该被更新");

    log("ConfigManager: 更新 URL/Token", "pass");

    // 测试更新模型配置
    await manager.updateConfig(undefined, undefined, {
      haiku: "claude-3-haiku-20240101",
      sonnet: "claude-3-sonnet-20240101",
      opus: "claude-3-opus-20240101",
    });

    const configWithModels = await manager.getCurrentConfig();
    assert(
      configWithModels.haikuModel === "claude-3-haiku-20240101",
      "Haiku 模型应该被设置"
    );
    assert(
      configWithModels.sonnetModel === "claude-3-sonnet-20240101",
      "Sonnet 模型应该被设置"
    );
    assert(
      configWithModels.opusModel === "claude-3-opus-20240101",
      "Opus 模型应该被设置"
    );

    log("ConfigManager: 更新模型配置", "pass");

    // 测试清除模型配置
    await manager.updateConfig(undefined, undefined, {
      haiku: "",
      sonnet: "",
      opus: "",
    });

    const configCleared = await manager.getCurrentConfig();
    assert(
      configCleared.haikuModel === undefined,
      "Haiku 模型应该被清除"
    );
    assert(
      configCleared.sonnetModel === undefined,
      "Sonnet 模型应该被清除"
    );
    assert(
      configCleared.opusModel === undefined,
      "Opus 模型应该被清除"
    );

    log("ConfigManager: 清除模型配置", "pass");

  } catch (error) {
    log("ConfigManager: 更新配置", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 3: ConfigManager - 处理无效 JSON
 */
async function testConfigManagerInvalidJson() {
  const testDir = await createTestDir();
  const configPath = path.join(testDir, "settings.json");
  const manager = new ClaudeConfigManager(configPath);

  try {
    // 创建无效的 JSON 文件
    await fs.writeFile(configPath, "{ invalid json }", "utf-8");

    let threwParseError = false;
    try {
      await manager.readConfig();
    } catch (error) {
      if (error instanceof ConfigParseError) {
        threwParseError = true;
        assert(
          error.configPath === configPath,
          "错误应该包含配置文件路径"
        );
      }
    }

    assert(threwParseError, "应该抛出 ConfigParseError");

    log("ConfigManager: 处理无效 JSON", "pass");

  } catch (error) {
    log("ConfigManager: 处理无效 JSON", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 4: PresetManager - 基本操作
 */
async function testPresetManagerBasics() {
  const testDir = await createTestDir();
  const presetsPath = path.join(testDir, "presets.json");
  const manager = new PresetManager(presetsPath);

  try {
    // 测试加载空预设
    const presets = await manager.loadPresets();
    assert(Array.isArray(presets), "预设应该是数组");
    assert(presets.length === 0, "新预设应该是空的");

    log("PresetManager: 加载空预设", "pass");

    // 测试添加预设
    await manager.addPreset({
      name: "test-preset",
      url: "https://test.api.com",
      token: "test-token",
    });

    const afterAdd = await manager.loadPresets();
    assert(afterAdd.length === 1, "应该有一个预设");

    log("PresetManager: 添加预设", "pass");

    // 测试获取所有预设
    const allPresets = await manager.getAllPresets();
    assert(allPresets.length === 1, "getAllPresets 应该返回预设");
    assert(allPresets[0].name === "test-preset", "预设名称应该正确");

    log("PresetManager: 获取所有预设", "pass");

    // 测试列出预设信息
    const presetInfoList = await manager.listPresets();
    assert(presetInfoList.length === 1, "listPresets 应该返回预设信息");
    assert(presetInfoList[0].name === "test-preset", "预设信息名称应该正确");
    assert(presetInfoList[0].url === "https://test.api.com", "预设信息 URL 应该正确");

    log("PresetManager: 列出预设信息", "pass");

  } catch (error) {
    log("PresetManager: 基本操作", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 5: PresetManager - 更新和删除预设
 */
async function testPresetManagerUpdateDelete() {
  const testDir = await createTestDir();
  const presetsPath = path.join(testDir, "presets.json");
  const manager = new PresetManager(presetsPath);

  try {
    // 添加初始预设
    await manager.addPreset({
      name: "original",
      url: "https://original.api.com",
      token: "original-token",
    });

    // 测试更新预设
    await manager.updatePreset("original", {
      url: "https://updated.api.com",
    });

    const presets = await manager.loadPresets();
    assert(presets[0].url === "https://updated.api.com", "URL 应该被更新");
    assert(presets[0].name === "original", "名称应该保持不变");

    log("PresetManager: 更新预设", "pass");

    // 测试删除预设
    await manager.deletePreset("original");

    const afterDelete = await manager.loadPresets();
    assert(afterDelete.length === 0, "预设应该被删除");

    log("PresetManager: 删除预设", "pass");

  } catch (error) {
    log("PresetManager: 更新和删除", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 6: PresetManager - 重复名称处理
 */
async function testPresetManagerDuplicate() {
  const testDir = await createTestDir();
  const presetsPath = path.join(testDir, "presets.json");
  const manager = new PresetManager(presetsPath);

  try {
    await manager.addPreset({
      name: "duplicate",
      url: "https://first.api.com",
    });

    let threwError = false;
    try {
      await manager.addPreset({
        name: "duplicate",
        url: "https://second.api.com",
      });
    } catch (error) {
      threwError = true;
      assert(
        (error as Error).message.includes("已存在"),
        "应该提示预设已存在"
      );
    }

    assert(threwError, "添加重复预设应该抛出错误");

    log("PresetManager: 重复名称处理", "pass");

  } catch (error) {
    log("PresetManager: 重复名称处理", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 测试 7: PresetManager - 模型配置
 */
async function testPresetManagerModels() {
  const testDir = await createTestDir();
  const presetsPath = path.join(testDir, "presets.json");
  const manager = new PresetManager(presetsPath);

  try {
    // 添加带模型配置的预设
    await manager.addPreset({
      name: "with-models",
      url: "https://api.com",
      models: {
        haiku: "model-haiku",
        sonnet: "model-sonnet",
        opus: "model-opus",
      },
    });

    const presets = await manager.loadPresets();
    assert(presets[0].models?.haiku === "model-haiku", "应该有 haiku 模型");
    assert(presets[0].models?.sonnet === "model-sonnet", "应该有 sonnet 模型");
    assert(presets[0].models?.opus === "model-opus", "应该有 opus 模型");

    log("PresetManager: 模型配置", "pass");

    // 测试 listPresets 包含模型信息
    const presetInfoList = await manager.listPresets();
    assert(
      presetInfoList[0].models?.haiku === "model-haiku",
      "PresetInfo 应该包含模型信息"
    );

    log("PresetManager: PresetInfo 包含模型", "pass");

  } catch (error) {
    log("PresetManager: 模型配置", "fail", (error as Error).message);
  } finally {
    await fs.rm(testDir, { recursive: true, force: true });
  }
}

/**
 * 主测试入口
 */
async function main() {
  console.log(YELLOW + "开始测试..." + RESET);
  console.log();

  await testConfigManagerBasics();
  await testConfigManagerUpdate();
  await testConfigManagerInvalidJson();
  await testPresetManagerBasics();
  await testPresetManagerUpdateDelete();
  await testPresetManagerDuplicate();
  await testPresetManagerModels();

  console.log();
  console.log("─".repeat(40));
  console.log(`测试结果: ${GREEN}${passed} 通过${RESET} ${failed > 0 ? RED + `${failed} 失败` + RESET : ""}`);
  console.log("─".repeat(40));

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(RED + "测试运行出错:" + RESET, error);
  process.exit(1);
});
