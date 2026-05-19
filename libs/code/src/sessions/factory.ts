import { access, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { DeepAgentsCodeConfig } from "../config/types.js";
import type { SessionStorageMode } from "../config/types.js";
import {
  defaultSessionDatabasePath,
  defaultSessionsDir,
  resolveConfigDir,
} from "../config/paths.js";
import { SessionStore } from "./store.js";
import { SqliteSessionStore } from "./sqlite-store.js";
import { migrateJsonSessionsToSqlite } from "./migrate-json.js";
import type { ISessionStore } from "./store-types.js";

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function resolveSessionStorageMode(
  config: DeepAgentsCodeConfig,
): Promise<SessionStorageMode> {
  if (config.sessionStorage === "json" || config.sessionStorage === "sqlite") {
    return config.sessionStorage;
  }

  const configDir = await resolveConfigDir();
  if (await pathExists(join(configDir, "sessions.db"))) {
    return "sqlite";
  }

  const jsonDir = config.sessionStoragePath ?? (await defaultSessionsDir());
  try {
    const files = await readdir(jsonDir);
    if (files.some((f) => f.endsWith(".json"))) {
      return "json";
    }
  } catch {
    /* empty */
  }

  return "sqlite";
}

export async function createSessionStore(
  config: DeepAgentsCodeConfig,
): Promise<ISessionStore> {
  const mode = await resolveSessionStorageMode(config);
  const transcriptDir = config.sessionStoragePath ?? (await defaultSessionsDir());

  if (mode === "json") {
    return new SessionStore(transcriptDir);
  }

  const dbPath = config.sessionDatabasePath ?? (await defaultSessionDatabasePath());
  const store = new SqliteSessionStore(dbPath, transcriptDir);
  await store.ensureReady();
  await migrateJsonSessionsToSqlite(store, transcriptDir);
  return store;
}
