import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, afterEach } from "vitest";
import { discoverMemoryPaths } from "./discover.js";

describe("discoverMemoryPaths", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("finds AGENTS.md in project root", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-ctx-"));
    await writeFile(join(dir, "AGENTS.md"), "# Project rules\n", "utf8");
    const paths = await discoverMemoryPaths(dir);
    expect(paths.some((p) => p.endsWith("AGENTS.md"))).toBe(true);
  });
});
