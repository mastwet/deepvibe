import { describe, expect, it } from "vitest";
import { initialUIState, reduceUIState } from "./reducer.js";

describe("reduceUIState snapshots", () => {
  it("matches initial UI state shape", () => {
    expect(initialUIState("/tmp/project")).toMatchInlineSnapshot(`
      {
        "activeAgent": "agent",
        "approvalHistory": [],
        "cwd": "/tmp/project",
        "messages": [],
        "model": "demo-model",
        "runtimeStatus": "idle",
        "showAgentPicker": false,
        "showCommandPalette": false,
        "showModelPicker": false,
        "showSessionPicker": false,
        "tokenPlaceholder": "—",
        "toolCalls": {},
      }
    `);
  });

  it("matches state after session start and assistant stream", () => {
    let state = initialUIState("/tmp/project");
    state = reduceUIState(state, {
      type: "session.started",
      sessionId: "snap-1",
      cwd: "/tmp/project",
      model: "gpt-demo",
    });
    state = reduceUIState(state, {
      type: "assistant.delta",
      messageId: "a1",
      delta: "Hi",
    });
    state = reduceUIState(state, {
      type: "assistant.completed",
      messageId: "a1",
    });

    expect({
      sessionId: state.sessionId,
      model: state.model,
      messages: state.messages,
      runtimeStatus: state.runtimeStatus,
    }).toMatchInlineSnapshot(`
      {
        "messages": [
          {
            "content": "Hi",
            "id": "a1",
            "role": "assistant",
            "streaming": false,
          },
        ],
        "model": "gpt-demo",
        "runtimeStatus": "idle",
        "sessionId": "snap-1",
      }
    `);
  });
});
