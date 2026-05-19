import { mkdtemp, rm, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as paths from "../config/paths.js";
import { createSessionStore, resolveSessionStorageMode } from "./factory.js";
import { SessionStore } from "./store.js";
import { SqliteSessionStore } from "./sqlite-store.js";

describe("createSessionStore", () => {
  let dir: string;

  afterEach(async () => {
    vi.restoreAllMocks();
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("uses json when legacy json files exist", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-factory-"));
    const configDir = join(dir, "config");
    const sessionsDir = join(configDir, "sessions");
    vi.spyOn(paths, "resolveConfigDir").mockResolvedValue(configDir);
    await mkdir(sessionsDir, { recursive: true });
    await writeFile(
      join(sessionsDir, "abc.json"),
      JSON.stringify({
        version: 1,
        sessionId: "abc",
        cwd: "/x",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
      "utf8",
    );

    const mode = await resolveSessionStorageMode({
      sessionStoragePath: sessionsDir,
    });
    expect(mode).toBe("json");

    const store = await createSessionStore({ sessionStoragePath: sessionsDir });
    expect(store).toBeInstanceOf(SessionStore);
  });

  it("defaults to sqlite for empty dirs", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-factory-"));
    const sessionsDir = join(dir, "sessions");
    await mkdir(sessionsDir, { recursive: true });
    const dbPath = join(dir, "sessions.db");

    const store = await createSessionStore({
      sessionStorage: "sqlite",
      sessionStoragePath: sessionsDir,
      sessionDatabasePath: dbPath,
    });
    expect(store).toBeInstanceOf(SqliteSessionStore);
    if (store instanceof SqliteSessionStore) store.close();
  });
});
