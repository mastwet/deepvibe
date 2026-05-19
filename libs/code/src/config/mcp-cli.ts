export interface McpCliFlags {
  /** Overrides config `mcpConfigPath` when set. */
  mcpConfigPath?: string;
  /** When true, skip MCP trust gate and tool loading. */
  noMcp?: boolean;
}

export function parseMcpCliFlags(args: string[]): McpCliFlags {
  const noMcp = args.includes("--no-mcp");
  const idx = args.indexOf("--mcp-config");
  const next = idx !== -1 ? args[idx + 1] : undefined;
  const mcpConfigPath =
    next && !next.startsWith("--") ? next : undefined;
  return {
    ...(mcpConfigPath ? { mcpConfigPath } : {}),
    ...(noMcp ? { noMcp: true } : {}),
  };
}

/** Effective MCP config path: CLI override, then config, unless disabled. */
export function resolveMcpConfigPath(
  configPath: string | undefined,
  flags: McpCliFlags = {},
): string | undefined {
  if (flags.noMcp) return undefined;
  return flags.mcpConfigPath ?? configPath;
}
