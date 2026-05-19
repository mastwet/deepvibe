import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("./config-prefs.js", () => ({
  loadDefaultAgent: vi.fn(),
  loadRecentAgent: vi.fn(),
}));

vi.mock("node:fs/promises", () => ({
  access: vi.fn(),
}));

describe("resolveAgentName", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("prefers CLI flag", async () => {
    const { resolveAgentName } = await import("./resolve.js");
    await expect(
      resolveAgentName({ cliAgent: "custom" }),
    ).resolves.toBe("custom");
  });

  it("falls back to DEFAULT_AGENT_NAME", async () => {
    const { loadDefaultAgent, loadRecentAgent } = await import(
      "./config-prefs.js"
    );
    vi.mocked(loadDefaultAgent).mockResolvedValue(undefined);
    vi.mocked(loadRecentAgent).mockResolvedValue(undefined);

    const { resolveAgentName } = await import("./resolve.js");
    await expect(resolveAgentName()).resolves.toBe("agent");
  });
});

describe("parseAgentCliFlag", () => {
  it("reads --agent and -a", async () => {
    const { parseAgentCliFlag } = await import("./resolve.js");
    expect(parseAgentCliFlag(["--agent", "foo", "--headless"])).toBe("foo");
    expect(parseAgentCliFlag(["-a", "bar"])).toBe("bar");
  });
});
