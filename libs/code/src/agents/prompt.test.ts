import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("node:fs/promises", () => ({
  readFile: vi.fn(),
}));

describe("mergeAgentSystemPrompt", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("appends profile AGENTS.md when present", async () => {
    const { readFile } = await import("node:fs/promises");
    vi.mocked(readFile).mockResolvedValue("Be extra careful with migrations.");

    const { mergeAgentSystemPrompt } = await import("./prompt.js");
    const merged = await mergeAgentSystemPrompt("Base prompt.", "agent");
    expect(merged).toContain("Base prompt.");
    expect(merged).toContain("## Agent profile (agent)");
    expect(merged).toContain("Be extra careful with migrations.");
  });

  it("returns base prompt when profile file is missing", async () => {
    const { readFile } = await import("node:fs/promises");
    vi.mocked(readFile).mockRejectedValue(new Error("ENOENT"));

    const { mergeAgentSystemPrompt } = await import("./prompt.js");
    const merged = await mergeAgentSystemPrompt("Base only.", "agent");
    expect(merged).toBe("Base only.");
  });
});
