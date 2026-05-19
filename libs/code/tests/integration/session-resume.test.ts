import { describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SessionStore } from "../../src/sessions/store.js";

describe("integration: session resume metadata", () => {
  it("creates and retrieves a session record", async () => {
    const dir = await mkdtemp(join(tmpdir(), "dv-sessions-"));
    try {
      const store = new SessionStore(dir);
      const created = await store.create("/project", {
        model: "demo",
        agent: "agent",
        gitBranch: "main",
      });
      const loaded = await store.get(created.sessionId);
      expect(loaded?.cwd).toBe("/project");
      expect(loaded?.agent).toBe("agent");
      expect(loaded?.gitBranch).toBe("main");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
