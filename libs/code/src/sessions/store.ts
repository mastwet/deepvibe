import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { SessionCreateOptions, SessionRecord } from "./types.js";
import type { ISessionStore } from "./store-types.js";
import { DEFAULT_CONFIG_DIR } from "../config/loader.js";
import { transcriptPathFor } from "./transcript.js";

export const DEFAULT_SESSIONS_DIR = join(
  DEFAULT_CONFIG_DIR,
  "sessions",
);

/** JSON-file session metadata store (legacy). */
export class SessionStore implements ISessionStore {
  constructor(private readonly dir: string = DEFAULT_SESSIONS_DIR) {}

  get transcriptDir(): string {
    return this.dir;
  }

  private pathFor(id: string): string {
    return join(this.dir, `${id}.json`);
  }

  async ensureDir(): Promise<void> {
    await mkdir(this.dir, { recursive: true });
  }

  async create(
    cwd: string,
    options: SessionCreateOptions = {},
  ): Promise<SessionRecord> {
    await this.ensureDir();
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
    await writeFile(
      this.pathFor(record.sessionId),
      JSON.stringify(record, null, 2),
      "utf8",
    );
    return record;
  }

  async get(sessionId: string): Promise<SessionRecord | undefined> {
    try {
      const raw = await readFile(this.pathFor(sessionId), "utf8");
      return JSON.parse(raw) as SessionRecord;
    } catch {
      return undefined;
    }
  }

  async touch(sessionId: string): Promise<void> {
    const record = await this.get(sessionId);
    if (!record) return;
    record.updatedAt = new Date().toISOString();
    await writeFile(
      this.pathFor(sessionId),
      JSON.stringify(record, null, 2),
      "utf8",
    );
  }

  async setTitle(sessionId: string, title: string): Promise<void> {
    const record = await this.get(sessionId);
    if (!record || record.title) return;
    const snippet =
      title.length > 80 ? `${title.slice(0, 77)}…` : title;
    record.title = snippet;
    record.updatedAt = new Date().toISOString();
    await writeFile(
      this.pathFor(sessionId),
      JSON.stringify(record, null, 2),
      "utf8",
    );
  }

  async delete(sessionId: string): Promise<boolean> {
    const record = await this.get(sessionId);
    if (!record) return false;
    try {
      await unlink(this.pathFor(sessionId));
      const mainTranscript = transcriptPathFor(sessionId, this.dir);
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
    await this.ensureDir();
    const files = await readdir(this.dir);
    const records: SessionRecord[] = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await readFile(join(this.dir, file), "utf8");
        records.push(JSON.parse(raw) as SessionRecord);
      } catch {
        // skip corrupt
      }
    }
    return records.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  async latest(): Promise<SessionRecord | undefined> {
    const all = await this.list();
    return all[0];
  }
}
