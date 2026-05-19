import { describe, expect, it } from "vitest";
import { BUILTIN_MODELS, listSelectableModels, providersWithKeys } from "./catalog.js";

describe("catalog", () => {
  it("includes domestic models in builtin list", () => {
    const ids = BUILTIN_MODELS.map((m) => m.id);
    expect(ids).toContain("deepseek:deepseek-chat");
    expect(ids).toContain("dashscope:qwen-plus");
    expect(ids).toContain("zhipu:glm-4-plus");
    expect(ids).toContain("moonshot:moonshot-v1-8k");
    expect(ids).toContain("baidu:ernie-4.0-8k");
    expect(ids).toContain("doubao:doubao-1-5-pro-32k");
    expect(ids).toContain("minimax:abab6.5s-chat");
    expect(ids).toContain("hunyuan:hunyuan-pro");
  });

  it("marks models unconfigured when only other providers have keys", () => {
    const models = listSelectableModels({
      providers: {
        deepseek: { apiKey: "sk-test" },
        openai: {},
      },
    });
    const deepseek = models.find((m) => m.id === "deepseek:deepseek-chat");
    const openai = models.find((m) => m.id === "openai:gpt-4.1");
    expect(deepseek?.unconfigured).toBeFalsy();
    expect(openai?.unconfigured).toBe(true);
  });

  it("detects keys from config.toml providers block", () => {
    const keys = providersWithKeys({
      providers: { dashscope: { apiKey: "sk-test" } },
    });
    expect(keys.has("dashscope")).toBe(true);
    expect(keys.has("openai")).toBe(false);
  });
});
