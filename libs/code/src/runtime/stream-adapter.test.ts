import { describe, expect, it } from "vitest";
import { AIMessageChunk } from "@langchain/core/messages";
import {
  createStreamAdapterState,
  finalizeAssistant,
  mapMessageChunkToEvents,
} from "./stream-adapter.js";

describe("mapMessageChunkToEvents", () => {
  it("maps assistant text deltas", () => {
    const state = createStreamAdapterState();
    const chunk = new AIMessageChunk({ content: "Hi" });
    const events = [...mapMessageChunkToEvents(chunk, state)];
    expect(events).toHaveLength(1);
    expect(events[0]?.type).toBe("assistant.delta");
    if (events[0]?.type === "assistant.delta") {
      expect(events[0].delta).toBe("Hi");
    }
    const done = finalizeAssistant(state);
    expect(done?.type).toBe("assistant.completed");
  });
});
