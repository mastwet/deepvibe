import { access } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Skill directory paths for createDeepAgent `skills` option.
 */
export async function discoverSkillPaths(
  projectCwd: string,
  agentName?: string,
): Promise<string[]> {
  const candidates = [
    join(projectCwd, "skills"),
    join(projectCwd, ".deepagents", "skills"),
    ...(agentName
      ? [join(homedir(), ".deepvibe", "agents", agentName, "skills")]
      : []),
    join(homedir(), ".deepvibe", "skills"),
    join(homedir(), ".deepagents-js", "skills"),
    join(homedir(), ".deepagents", "skills"),
  ];

  const found: string[] = [];
  for (const path of candidates) {
    if (await exists(path)) found.push(path);
  }
  return found;
}
