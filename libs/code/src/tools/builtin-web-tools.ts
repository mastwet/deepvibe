import type { StructuredTool } from "@langchain/core/tools";
import { fetchUrlTool } from "./fetch-url.js";
import { webSearchTool } from "./web-search.js";

/** Built-in web tools registered alongside MCP tools on the deep agent. */
export const BUILTIN_WEB_TOOLS: StructuredTool[] = [fetchUrlTool, webSearchTool];

export const BUILTIN_WEB_TOOL_NAMES = BUILTIN_WEB_TOOLS.map((t) => t.name);
