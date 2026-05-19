import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { join } from "node:path";
import { defaultMcpConfigPath, PREFERRED_CONFIG_DIR } from "./paths.js";

/** Static default path (preferred dir); use `loadMcpConfig()` for legacy fallback. */
export const DEFAULT_MCP_CONFIG_PATH = join(
  PREFERRED_CONFIG_DIR,
  "mcp.json",
);

const mcpStdioServerSchema = z.object({
  command: z.string(),
  args: z.array(z.string()).optional(),
  env: z.record(z.string()).optional(),
});

export const mcpOAuthConfigSchema = z.object({
  clientId: z.string().optional(),
  clientName: z.string().optional(),
  redirectPort: z.number().int().min(1024).max(65535).optional(),
  timeoutMs: z.number().int().min(5000).optional(),
});

export type McpOAuthConfig = z.infer<typeof mcpOAuthConfigSchema>;

const mcpHttpServerSchema = z.object({
  url: z.string().url(),
  headers: z.record(z.string()).optional(),
  oauth: mcpOAuthConfigSchema.optional(),
});

export const mcpServerSchema = z.union([
  mcpStdioServerSchema,
  mcpHttpServerSchema,
]);

export const mcpConfigSchema = z.object({
  mcpServers: z.record(mcpServerSchema),
});

export type McpServerConfig = z.infer<typeof mcpServerSchema>;
export type McpConfig = z.infer<typeof mcpConfigSchema>;

export async function loadMcpConfig(
  path?: string,
): Promise<McpConfig | null> {
  const resolved = path ?? (await defaultMcpConfigPath());
  try {
    const raw = await readFile(resolved, "utf8");
    return mcpConfigSchema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Stable fingerprint for trust prompts (Phase 3). */
export function fingerprintMcpConfig(config: McpConfig): string {
  const canonical = JSON.stringify(
    Object.keys(config.mcpServers)
      .sort()
      .reduce<Record<string, McpServerConfig>>((acc, key) => {
        const server = config.mcpServers[key];
        if (server) acc[key] = server;
        return acc;
      }, {}),
  );
  return createHash("sha256").update(canonical).digest("hex").slice(0, 16);
}
