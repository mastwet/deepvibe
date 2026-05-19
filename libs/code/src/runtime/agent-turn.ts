import type { Command } from "@langchain/langgraph";
import type { HumanMessage, HITLRequest } from "langchain";
import { ToolMessage } from "@langchain/core/messages";
import { createDeepAgent } from "deepagents"; // type-only surface for stream agent
import type { ModelPricing } from "../config/types.js";
import type { UIEvent } from "./events.js";
import {
  createStreamAdapterState,
  finalizeAssistant,
  mapMessageChunkToEvents,
  type StreamAdapterState,
} from "./stream-adapter.js";
import { extractTokenUsage } from "./usage.js";
import { extractSummarizationNotice } from "./summarization-detect.js";
import { parseTaskToolArgs } from "./subagent-args.js";
import { describeToolCall } from "../approvals/descriptions.js";
import { estimateUsageCostUsd } from "./usage-cost.js";

type DeepAgent = ReturnType<typeof createDeepAgent>;
type AgentConfig = { configurable: { thread_id: string }; callbacks?: object[] };
type AgentInput = { messages: HumanMessage[] } | Command;

export interface StreamAgentTurnOptions {
  modelId?: string;
  modelPricing?: Record<string, ModelPricing>;
}

function parseAgentStreamChunk(chunk: unknown):
  | { namespace: string[]; mode: string; data: unknown }
  | undefined {
  if (!Array.isArray(chunk)) return undefined;

  if (chunk.length === 3) {
    const nsRaw = chunk[0];
    const namespace = Array.isArray(nsRaw)
      ? nsRaw.map(String)
      : nsRaw != null && nsRaw !== ""
        ? [String(nsRaw)]
        : [];
    return { namespace, mode: String(chunk[1]), data: chunk[2] };
  }

  if (chunk.length === 2) {
    return { namespace: [], mode: String(chunk[0]), data: chunk[1] };
  }

  return undefined;
}

function namespaceKey(namespace: string[]): string {
  return namespace.join("/");
}

export async function streamAgentTurn(
  agent: DeepAgent,
  input: AgentInput,
  config: AgentConfig,
  shouldStop: () => boolean,
  onEvent: (event: UIEvent) => Promise<void>,
  options: StreamAgentTurnOptions = {},
): Promise<StreamAdapterState> {
  const streamState = createStreamAdapterState();
  let lastSummarizationCutoff: number | undefined;
  const namespaceToSubagent = new Map<string, string>();
  let lastTaskToolCallId: string | undefined;

  const stream = await agent.stream(input, {
    streamMode: ["messages", "values"],
    subgraphs: true,
    ...config,
  });

  for await (const chunk of stream) {
    if (shouldStop()) return streamState;

    const parsed = parseAgentStreamChunk(chunk);
    if (!parsed) continue;

    const { namespace, mode, data } = parsed;
    const nsKey = namespaceKey(namespace);
    const inSubgraph = nsKey.length > 0;

    if (mode === "values") {
      const notice = extractSummarizationNotice(data);
      if (
        notice &&
        notice.cutoffIndex !== lastSummarizationCutoff
      ) {
        lastSummarizationCutoff = notice.cutoffIndex;
        await onEvent({
          type: "session.summarized",
          cutoffIndex: notice.cutoffIndex,
          historyFilePath: notice.historyFilePath,
          detail: notice.historyFilePath
            ? `History offloaded to ${notice.historyFilePath}`
            : `Summarized at message ${notice.cutoffIndex}`,
        });
      }
      continue;
    }

    if (mode !== "messages") continue;

    const messageChunk = data;
    const message = Array.isArray(messageChunk)
      ? messageChunk[0]
      : messageChunk;

    if (inSubgraph && lastTaskToolCallId && !namespaceToSubagent.has(nsKey)) {
      namespaceToSubagent.set(nsKey, lastTaskToolCallId);
    }

    const subagentRunId = inSubgraph
      ? namespaceToSubagent.get(nsKey)
      : undefined;

    if (subagentRunId) {
      if (
        ToolMessage.isInstance(message) &&
        message.name === "task"
      ) {
        const output = message.text ?? "";
        await onEvent({
          type: "subagent.completed",
          subagentRunId,
          output,
        });
        continue;
      }

      for (const ev of mapMessageChunkToEvents(message, streamState)) {
        if (ev.type === "assistant.delta") {
          await onEvent({
            type: "subagent.delta",
            subagentRunId,
            delta: ev.delta,
          });
        }
      }

      const usage = extractTokenUsage(message);
      if (usage && options.modelId) {
        const estimatedCostUsd = estimateUsageCostUsd(
          usage,
          options.modelId,
          options.modelPricing,
        );
        await onEvent({
          type: "runtime.usage",
          ...usage,
          ...(estimatedCostUsd !== undefined
            ? { estimatedCostUsd }
            : {}),
        });
      }
      continue;
    }

    for (const ev of mapMessageChunkToEvents(message, streamState)) {
      if (ev.type === "tool.started" && ev.name === "task") {
        const taskArgs = parseTaskToolArgs(ev.args);
        const description =
          taskArgs.description ??
          taskArgs.prompt ??
          describeToolCall("task", ev.args);
        lastTaskToolCallId = ev.toolCallId;
        await onEvent({
          ...ev,
          description: describeToolCall("task", ev.args),
        });
        await onEvent({
          type: "subagent.started",
          subagentRunId: ev.toolCallId,
          parentToolCallId: ev.toolCallId,
          agentType: taskArgs.subagentType,
          description,
        });
        continue;
      }

      if (ev.type === "tool.completed" && ev.toolCallId === lastTaskToolCallId) {
        await onEvent(ev);
        await onEvent({
          type: "subagent.completed",
          subagentRunId: ev.toolCallId,
          output: ev.output,
        });
        lastTaskToolCallId = undefined;
        continue;
      }

      if (ev.type === "tool.failed" && ev.toolCallId === lastTaskToolCallId) {
        await onEvent(ev);
        await onEvent({
          type: "subagent.failed",
          subagentRunId: ev.toolCallId,
          error: ev.error,
        });
        lastTaskToolCallId = undefined;
        continue;
      }

      await onEvent(ev);
    }

    const usage = extractTokenUsage(message);
    if (usage) {
      const estimatedCostUsd = options.modelId
        ? estimateUsageCostUsd(
            usage,
            options.modelId,
            options.modelPricing,
          )
        : undefined;
      await onEvent({
        type: "runtime.usage",
        ...usage,
        ...(estimatedCostUsd !== undefined ? { estimatedCostUsd } : {}),
      });
    }
  }

  const done = finalizeAssistant(streamState);
  if (done) await onEvent(done);

  return streamState;
}

/** Read HITL payload from graph state after a stream pauses. */
export async function extractHitlRequest(
  agent: DeepAgent,
  config: AgentConfig,
): Promise<HITLRequest | undefined> {
  const snapshot = await agent.graph.getState(config);
  for (const task of snapshot.tasks) {
    for (const intr of task.interrupts) {
      const value = (intr as { value?: unknown }).value;
      if (
        value &&
        typeof value === "object" &&
        "actionRequests" in (value as object)
      ) {
        return value as HITLRequest;
      }
    }
  }
  return undefined;
}
