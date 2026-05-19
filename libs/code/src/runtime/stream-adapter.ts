import { AIMessageChunk, ToolMessage } from "@langchain/core/messages";
import type { UIEvent } from "./events.js";
import { randomUUID } from "node:crypto";

export interface StreamAdapterState {
  assistantMessageId?: string;
  toolIds: Map<string, string>;
}

export function createStreamAdapterState(): StreamAdapterState {
  return { toolIds: new Map() };
}

/**
 * Map LangGraph message stream chunks to normalized UI events.
 */
export function* mapMessageChunkToEvents(
  message: unknown,
  state: StreamAdapterState,
): Generator<UIEvent> {
  if (AIMessageChunk.isInstance(message)) {
    if (message.tool_call_chunks?.length) {
      for (const tc of message.tool_call_chunks) {
        const callId = tc.id ?? tc.index?.toString() ?? randomUUID();
        if (tc.name && !state.toolIds.has(callId)) {
          const toolCallId = randomUUID();
          state.toolIds.set(callId, toolCallId);
          let args: unknown = {};
          if (tc.args) {
            try {
              args = JSON.parse(tc.args);
            } catch {
              args = { raw: tc.args };
            }
          }
          yield {
            type: "tool.started",
            toolCallId,
            name: tc.name,
            args,
          };
        }
      }
      return;
    }

    if (message.text) {
      if (!state.assistantMessageId) {
        state.assistantMessageId = randomUUID();
      }
      yield {
        type: "assistant.delta",
        messageId: state.assistantMessageId,
        delta: message.text,
      };
    }
    return;
  }

  if (ToolMessage.isInstance(message)) {
    const toolCallId =
      [...state.toolIds.values()].at(-1) ?? randomUUID();
    const output = message.text ?? "";
    yield {
      type: "tool.completed",
      toolCallId,
      output,
    };
  }
}

export function finalizeAssistant(
  state: StreamAdapterState,
): UIEvent | undefined {
  if (!state.assistantMessageId) return undefined;
  return {
    type: "assistant.completed",
    messageId: state.assistantMessageId,
  };
}
