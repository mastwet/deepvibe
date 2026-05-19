export function describeToolCall(
  toolName: string,
  args: unknown,
): string {
  const record =
    args && typeof args === "object"
      ? (args as Record<string, unknown>)
      : {};

  switch (toolName) {
    case "read_file":
      return `Read file ${String(record.path ?? record.file_path ?? "?")}`;
    case "write_file":
      return `Write file ${String(record.path ?? record.file_path ?? "?")}`;
    case "edit_file":
      return `Edit file ${String(record.path ?? record.file_path ?? "?")}`;
    case "execute":
      return `Run shell command: ${String(record.command ?? record.cmd ?? "?")}`;
    case "grep":
      return `Search for ${String(record.pattern ?? "?")}`;
    case "glob":
      return `Glob ${String(record.pattern ?? "?")}`;
    case "ls":
      return `List ${String(record.path ?? ".")}`;
    case "task":
      return `Spawn subagent task: ${String(record.description ?? record.prompt ?? "?")}`;
    case "web_search": {
      const maxResults = record.max_results ?? 5;
      return `Web search: ${String(record.query ?? "?")} (max ${String(maxResults)} results, uses Tavily API credits)`;
    }
    case "fetch_url":
      return `Fetch URL: ${String(record.url ?? "?")} (timeout ${String(record.timeout ?? 30)}s)`;
    default:
      return `${toolName}(${JSON.stringify(args)})`;
  }
}

export function riskLevelForTool(toolName: string): "low" | "medium" | "high" {
  if (toolName === "execute") return "high";
  if (toolName === "write_file" || toolName === "edit_file") return "medium";
  if (toolName === "task") return "medium";
  if (toolName === "web_search" || toolName === "fetch_url") return "low";
  return "low";
}
