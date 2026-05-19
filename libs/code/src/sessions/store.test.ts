import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, afterEach } from "vitest";
import { SessionStore } from "./store.js";
import { transcriptPathFor } from "./transcript.js";

describe("SessionStore", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("creates, lists, and resumes sessions", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sessions-"));
    const store = new SessionStore(dir);
    const created = await store.create("/tmp/proj", { model: "test-model" });
    expect(created.sessionId).toBeTruthy();

    const listed = await store.list();
    expect(listed).toHaveLength(1);

    const latest = await store.latest();
    expect(latest?.sessionId).toBe(created.sessionId);

    await store.touch(created.sessionId);
    const loaded = await store.get(created.sessionId);
    expect(loaded?.updatedAt).not.toBe(created.updatedAt);
  });

  it("sets title once from first message", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sessions-"));
    const store = new SessionStore(dir);
    const created = await store.create("/tmp/proj");
    await store.setTitle(created.sessionId, "Hello world");
    const loaded = await store.get(created.sessionId);
    expect(loaded?.title).toBe("Hello world");
    await store.setTitle(created.sessionId, "Second title");
    const again = await store.get(created.sessionId);
    expect(again?.title).toBe("Hello world");
  });

  it("persists agent and gitBranch on create", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sessions-"));
    const store = new SessionStore(dir);
    const created = await store.create("/tmp/proj", {
      model: "m1",
      agent: "deepvibe",
      gitBranch: "feat/w2-schema",
    });
    const loaded = await store.get(created.sessionId);
    expect(loaded?.agent).toBe("deepvibe");
    expect(loaded?.gitBranch).toBe("feat/w2-schema");
    expect(loaded?.model).toBe("m1");
  });

  it("deletes session json and transcript files", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-sessions-"));
    const store = new SessionStore(dir);
    const created = await store.create("/tmp/proj");
    const transcript = transcriptPathFor(created.sessionId, dir);
    await writeFile(transcript, '{"type":"user.message"}\n', "utf8");
    const ok = await store.delete(created.sessionId);
    expect(ok).toBe(true);
    expect(await store.get(created.sessionId)).toBeUndefined();
    await expect(readFile(transcript, "utf8")).rejects.toThrow();
  });
});
