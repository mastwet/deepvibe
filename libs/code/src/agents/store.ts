import { access, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { lstat } from "node:fs/promises";
import { DEFAULT_AGENT_NAME } from "./constants.js";
import { DEFAULT_AGENTS_MD } from "./default-prompt.js";
import { clearAgentPrefsIfDeleted } from "./config-prefs.js";
import {
  getAgentAgentsMdPath,
  getAgentDir,
  getAgentsRootDir,
} from "./paths.js";
import { isAgentDirEntry, validateAgentName } from "./names.js";

export interface AgentSummary {
  name: string;
  path: string;
  hasAgentsMd: boolean;
  isDefault: boolean;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function isRealAgentDir(path: string): Promise<boolean> {
  try {
    const st = await lstat(path);
    return st.isDirectory() && !st.isSymbolicLink();
  } catch {
    return false;
  }
}

export async function listAgents(): Promise<AgentSummary[]> {
  const root = getAgentsRootDir();
  if (!(await exists(root))) return [];

  let entries: string[];
  try {
    entries = await readdir(root);
  } catch {
    return [];
  }

  const names: string[] = [];
  for (const name of entries) {
    if (!isAgentDirEntry(name)) continue;
    const dir = getAgentDir(name);
    if (await isRealAgentDir(dir)) names.push(name);
  }

  names.sort((a, b) => a.localeCompare(b));
  return Promise.all(
    names.map(async (name) => {
      const path = getAgentDir(name);
      return {
        name,
        path,
        hasAgentsMd: await exists(getAgentAgentsMdPath(name)),
        isDefault: name === DEFAULT_AGENT_NAME,
      };
    }),
  );
}

export async function ensureAgentDir(agentName: string): Promise<string> {
  validateAgentName(agentName);
  const dir = getAgentDir(agentName.trim());
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function createAgent(
  agentName: string,
  options: { force?: boolean } = {},
): Promise<string> {
  validateAgentName(agentName);
  const name = agentName.trim();
  const dir = getAgentDir(name);
  const mdPath = getAgentAgentsMdPath(name);

  if ((await exists(dir)) && !options.force) {
    throw new Error(
      `Agent already exists: ${name}. Use --force to overwrite AGENTS.md.`,
    );
  }

  await mkdir(dir, { recursive: true });
  if (!(await exists(mdPath)) || options.force) {
    await writeFile(mdPath, DEFAULT_AGENTS_MD, "utf8");
  }

  return dir;
}

export async function resetAgent(
  agentName: string,
  options: {
    sourceAgent?: string;
    dryRun?: boolean;
  } = {},
): Promise<void> {
  validateAgentName(agentName);
  const name = agentName.trim();
  const dir = getAgentDir(name);

  let content = DEFAULT_AGENTS_MD;
  let resetLabel = "default";

  if (options.sourceAgent) {
    validateAgentName(options.sourceAgent);
    const sourcePath = getAgentAgentsMdPath(options.sourceAgent.trim());
    try {
      content = await readFile(sourcePath, "utf8");
    } catch {
      throw new Error(
        `Source agent '${options.sourceAgent}' not found or has no AGENTS.md. Run: deepvibe agents list`,
      );
    }
    resetLabel = options.sourceAgent.trim();
  }

  if (options.dryRun) {
    const action = (await exists(dir)) ? "remove and recreate" : "create";
    console.log(`Would ${action} ${dir} with ${resetLabel} prompt.`);
    console.log("No changes made.");
    return;
  }

  if (await exists(dir)) {
    await rm(dir, { recursive: true, force: true });
  }
  await mkdir(dir, { recursive: true });
  await writeFile(getAgentAgentsMdPath(name), content, "utf8");
  console.log(`Agent '${name}' reset to ${resetLabel}.`);
  console.log(`Location: ${dir}`);
}

export async function deleteAgent(agentName: string): Promise<void> {
  validateAgentName(agentName);
  const name = agentName.trim();
  const dir = getAgentDir(name);

  if (!(await exists(dir))) {
    throw new Error(`Agent not found: ${name}`);
  }

  await rm(dir, { recursive: true, force: true });
  await clearAgentPrefsIfDeleted(name);
  console.log(`Deleted agent: ${name}`);
}
