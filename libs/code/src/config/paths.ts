import { access } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/** Preferred config root for new installs. */
export const PREFERRED_CONFIG_DIR = join(homedir(), ".deepvibe");

/** Legacy config root (still read when present). */
export const LEGACY_CONFIG_DIR = join(homedir(), ".deepagents-js");

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve active config directory: prefer `~/.deepvibe`, fall back to `~/.deepagents-js`.
 */
export async function resolveConfigDir(): Promise<string> {
  if (
    (await pathExists(join(PREFERRED_CONFIG_DIR, "config.toml"))) ||
    (await pathExists(join(PREFERRED_CONFIG_DIR, "config.json")))
  ) {
    return PREFERRED_CONFIG_DIR;
  }
  if (await pathExists(PREFERRED_CONFIG_DIR)) {
    return PREFERRED_CONFIG_DIR;
  }
  if (
    (await pathExists(join(LEGACY_CONFIG_DIR, "config.toml"))) ||
    (await pathExists(join(LEGACY_CONFIG_DIR, "config.json")))
  ) {
    return LEGACY_CONFIG_DIR;
  }
  if (await pathExists(LEGACY_CONFIG_DIR)) {
    return LEGACY_CONFIG_DIR;
  }
  return PREFERRED_CONFIG_DIR;
}

export async function resolveConfigPath(): Promise<string> {
  const preferredToml = join(PREFERRED_CONFIG_DIR, "config.toml");
  if (await pathExists(preferredToml)) return preferredToml;
  const preferredJson = join(PREFERRED_CONFIG_DIR, "config.json");
  if (await pathExists(preferredJson)) return preferredJson;
  const legacyToml = join(LEGACY_CONFIG_DIR, "config.toml");
  if (await pathExists(legacyToml)) return legacyToml;
  const legacyJson = join(LEGACY_CONFIG_DIR, "config.json");
  if (await pathExists(legacyJson)) return legacyJson;
  return preferredToml;
}

export async function defaultMcpConfigPath(): Promise<string> {
  return join(await resolveConfigDir(), "mcp.json");
}

export async function defaultMcpTrustPath(): Promise<string> {
  return join(await resolveConfigDir(), "mcp-trusted.json");
}

export async function defaultSessionsDir(): Promise<string> {
  return join(await resolveConfigDir(), "sessions");
}

export async function defaultSessionDatabasePath(): Promise<string> {
  return join(await resolveConfigDir(), "sessions.db");
}

export async function defaultCheckpointDatabasePath(): Promise<string> {
  return join(await resolveConfigDir(), "checkpoints.db");
}

export async function defaultMcpOAuthDir(): Promise<string> {
  return join(await resolveConfigDir(), "mcp-oauth");
}
