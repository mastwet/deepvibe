import { describe, expect, it } from "vitest";
import { toMcpClientServers } from "./mcp-client.js";

describe("toMcpClientServers", () => {
  it("maps stdio servers", async () => {
    const servers = await toMcpClientServers({
      mcpServers: {
        math: { command: "npx", args: ["-y", "mcp-math"] },
      },
    });
    expect(servers.math).toEqual({
      transport: "stdio",
      command: "npx",
      args: ["-y", "mcp-math"],
    });
  });

  it("maps http servers", async () => {
    const servers = await toMcpClientServers({
      mcpServers: {
        remote: { url: "http://localhost:3000/mcp" },
      },
    });
    expect(servers.remote).toMatchObject({
      transport: "http",
      url: "http://localhost:3000/mcp",
    });
  });
});
