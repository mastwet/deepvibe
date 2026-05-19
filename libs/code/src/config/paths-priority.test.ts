import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

describe("resolveConfigPath priority", () => {
  let tempHome: string;
  const prevHome = process.env.HOME;
  const prevUserProfile = process.env.USERPROFILE;

  beforeEach(async () => {
    tempHome = join(tmpdir(), `deepvibe-config-${Date.now()}`);
    await mkdir(tempHome, { recursive: true });
    process.env.HOME = tempHome;
    process.env.USERPROFILE = tempHome;
    vi.resetModules();
  });

  afterEach(async () => {
    if (prevHome === undefined) delete process.env.HOME;
    else process.env.HOME = prevHome;
    if (prevUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = prevUserProfile;
    await rm(join(tempHome, ".deepvibe"), { recursive: true, force: true });
    vi.resetModules();
  });

  it("prefers config.toml over config.json in preferred dir", async () => {
    const dir = join(tempHome, ".deepvibe");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "config.json"), '{"defaultModel":"json"}');
    await writeFile(join(dir, "config.toml"), 'defaultModel = "toml"');
    const { resolveConfigPath } = await import("./paths.js");
    const resolved = await resolveConfigPath();
    expect(resolved).toContain("config.toml");
  });
});
