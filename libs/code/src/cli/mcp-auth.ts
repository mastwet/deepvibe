import { loadMcpConfig } from "../config/mcp.js";
import { loadConfig } from "../config/loader.js";
import { runMcpOAuthLogin } from "../tools/mcp-oauth.js";

export async function runMcpAuth(
  serverName: string,
  mcpConfigPathOverride?: string,
): Promise<void> {
  const appConfig = await loadConfig();
  const mcpPath = mcpConfigPathOverride ?? appConfig.mcpConfigPath;
  const mcp = await loadMcpConfig(mcpPath);
  if (!mcp) {
    console.error(`MCP config not found${mcpPath ? `: ${mcpPath}` : ""}`);
    process.exit(1);
  }

  const server = mcp.mcpServers[serverName];
  if (!server) {
    console.error(
      `Unknown MCP server "${serverName}". Configured: ${Object.keys(mcp.mcpServers).join(", ") || "(none)"}`,
    );
    process.exit(1);
  }

  if (!("url" in server)) {
    console.error(`Server "${serverName}" uses stdio transport (no OAuth).`);
    process.exit(1);
  }

  if (!server.oauth) {
    console.error(
      `Server "${serverName}" has no oauth block. Add "oauth": { "redirectPort": 3333 } to mcp.json.`,
    );
    process.exit(1);
  }

  await runMcpOAuthLogin(serverName, server.url, server.oauth);
}
