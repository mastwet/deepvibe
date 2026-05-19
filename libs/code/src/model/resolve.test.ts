import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createChatModelForProvider,
  isProviderConfigured,
} from "./registry.js";
import { resolveModelRef, resolveModelId } from "./resolve.js";
import { parseModelRef, formatModelRef } from "./types.js";

describe("parseModelRef", () => {
  it("parses provider-prefixed ids", () => {
    expect(parseModelRef("openai:gpt-4.1")).toEqual({
      provider: "openai",
      model: "gpt-4.1",
    });
    expect(parseModelRef("anthropic:claude-sonnet-4-20250514")).toEqual({
      provider: "anthropic",
      model: "claude-sonnet-4-20250514",
    });
  });

  it("infers provider from bare model names", () => {
    expect(parseModelRef("claude-sonnet-4-20250514").provider).toBe("anthropic");
    expect(parseModelRef("gpt-4.1").provider).toBe("openai");
  });
});

describe("resolveModelRef", () => {
  const env = process.env;

  afterEach(() => {
    process.env = env;
  });

  it("falls back to openai:gpt-5.4 when modelId and config are omitted", () => {
    const ref = resolveModelRef(undefined, {});
    expect(formatModelRef(ref)).toBe("openai:gpt-5.4");
  });

  it("uses config defaultModel when modelId is omitted", () => {
    const ref = resolveModelRef(undefined, {
      defaultModel: "openai:gpt-4.1",
    });
    expect(formatModelRef(ref)).toBe("openai:gpt-4.1");
  });

  it("prefers explicit modelId over config", () => {
    const ref = resolveModelRef("anthropic:claude-3-5-sonnet-latest", {
      defaultModel: "openai:gpt-4.1",
    });
    expect(ref.model).toBe("claude-3-5-sonnet-latest");
    expect(ref.provider).toBe("anthropic");
  });

  it("normalizes resolveModelId to provider:model", () => {
    expect(
      resolveModelId("gpt-4.1", { defaultModel: "openai:gpt-5.4" }),
    ).toBe("openai:gpt-4.1");
  });
});

describe("createChatModelForProvider", () => {
  it("builds OpenAI chat model when API key is set", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    expect(isProviderConfigured("openai")).toBe(true);
    const model = createChatModelForProvider({
      provider: "openai",
      model: "gpt-4.1",
    });
    expect(model).toBeDefined();
    expect(model.constructor.name).toMatch(/ChatOpenAI/i);
    vi.unstubAllEnvs();
  });

  it("builds DeepSeek chat model with default base URL", () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "test-key");
    expect(isProviderConfigured("deepseek")).toBe(true);
    const model = createChatModelForProvider({
      provider: "deepseek",
      model: "deepseek-chat",
    });
    expect(model).toBeDefined();
    expect(model.constructor.name).toMatch(/ChatOpenAI/i);
    vi.unstubAllEnvs();
  });

  it("isProviderConfigured reads apiKey from config", () => {
    const prev = process.env.DASHSCOPE_API_KEY;
    delete process.env.DASHSCOPE_API_KEY;
    expect(
      isProviderConfigured("dashscope", {
        providers: { dashscope: { apiKey: "from-config" } },
      }),
    ).toBe(true);
    if (prev !== undefined) process.env.DASHSCOPE_API_KEY = prev;
  });

  it("throws when provider API key is missing", () => {
    const prev = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    expect(() =>
      createChatModelForProvider({
        provider: "anthropic",
        model: "claude-sonnet-4-20250514",
      }),
    ).toThrow(/ANTHROPIC_API_KEY/);
    if (prev !== undefined) process.env.ANTHROPIC_API_KEY = prev;
  });
});
