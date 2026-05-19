import { describe, expect, it } from "vitest";
import { buildTranscriptRows } from "./transcript-items.js";
import { initialUIState } from "../runtime/reducer.js";

describe("buildTranscriptRows", () => {
  it("attaches tools under anchor message", () => {
    const state = {
      ...initialUIState("/tmp"),
      messages: [
        { id: "u1", role: "user" as const, content: "hi", streaming: false },
        {
          id: "a1",
          role: "assistant" as const,
          content: "ok",
          streaming: false,
        },
      ],
      toolCalls: {
        t1: {
          id: "t1",
          name: "read",
          args: {},
          status: "running" as const,
          output: "",
          expanded: false,
          anchorMessageId: "a1",
        },
      },
    };
    const rows = buildTranscriptRows(state);
    expect(rows).toHaveLength(3);
    expect(rows[2]?.item.kind).toBe("tools");
    if (rows[2]?.item.kind === "tools") {
      expect(rows[2].item.toolIds).toEqual(["t1"]);
    }
  });
});
