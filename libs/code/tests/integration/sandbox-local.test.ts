import { describe, expect, it } from "vitest";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createSandboxBackend } from "../../src/sandbox/factory.js";

describe("integration: local sandbox file ops", () => {
  it("writes and reads via FilesystemBackend", async () => {
    const dir = await mkdtemp(join(tmpdir(), "dv-sandbox-"));
    try {
      const handle = await createSandboxBackend(dir, { provider: "local" });
      const backend = handle.backend as {
        write: (path: string, content: string) => Promise<unknown>;
        read: (path: string) => Promise<{ content?: string; error?: string }>;
      };
      await backend.write("hello.txt", "world");
      const readResult = await backend.read("hello.txt");
      expect(readResult.error).toBeUndefined();
      expect(String(readResult.content ?? "")).toContain("world");
      const disk = await readFile(join(dir, "hello.txt"), "utf8");
      expect(disk).toBe("world");
      await handle.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
