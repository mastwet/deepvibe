import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGACY_PACKAGE_NAME, PACKAGE_NAME } from "./constants.js";

export interface VersionCheckResult {
  current: string;
  latest?: string;
  updateAvailable: boolean;
  error?: string;
}

async function readPackageVersion(): Promise<string> {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 6; i++) {
    try {
      const raw = await readFile(join(dir, "package.json"), "utf8");
      const pkg = JSON.parse(raw) as { version?: string };
      if (pkg.version) return pkg.version;
    } catch {
      /* continue */
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return "0.0.0";
}

async function fetchLatestPackageVersion(
  name: string,
  signal: AbortSignal,
): Promise<string | undefined> {
  const res = await fetch(`https://registry.npmjs.org/${name}/latest`, {
    signal,
  });
  if (!res.ok) return undefined;
  const body = (await res.json()) as { version?: string };
  return body.version;
}

export async function checkForUpdates(
  timeoutMs = 4000,
): Promise<VersionCheckResult> {
  const current = await readPackageVersion();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let latest = await fetchLatestPackageVersion(
      PACKAGE_NAME,
      controller.signal,
    );
    if (!latest) {
      latest = await fetchLatestPackageVersion(
        LEGACY_PACKAGE_NAME,
        controller.signal,
      );
    }
    return {
      current,
      latest,
      updateAvailable: Boolean(latest && latest !== current),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { current, updateAvailable: false, error: message };
  } finally {
    clearTimeout(timer);
  }
}
