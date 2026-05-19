import type { DeepAgentsCodeConfig } from "../config/types.js";
import { loadConfig, saveConfig } from "../config/loader.js";
import { getAgentDir } from "./paths.js";
import { access } from "node:fs/promises";

async function agentDirExists(name: string): Promise<boolean> {
  try {
    await access(getAgentDir(name));
    return true;
  } catch {
    return false;
  }
}

export async function loadDefaultAgent(): Promise<string | undefined> {
  const config = await loadConfig();
  const name = config.agents?.default?.trim();
  if (!name) return undefined;
  return (await agentDirExists(name)) ? name : undefined;
}

export async function loadRecentAgent(): Promise<string | undefined> {
  const config = await loadConfig();
  const name = config.agents?.recent?.trim();
  if (!name) return undefined;
  return (await agentDirExists(name)) ? name : undefined;
}

export async function saveDefaultAgent(name: string): Promise<void> {
  const config = await loadConfig();
  await saveConfig({
    ...config,
    agents: { ...config.agents, default: name },
  });
}

export async function saveRecentAgent(name: string): Promise<void> {
  const config = await loadConfig();
  await saveConfig({
    ...config,
    agents: { ...config.agents, recent: name },
  });
}

export async function clearAgentPrefsIfDeleted(
  deletedName: string,
): Promise<void> {
  const config = await loadConfig();
  const agents = config.agents;
  if (!agents) return;
  const next = { ...agents };
  let changed = false;
  if (agents.default === deletedName) {
    delete next.default;
    changed = true;
  }
  if (agents.recent === deletedName) {
    delete next.recent;
    changed = true;
  }
  if (changed) {
    await saveConfig({ ...config, agents: next });
  }
}

export function readAgentsPrefs(
  config: DeepAgentsCodeConfig,
): { default?: string; recent?: string } {
  return config.agents ?? {};
}
