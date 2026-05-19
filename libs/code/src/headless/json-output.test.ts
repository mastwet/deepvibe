import { describe, expect, it } from "vitest";
import { buildHeadlessJsonOutput } from "./json-output.js";
import type { UIEvent } from "../runtime/events.js";

describe("buildHeadlessJsonOutput", () => {
  it("extracts final assistant message and trace URL", () => {
    const events: UIEvent[] = [
      {
        type: "session.started",
        sessionId: "s1",
        cwd: "/tmp",
        model: "demo-model",
      },
      { type: "assistant.delta", messageId: "m1", delta: "Hello " },
      { type: "assistant.delta", messageId: "m1", delta: "world" },
      {
        type: "assistant.completed",
        messageId: "m1",
        content: "Hello world",
      },
      {
        type: "runtime.status",
        status: "completed",
        traceUrl: "https://smith.langchain.com/trace/abc",
      },
    ];

    const out = buildHeadlessJsonOutput(0, events);
    expect(out.status).toBe("completed");
    expect(out.finalMessage).toBe("Hello world");
    expect(out.sessionId).toBe("s1");
    expect(out.traceUrl).toBe("https://smith.langchain.com/trace/abc");
    expect(out.events).toHaveLength(events.length);
  });
});
