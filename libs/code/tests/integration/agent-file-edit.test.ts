import { describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createSandboxBackend } from "../../src/sandbox/factory.js";

describe("integration: agent file edit path", () => {
  it("writes a nested source file through local sandbox backend", async () => {
    const dir = await mkdtemp(join(tmpdir(), "dv-edit-"));
    try {
      const handle = await createSandboxBackend(dir);
      const backend = handle.backend as {
        write: (path: string, content: string) => Promise<unknown>;
        read: (path: string) => Promise<{ content?: string; error?: string }>;
      };
      await backend.write("src/app.ts", "export const x = 2;\n");
      const result = await backend.read("src/app.ts");
      expect(String(result.content ?? "")).toContain("export const x = 2");
      await handle.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
