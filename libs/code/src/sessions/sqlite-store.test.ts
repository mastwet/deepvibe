import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SqliteSessionStore } from "./sqlite-store.js";
import { transcriptPathFor } from "./transcript.js";
import { writeFile } from "node:fs/promises";

describe("SqliteSessionStore", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("creates, lists, and deletes sessions", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sqlite-"));
    const dbPath = join(dir, "sessions.db");
    const transcriptDir = join(dir, "transcripts");
    const store = new SqliteSessionStore(dbPath, transcriptDir);

    const created = await store.create("/tmp/proj", {
      model: "model-a",
      agent: "deepvibe",
      gitBranch: "main",
    });
    expect(created.sessionId).toBeTruthy();

    const listed = await store.list();
    expect(listed).toHaveLength(1);

    await store.setTitle(created.sessionId, "First message");
    const loaded = await store.get(created.sessionId);
    expect(loaded?.title).toBe("First message");
    expect(loaded?.agent).toBe("deepvibe");
    expect(loaded?.gitBranch).toBe("main");

    const transcript = transcriptPathFor(created.sessionId, transcriptDir);
    await writeFile(transcript, '{"type":"user.message"}\n', "utf8");
    expect(await store.delete(created.sessionId)).toBe(true);
    expect(await store.get(created.sessionId)).toBeUndefined();

    store.close();
  });
});
