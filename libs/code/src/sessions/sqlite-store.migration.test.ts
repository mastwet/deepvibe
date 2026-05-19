import Database from "better-sqlite3";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SqliteSessionStore } from "./sqlite-store.js";

describe("SqliteSessionStore schema migration", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("adds agent and git_branch columns to legacy databases", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sqlite-migrate-"));
    const dbPath = join(dir, "sessions.db");
    const transcriptDir = join(dir, "transcripts");

    const legacy = new Database(dbPath);
    legacy.exec(`
      CREATE TABLE sessions (
        session_id TEXT PRIMARY KEY,
        version INTEGER NOT NULL,
        cwd TEXT NOT NULL,
        model TEXT,
        title TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
    legacy
      .prepare(
        `INSERT INTO sessions
         (session_id, version, cwd, model, title, created_at, updated_at)
         VALUES (?, 1, '/old', 'legacy-model', NULL, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
      )
      .run("legacy-session-id");
    legacy.close();

    const store = new SqliteSessionStore(dbPath, transcriptDir);
    const loaded = await store.get("legacy-session-id");
    expect(loaded?.model).toBe("legacy-model");

    const created = await store.create("/tmp/proj", {
      agent: "deepvibe",
      gitBranch: "main",
    });
    const withMeta = await store.get(created.sessionId);
    expect(withMeta?.agent).toBe("deepvibe");
    expect(withMeta?.gitBranch).toBe("main");

    store.close();
  });
});
