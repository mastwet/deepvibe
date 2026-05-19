import { mkdir, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import { parse } from "smol-toml";
import { patchProviderConfig } from "./update-providers.js";

describe("patchProviderConfig", () => {
  let dir = "";

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
    dir = "";
  });

  it("writes baseURL to config.toml", async () => {
    dir = join(tmpdir(), `deepvibe-cfg-${Date.now()}`);
    await mkdir(dir, { recursive: true });
    const configPath = join(dir, "config.toml");

    await patchProviderConfig(
      "openai",
      { baseURL: "https://custom.openai.proxy/v1" },
      configPath,
    );

    const raw = await readFile(configPath, "utf8");
    const doc = parse(raw) as {
      providers?: { openai?: { baseURL?: string } };
    };
    expect(doc.providers?.openai?.baseURL).toBe(
      "https://custom.openai.proxy/v1",
    );

  });
});
