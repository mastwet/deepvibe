import { describe, expect, it } from "vitest";
import { parseModelRef, formatModelRef, inferProviderFromModelName } from "./types.js";

describe("parseModelRef", () => {
  it("parses domestic provider prefixes", () => {
    expect(parseModelRef("deepseek:deepseek-chat")).toEqual({
      provider: "deepseek",
      model: "deepseek-chat",
    });
    expect(parseModelRef("dashscope:qwen-plus")).toEqual({
      provider: "dashscope",
      model: "qwen-plus",
    });
    expect(parseModelRef("zhipu:glm-4-plus")).toEqual({
      provider: "zhipu",
      model: "glm-4-plus",
    });
    expect(parseModelRef("moonshot:moonshot-v1-8k")).toEqual({
      provider: "moonshot",
      model: "moonshot-v1-8k",
    });
    expect(parseModelRef("baidu:ernie-4.0-8k")).toEqual({
      provider: "baidu",
      model: "ernie-4.0-8k",
    });
    expect(parseModelRef("doubao:doubao-1-5-pro-32k")).toEqual({
      provider: "doubao",
      model: "doubao-1-5-pro-32k",
    });
    expect(parseModelRef("minimax:abab6.5s-chat")).toEqual({
      provider: "minimax",
      model: "abab6.5s-chat",
    });
    expect(parseModelRef("hunyuan:hunyuan-pro")).toEqual({
      provider: "hunyuan",
      model: "hunyuan-pro",
    });
  });

  it("infers domestic providers from bare model names", () => {
    expect(inferProviderFromModelName("deepseek-chat")).toBe("deepseek");
    expect(inferProviderFromModelName("qwen-plus")).toBe("dashscope");
    expect(inferProviderFromModelName("glm-4-flash")).toBe("zhipu");
    expect(inferProviderFromModelName("ernie-4.0-8k")).toBe("baidu");
  });

  it("defaults unknown bare model names to openai", () => {
    expect(parseModelRef("gpt-5.4")).toEqual({
      provider: "openai",
      model: "gpt-5.4",
    });
    expect(parseModelRef("some-custom-model").provider).toBe("openai");
  });

  it("round-trips formatModelRef", () => {
    const ref = parseModelRef("dashscope:qwen-max");
    expect(formatModelRef(ref)).toBe("dashscope:qwen-max");
  });
});
