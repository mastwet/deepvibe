import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { join } from "node:path";
import { defaultMcpTrustPath, PREFERRED_CONFIG_DIR } from "./paths.js";

/** Static default path (preferred dir); use `loadMcpTrust()` for legacy fallback. */
export const DEFAULT_MCP_TRUST_PATH = join(
  PREFERRED_CONFIG_DIR,
  "mcp-trusted.json",
);

export interface McpTrustStore {
  trustedFingerprints: string[];
}

export async function loadMcpTrust(path?: string): Promise<Set<string>> {
  const resolved = path ?? (await defaultMcpTrustPath());
  try {
    const raw = await readFile(resolved, "utf8");
    const data = JSON.parse(raw) as McpTrustStore;
    return new Set(data.trustedFingerprints ?? []);
  } catch {
    return new Set();
  }
}

export async function saveMcpTrust(
  trusted: Set<string>,
  path?: string,
): Promise<void> {
  const resolved = path ?? (await defaultMcpTrustPath());
  await mkdir(dirname(resolved), { recursive: true });
  const payload: McpTrustStore = {
    trustedFingerprints: [...trusted],
  };
  await writeFile(resolved, JSON.stringify(payload, null, 2), "utf8");
}

export async function trustFingerprint(
  fingerprint: string,
  path?: string,
): Promise<void> {
  const trusted = await loadMcpTrust(path);
  trusted.add(fingerprint);
  await saveMcpTrust(trusted, path);
}
