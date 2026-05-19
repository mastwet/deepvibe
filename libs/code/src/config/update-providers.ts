import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, extname } from "node:path";
import { parse, stringify } from "smol-toml";
import type { DeepAgentsCodeConfig } from "./types.js";
import type { ProviderConfig, ProviderId } from "../model/types.js";
import { normalizeProviderConfig } from "../model/provider-config.js";
import { resolveConfigPath } from "./paths.js";

function mergeProviderBlock(
  existing: ProviderConfig | undefined,
  patch: ProviderConfig,
): ProviderConfig {
  const next = { ...existing, ...normalizeProviderConfig(patch) };
  if (patch.baseURL === "" || patch.endpoint === "") {
    delete next.baseURL;
    delete next.endpoint;
  }
  return next;
}

/**
 * Patch `[providers.<name>]` in the user config file (TOML preferred).
 * Re-serializes the file; inline comments may be dropped on first save.
 */
export async function patchProviderConfig(
  provider: ProviderId,
  patch: ProviderConfig,
  configPath?: string,
): Promise<DeepAgentsCodeConfig> {
  const resolvedPath = configPath ?? (await resolveConfigPath());
  let doc: Record<string, unknown> = {};

  try {
    const raw = await readFile(resolvedPath, "utf8");
    doc =
      extname(resolvedPath).toLowerCase() === ".toml"
        ? (parse(raw) as Record<string, unknown>)
        : (JSON.parse(raw) as Record<string, unknown>);
  } catch {
    doc = {};
  }

  const providers =
    doc.providers && typeof doc.providers === "object"
      ? { ...(doc.providers as Record<string, ProviderConfig>) }
      : {};

  providers[provider] = mergeProviderBlock(providers[provider], patch);
  doc.providers = providers;

  const merged = doc as DeepAgentsCodeConfig;
  await mkdir(dirname(resolvedPath), { recursive: true });

  if (extname(resolvedPath).toLowerCase() === ".toml") {
    await writeFile(resolvedPath, stringify(doc), "utf8");
  } else {
    await writeFile(resolvedPath, JSON.stringify(merged, null, 2), "utf8");
  }

  return merged;
}
