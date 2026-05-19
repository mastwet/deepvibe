import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveProviderBaseURL } from "./provider-config.js";
import { createChatModelForProvider } from "./registry.js";

describe("resolveProviderBaseURL", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads baseURL from config", () => {
    expect(
      resolveProviderBaseURL("openai", { baseURL: "https://proxy.example/v1" }),
    ).toBe("https://proxy.example/v1");
  });

  it("treats endpoint as alias for baseURL", () => {
    expect(
      resolveProviderBaseURL("anthropic", {
        endpoint: "https://anthropic-proxy.example",
      }),
    ).toBe("https://anthropic-proxy.example");
  });

  it("reads OPENAI_BASE_URL from environment", () => {
    vi.stubEnv("OPENAI_BASE_URL", "https://env-openai.example/v1");
    expect(resolveProviderBaseURL("openai")).toBe("https://env-openai.example/v1");
  });

  it("prefers config over env for anthropic", () => {
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://env.example");
    expect(
      resolveProviderBaseURL("anthropic", {
        baseURL: "https://config.example",
      }),
    ).toBe("https://config.example");
  });
});

describe("createChatModelForProvider with custom endpoint", () => {
  it("builds OpenAI client when baseURL is set in config", () => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    const model = createChatModelForProvider(
      { provider: "openai", model: "gpt-5.4" },
      { baseURL: "https://proxy.example/v1" },
    );
    expect(model).toBeDefined();
    expect(model.constructor.name).toMatch(/ChatOpenAI/i);
    vi.unstubAllEnvs();
  });
});
