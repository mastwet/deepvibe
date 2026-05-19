import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, extname } from "node:path";
import type { DeepAgentsCodeConfig } from "./types.js";
import { parseConfigToml } from "./toml-loader.js";
import { createApprovalPolicy, type ApprovalPolicy } from "../approvals/policy.js";
import {
  PREFERRED_CONFIG_DIR,
  LEGACY_CONFIG_DIR,
  resolveConfigPath,
  defaultSessionsDir,
  defaultSessionDatabasePath,
  defaultCheckpointDatabasePath,
} from "./paths.js";

export { PREFERRED_CONFIG_DIR, LEGACY_CONFIG_DIR };
/** @deprecated Use PREFERRED_CONFIG_DIR; kept for imports that expect DEFAULT_CONFIG_DIR */
export const DEFAULT_CONFIG_DIR = PREFERRED_CONFIG_DIR;

export async function loadConfig(
  path?: string,
): Promise<DeepAgentsCodeConfig> {
  const configPath = path ?? (await resolveConfigPath());
  try {
    const raw = await readFile(configPath, "utf8");
    const parsed =
      extname(configPath).toLowerCase() === ".toml"
        ? parseConfigToml(raw)
        : (JSON.parse(raw) as DeepAgentsCodeConfig);
    if (!parsed.sessionStoragePath) {
      parsed.sessionStoragePath = await defaultSessionsDir();
    }
    if (!parsed.sessionDatabasePath) {
      parsed.sessionDatabasePath = await defaultSessionDatabasePath();
    }
    if (!parsed.checkpointDatabasePath) {
      parsed.checkpointDatabasePath = await defaultCheckpointDatabasePath();
    }
    return parsed;
  } catch {
    return {
      sessionStoragePath: await defaultSessionsDir(),
      sessionDatabasePath: await defaultSessionDatabasePath(),
      checkpointDatabasePath: await defaultCheckpointDatabasePath(),
    };
  }
}

export async function saveConfig(
  config: DeepAgentsCodeConfig,
  path?: string,
): Promise<void> {
  const configPath = path ?? (await resolveConfigPath());
  await mkdir(dirname(configPath), { recursive: true });
  await writeFile(configPath, JSON.stringify(config, null, 2), "utf8");
}

export function approvalPolicyFromConfig(
  config: DeepAgentsCodeConfig,
  cliAllowTools?: string[],
): ReturnType<typeof createApprovalPolicy> {
  const allowTools = cliAllowTools ?? [];
  if (config.approvalPolicy === "allowlist") {
    return createApprovalPolicy({ mode: "allowlist", allowTools });
  }
  if (config.approvalPolicy === "interactive") {
    return createApprovalPolicy({ mode: "interactive", allowTools });
  }
  return createApprovalPolicy({
    mode: cliAllowTools?.length ? "allowlist" : "interactive",
    allowTools,
  });
}

export type { ApprovalPolicy };
