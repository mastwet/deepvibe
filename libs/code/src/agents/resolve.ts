import { DEFAULT_AGENT_NAME } from "./constants.js";
import {
  loadDefaultAgent,
  loadRecentAgent,
} from "./config-prefs.js";
import { getAgentDir } from "./paths.js";
import { access } from "node:fs/promises";

export interface ResolveAgentOptions {
  cliAgent?: string;
  sessionAgent?: string;
  /** When resuming by session id, prefer stored session agent over config defaults. */
  preferSessionAgent?: boolean;
}

async function agentExists(name: string): Promise<boolean> {
  try {
    await access(getAgentDir(name));
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve the active agent profile name (CLI > session > config default > recent > built-in).
 */
export async function resolveAgentName(
  options: ResolveAgentOptions = {},
): Promise<string> {
  if (options.cliAgent?.trim()) {
    return options.cliAgent.trim();
  }

  if (
    options.preferSessionAgent &&
    options.sessionAgent?.trim() &&
    (await agentExists(options.sessionAgent.trim()))
  ) {
    return options.sessionAgent.trim();
  }

  const defaultAgent = await loadDefaultAgent();
  if (defaultAgent) return defaultAgent;

  const recent = await loadRecentAgent();
  if (recent) return recent;

  if (
    options.sessionAgent?.trim() &&
    (await agentExists(options.sessionAgent.trim()))
  ) {
    return options.sessionAgent.trim();
  }

  return DEFAULT_AGENT_NAME;
}

export function parseAgentCliFlag(args: string[]): string | undefined {
  const longIdx = args.indexOf("--agent");
  if (longIdx !== -1) {
    const value = args[longIdx + 1];
    if (value && !value.startsWith("-")) return value;
  }
  const shortIdx = args.indexOf("-a");
  if (shortIdx !== -1) {
    const value = args[shortIdx + 1];
    if (value && !value.startsWith("-")) return value;
  }
  return undefined;
}
