import { readFile } from "node:fs/promises";
import { getAgentAgentsMdPath } from "./paths.js";

async function readAgentsMdIfExists(path: string): Promise<string | undefined> {
  try {
    const text = await readFile(path, "utf8");
    const trimmed = text.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Merge base runtime system prompt with the user agent profile AGENTS.md.
 */
export async function mergeAgentSystemPrompt(
  basePrompt: string,
  agentName: string,
): Promise<string> {
  const profile = await readAgentsMdIfExists(getAgentAgentsMdPath(agentName));
  if (!profile) return basePrompt;
  return `${basePrompt}\n\n## Agent profile (${agentName})\n\n${profile}`;
}
