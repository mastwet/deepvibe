import { describe, expect, it } from "vitest";
import {
  estimateUsageCostUsd,
  formatTokenPlaceholder,
  resolveModelPricing,
} from "./usage-cost.js";

describe("usage-cost", () => {
  it("resolves sonnet pricing", () => {
    const p = resolveModelPricing("claude-sonnet-4-20250514");
    expect(p.inputPerMillion).toBe(3);
  });

  it("estimates cost from token counts", () => {
    const cost = estimateUsageCostUsd(
      { inputTokens: 1_000_000, outputTokens: 0 },
      "claude-sonnet-4",
    );
    expect(cost).toBe(3);
  });

  it("formats placeholder with USD", () => {
    expect(
      formatTokenPlaceholder({ totalTokens: 2500 }, 0.0123),
    ).toBe("2.5k · $0.01");
  });
});
