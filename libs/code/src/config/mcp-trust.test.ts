import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, afterEach } from "vitest";
import { loadMcpTrust, trustFingerprint } from "./mcp-trust.js";

describe("mcp trust store", () => {
  let path: string;

  afterEach(async () => {
    if (path) await rm(path, { recursive: true, force: true });
  });

  it("persists trusted fingerprints", async () => {
    const dir = await mkdtemp(join(tmpdir(), "mcp-trust-"));
    path = join(dir, "trusted.json");
    await trustFingerprint("abc123", path);
    const loaded = await loadMcpTrust(path);
    expect(loaded.has("abc123")).toBe(true);
    const raw = JSON.parse(await readFile(path, "utf8")) as {
      trustedFingerprints: string[];
    };
    expect(raw.trustedFingerprints).toContain("abc123");
  });
});
