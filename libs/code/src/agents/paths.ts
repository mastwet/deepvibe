import { join } from "node:path";
import { PREFERRED_CONFIG_DIR } from "../config/paths.js";

export function getAgentsRootDir(): string {
  return join(PREFERRED_CONFIG_DIR, "agents");
}

export function getAgentDir(agentName: string): string {
  return join(getAgentsRootDir(), agentName);
}

export function getAgentAgentsMdPath(agentName: string): string {
  return join(getAgentDir(agentName), "AGENTS.md");
}

export function getAgentSkillsDir(agentName: string): string {
  return join(getAgentDir(agentName), "skills");
}
