import { describe, expect, it } from "vitest";
import { parseMcpCliFlags, resolveMcpConfigPath } from "./mcp-cli.js";

describe("parseMcpCliFlags", () => {
  it("parses --mcp-config and --no-mcp", () => {
    expect(
      parseMcpCliFlags(["--agent", "default", "--mcp-config", "/tmp/mcp.json"]),
    ).toEqual({ mcpConfigPath: "/tmp/mcp.json" });
    expect(parseMcpCliFlags(["--no-mcp", "--headless", "hi"])).toEqual({
      noMcp: true,
    });
  });

  it("ignores missing --mcp-config value", () => {
    expect(parseMcpCliFlags(["--mcp-config", "--no-mcp"])).toEqual({
      noMcp: true,
    });
  });
});

describe("resolveMcpConfigPath", () => {
  it("prefers CLI path over config", () => {
    expect(
      resolveMcpConfigPath("~/.deepvibe/mcp.json", {
        mcpConfigPath: "/custom/mcp.json",
      }),
    ).toBe("/custom/mcp.json");
  });

  it("returns undefined when --no-mcp", () => {
    expect(
      resolveMcpConfigPath("~/.deepvibe/mcp.json", { noMcp: true }),
    ).toBeUndefined();
  });
});
