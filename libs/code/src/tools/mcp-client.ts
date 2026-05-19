import {
  MultiServerMCPClient,
  type ClientConfig,
} from "@langchain/mcp-adapters";
import type { StructuredTool } from "@langchain/core/tools";
import type { McpConfig, McpServerConfig } from "../config/mcp.js";
import { createMcpOAuthProvider } from "./mcp-oauth.js";

export type McpClientServerEntry =
  | {
      transport: "stdio";
      command: string;
      args?: string[];
      env?: Record<string, string>;
    }
  | {
      transport: "http";
      url: string;
      headers?: Record<string, string>;
      authProvider?: Awaited<ReturnType<typeof createMcpOAuthProvider>>;
    };

export async function toMcpClientServers(
  config: McpConfig,
): Promise<Record<string, McpClientServerEntry>> {
  const servers: Record<string, McpClientServerEntry> = {};

  for (const [name, server] of Object.entries(config.mcpServers)) {
    servers[name] = await toMcpClientServerEntry(name, server);
  }

  return servers;
}

async function toMcpClientServerEntry(
  name: string,
  server: McpServerConfig,
): Promise<McpClientServerEntry> {
  if ("url" in server) {
    const entry: McpClientServerEntry = {
      transport: "http",
      url: server.url,
      headers: server.headers,
    };
    if (server.oauth) {
      (entry as Extract<McpClientServerEntry, { transport: "http" }>).authProvider =
        await createMcpOAuthProvider(name, server.oauth);
    }
    return entry;
  }

  return {
    transport: "stdio",
    command: server.command,
    args: server.args ?? [],
    env: server.env,
  };
}

export interface McpLoadResult {
  client: MultiServerMCPClient;
  tools: StructuredTool[];
  toolNames: string[];
  serverNames: string[];
}

/**
 * Connect to configured MCP servers and load LangChain tools.
 * Caller must call `client.close()` when done.
 */
export async function loadMcpTools(
  config: McpConfig,
): Promise<McpLoadResult | null> {
  const serverNames = Object.keys(config.mcpServers);
  if (serverNames.length === 0) return null;

  const clientConfig = {
    mcpServers: await toMcpClientServers(config),
    prefixToolNameWithServerName: true,
    onConnectionError: "ignore",
    throwOnLoadError: false,
  } as ClientConfig;

  const client = new MultiServerMCPClient(clientConfig);

  await client.initializeConnections();
  const tools = await client.getTools();
  const toolNames = tools.map((t) => t.name);

  return { client, tools, toolNames, serverNames };
}
