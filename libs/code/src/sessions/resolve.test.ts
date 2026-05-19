import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { SessionStore } from "./store.js";
import { resolveSessionRecord } from "./resolve.js";

describe("resolveSessionRecord", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("resolves by unique prefix", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-resolve-"));
    const store = new SessionStore(dir);
    const created = await store.create("/tmp/a");
    const prefix = created.sessionId.slice(0, 8);
    const resolved = await resolveSessionRecord(store, prefix);
    expect(resolved?.sessionId).toBe(created.sessionId);
  });

  it("returns latest when id omitted", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-resolve-"));
    const store = new SessionStore(dir);
    const first = await store.create("/tmp/a");
    await new Promise((r) => setTimeout(r, 5));
    const second = await store.create("/tmp/b");
    const latest = await resolveSessionRecord(store);
    expect(latest?.sessionId).toBe(second.sessionId);
    expect(latest?.sessionId).not.toBe(first.sessionId);
  });
});
