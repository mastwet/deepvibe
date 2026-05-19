import { describe, expect, it } from "vitest";
import { eventsToPlainText } from "./summarize.js";

describe("eventsToPlainText", () => {
  it("aggregates assistant deltas", () => {
    const text = eventsToPlainText([
      { type: "user.message", messageId: "u1", content: "fix bug" },
      {
        type: "assistant.delta",
        messageId: "a1",
        delta: "I will ",
      },
      {
        type: "assistant.delta",
        messageId: "a1",
        delta: "help.",
      },
      { type: "assistant.completed", messageId: "a1" },
    ]);
    expect(text).toContain("[USER] fix bug");
    expect(text).toContain("[ASSISTANT] I will help.");
  });
});
