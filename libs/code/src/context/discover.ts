import { access } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const MEMORY_FILENAMES = ["AGENTS.md", "agents.md"] as const;

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Discover project memory files for createDeepAgent `memory` option.
 * Order: cwd root → .deepagents → user config dir → legacy ~/.deepagents.
 */
export async function discoverMemoryPaths(
  projectCwd: string,
  agentName?: string,
): Promise<string[]> {
  const candidates: string[] = [];

  for (const name of MEMORY_FILENAMES) {
    candidates.push(join(projectCwd, name));
    candidates.push(join(projectCwd, ".deepagents", name));
  }

  const home = homedir();
  if (agentName) {
    candidates.push(join(home, ".deepvibe", "agents", agentName, "AGENTS.md"));
  }
  candidates.push(join(home, ".deepvibe", "AGENTS.md"));
  candidates.push(join(home, ".deepagents-js", "AGENTS.md"));
  candidates.push(join(home, ".deepagents", "AGENTS.md"));

  const found: string[] = [];
  const seen = new Set<string>();

  for (const path of candidates) {
    if (seen.has(path)) continue;
    seen.add(path);
    if (await exists(path)) found.push(path);
  }

  return found;
}
