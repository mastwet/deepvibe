import { describe, expect, it } from "vitest";
import {
  parseContextSize,
  resolveSummarizationConfig,
} from "./summarization-config.js";

describe("summarization-config", () => {
  it("parses trigger and keep", () => {
    const size = parseContextSize({ type: "tokens", value: 120_000 });
    expect(size?.type).toBe("tokens");
    expect(size?.value).toBe(120_000);
  });

  it("can disable summarization", () => {
    expect(
      resolveSummarizationConfig({ summarization: { enabled: false } })
        .enabled,
    ).toBe(false);
  });

  it("passes custom trigger/keep when enabled", () => {
    const resolved = resolveSummarizationConfig({
      summarization: {
        trigger: { type: "fraction", value: 0.85 },
        keep: { type: "messages", value: 30 },
      },
    });
    expect(resolved.enabled).toBe(true);
    expect(resolved.trigger?.type).toBe("fraction");
    expect(resolved.keep?.value).toBe(30);
  });
});
