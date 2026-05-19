import type { SessionRecord } from "./types.js";

/** Session metadata store (JSON files or SQLite). Transcripts stay as JSONL on disk. */
export interface ISessionStore {
  readonly transcriptDir: string;
  create(cwd: string, model?: string): Promise<SessionRecord>;
  get(sessionId: string): Promise<SessionRecord | undefined>;
  touch(sessionId: string): Promise<void>;
  setTitle(sessionId: string, title: string): Promise<void>;
  delete(sessionId: string): Promise<boolean>;
  list(): Promise<SessionRecord[]>;
  latest(): Promise<SessionRecord | undefined>;
}
