import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SqliteSessionStore } from "./sqlite-store.js";
import { migrateJsonSessionsToSqlite } from "./migrate-json.js";

describe("migrateJsonSessionsToSqlite", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("imports legacy json session files once", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-migrate-"));
    const jsonDir = join(dir, "sessions");
    await mkdir(jsonDir, { recursive: true });
    const dbPath = join(dir, "sessions.db");
    const record = {
      version: 1,
      sessionId: "11111111-1111-1111-1111-111111111111",
      cwd: "/tmp/legacy",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    };
    await writeFile(
      join(jsonDir, `${record.sessionId}.json`),
      JSON.stringify(record),
      "utf8",
    );

    const store = new SqliteSessionStore(dbPath, jsonDir);
    const first = await migrateJsonSessionsToSqlite(store, jsonDir);
    const second = await migrateJsonSessionsToSqlite(store, jsonDir);

    expect(first).toBe(1);
    expect(second).toBe(0);
    const loaded = await store.get(record.sessionId);
    expect(loaded?.cwd).toBe("/tmp/legacy");
    store.close();
  });

  it("imports agent and gitBranch from legacy json", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-migrate-"));
    const jsonDir = join(dir, "sessions");
    await mkdir(jsonDir, { recursive: true });
    const dbPath = join(dir, "sessions.db");
    const record = {
      version: 1,
      sessionId: "22222222-2222-2222-2222-222222222222",
      cwd: "/tmp/legacy",
      agent: "deepvibe",
      gitBranch: "dev",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
    };
    await writeFile(
      join(jsonDir, `${record.sessionId}.json`),
      JSON.stringify(record),
      "utf8",
    );

    const store = new SqliteSessionStore(dbPath, jsonDir);
    await migrateJsonSessionsToSqlite(store, jsonDir);
    const loaded = await store.get(record.sessionId);
    expect(loaded?.agent).toBe("deepvibe");
    expect(loaded?.gitBranch).toBe("dev");
    store.close();
  });
});
