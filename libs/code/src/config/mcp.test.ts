import { describe, expect, it } from "vitest";
import { fingerprintMcpConfig } from "./mcp.js";

describe("fingerprintMcpConfig", () => {
  it("is stable for key order", () => {
    const a = fingerprintMcpConfig({
      mcpServers: {
        b: { command: "node", args: ["b.js"] },
        a: { command: "node", args: ["a.js"] },
      },
    });
    const b = fingerprintMcpConfig({
      mcpServers: {
        a: { command: "node", args: ["a.js"] },
        b: { command: "node", args: ["b.js"] },
      },
    });
    expect(a).toBe(b);
    expect(a).toHaveLength(16);
  });
});
