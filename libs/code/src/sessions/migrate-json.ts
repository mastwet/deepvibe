import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { SessionRecord } from "./types.js";
import type { SqliteSessionStore } from "./sqlite-store.js";

/**
 * Import legacy `sessions/*.json` metadata into SQLite (idempotent).
 */
export async function migrateJsonSessionsToSqlite(
  store: SqliteSessionStore,
  jsonDir: string,
): Promise<number> {
  let imported = 0;
  let files: string[];
  try {
    files = await readdir(jsonDir);
  } catch {
    return 0;
  }

  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    try {
      const raw = await readFile(join(jsonDir, file), "utf8");
      const record = JSON.parse(raw) as SessionRecord;
      if (!record.sessionId) continue;
      if (await store.get(record.sessionId)) continue;
      store.insertRecord(record);
      imported += 1;
    } catch {
      // skip corrupt
    }
  }
  return imported;
}
