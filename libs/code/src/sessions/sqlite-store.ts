import Database from "better-sqlite3";
import { mkdir, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import { randomUUID } from "node:crypto";
import type { SessionCreateOptions, SessionRecord } from "./types.js";
import type { ISessionStore } from "./store-types.js";
import { transcriptPathFor } from "./transcript.js";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  version INTEGER NOT NULL,
  cwd TEXT NOT NULL,
  model TEXT,
  agent TEXT,
  git_branch TEXT,
  title TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_updated ON sessions(updated_at DESC);
`;

type Row = {
  session_id: string;
  version: number;
  cwd: string;
  model: string | null;
  agent: string | null;
  git_branch: string | null;
  title: string | null;
  created_at: string;
  updated_at: string;
};

function migrateSessionsSchema(db: Database.Database): void {
  const columns = db
    .prepare(`PRAGMA table_info(sessions)`)
    .all() as { name: string }[];
  const names = new Set(columns.map((c) => c.name));
  if (!names.has("agent")) {
    db.exec(`ALTER TABLE sessions ADD COLUMN agent TEXT`);
  }
  if (!names.has("git_branch")) {
    db.exec(`ALTER TABLE sessions ADD COLUMN git_branch TEXT`);
  }
}

function rowToRecord(row: Row): SessionRecord {
  return {
    version: 1,
    sessionId: row.session_id,
    cwd: row.cwd,
    model: row.model ?? undefined,
    agent: row.agent ?? undefined,
    gitBranch: row.git_branch ?? undefined,
    title: row.title ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteSessionStore implements ISessionStore {
  private readonly db: Database.Database;

  constructor(
    private readonly dbPath: string,
    readonly transcriptDir: string,
  ) {
    this.db = new Database(dbPath);
    this.db.exec(SCHEMA);
    migrateSessionsSchema(this.db);
  }

  async ensureReady(): Promise<void> {
    await mkdir(dirname(this.dbPath), { recursive: true });
    await mkdir(this.transcriptDir, { recursive: true });
  }

  insertRecord(record: SessionRecord): void {
    this.db
      .prepare(
        `INSERT OR REPLACE INTO sessions
         (session_id, version, cwd, model, agent, git_branch, title, created_at, updated_at)
         VALUES (@sessionId, @version, @cwd, @model, @agent, @gitBranch, @title, @createdAt, @updatedAt)`,
      )
      .run({
        sessionId: record.sessionId,
        version: record.version,
        cwd: record.cwd,
        model: record.model ?? null,
        agent: record.agent ?? null,
        gitBranch: record.gitBranch ?? null,
        title: record.title ?? null,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      });
  }

  async create(
    cwd: string,
    options: SessionCreateOptions = {},
  ): Promise<SessionRecord> {
    await this.ensureReady();
    const now = new Date().toISOString();
    const record: SessionRecord = {
      version: 1,
      sessionId: randomUUID(),
      cwd,
      model: options.model,
      agent: options.agent,
      gitBranch: options.gitBranch,
      createdAt: now,
      updatedAt: now,
    };
    this.insertRecord(record);
    return record;
  }

  async get(sessionId: string): Promise<SessionRecord | undefined> {
    const row = this.db
      .prepare(`SELECT * FROM sessions WHERE session_id = ?`)
      .get(sessionId) as Row | undefined;
    return row ? rowToRecord(row) : undefined;
  }

  async touch(sessionId: string): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare(`UPDATE sessions SET updated_at = ? WHERE session_id = ?`)
      .run(now, sessionId);
  }

  async setTitle(sessionId: string, title: string): Promise<void> {
    const record = await this.get(sessionId);
    if (!record || record.title) return;
    const snippet = title.length > 80 ? `${title.slice(0, 77)}…` : title;
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE sessions SET title = ?, updated_at = ? WHERE session_id = ?`,
      )
      .run(snippet, now, sessionId);
  }

  async delete(sessionId: string): Promise<boolean> {
    const record = await this.get(sessionId);
    if (!record) return false;
    try {
      const result = this.db
        .prepare(`DELETE FROM sessions WHERE session_id = ?`)
        .run(sessionId);
      if (result.changes === 0) return false;
      const mainTranscript = transcriptPathFor(sessionId, this.transcriptDir);
      await unlink(mainTranscript).catch(() => undefined);
      await unlink(mainTranscript.replace(".jsonl", ".compact.jsonl")).catch(
        () => undefined,
      );
      await unlink(`${mainTranscript}.bak`).catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }

  async list(): Promise<SessionRecord[]> {
    await this.ensureReady();
    const rows = this.db
      .prepare(`SELECT * FROM sessions ORDER BY updated_at DESC`)
      .all() as Row[];
    return rows.map(rowToRecord);
  }

  async latest(): Promise<SessionRecord | undefined> {
    const all = await this.list();
    return all[0];
  }

  close(): void {
    this.db.close();
  }
}
