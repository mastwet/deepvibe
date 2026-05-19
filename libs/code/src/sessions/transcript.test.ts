import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, afterEach } from "vitest";
import { TranscriptStore, transcriptToMarkdown } from "./transcript.js";

describe("TranscriptStore", () => {
  let dir: string;

  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it("appends and reads events", async () => {
    dir = await mkdtemp(join(tmpdir(), "dcode-tx-"));
    const store = new TranscriptStore("sess-1", dir);
    await store.append({
      type: "user.message",
      messageId: "m1",
      content: "hello",
    });
    const events = await store.readAll();
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("user.message");
  });

  it("exports markdown", () => {
    const md = transcriptToMarkdown([
      {
        type: "user.message",
        messageId: "m1",
        content: "hi",
      },
    ]);
    expect(md).toContain("## User");
    expect(md).toContain("hi");
  });
});
