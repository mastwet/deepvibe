import { describe, expect, it } from "vitest";
import {
  compactTranscriptEvents,
  compactTranscriptSummary,
} from "./compact.js";
import type { UIEvent } from "../runtime/events.js";

describe("compactTranscriptEvents", () => {
  it("retains recent user messages and drops old ones", () => {
    const events: UIEvent[] = [
      { type: "session.started", sessionId: "s1", cwd: "/tmp" },
      ...Array.from({ length: 5 }, (_, i) => ({
        type: "user.message" as const,
        messageId: `u${i}`,
        content: `msg ${i}`,
      })),
    ];
    const compacted = compactTranscriptEvents(events, {
      maxUserMessages: 2,
    });
    const users = compacted.filter((e) => e.type === "user.message");
    expect(users).toHaveLength(2);
    expect(users[0]?.type === "user.message" && users[0].content).toBe(
      "msg 3",
    );
  });

  it("builds summary stats", () => {
    const summary = compactTranscriptSummary([
      { type: "user.message", messageId: "u1", content: "hi" },
      {
        type: "tool.completed",
        toolCallId: "t1",
        output: "ok",
      },
    ]);
    expect(summary).toContain("User messages: 1");
    expect(summary).toContain("Tool completions: 1");
  });
});
