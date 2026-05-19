import { describe, expect, it } from "vitest";
import { initialUIState, reduceUIState } from "./reducer.js";

describe("reduceUIState", () => {
  const base = initialUIState("/tmp/project");

  it("handles session.started", () => {
    const next = reduceUIState(base, {
      type: "session.started",
      sessionId: "s1",
      cwd: "/tmp/project",
      model: "gpt-demo",
    });
    expect(next.sessionId).toBe("s1");
    expect(next.model).toBe("gpt-demo");
  });

  it("streams assistant deltas into one message", () => {
    let state = base;
    state = reduceUIState(state, {
      type: "assistant.delta",
      messageId: "a1",
      delta: "Hel",
    });
    state = reduceUIState(state, {
      type: "assistant.delta",
      messageId: "a1",
      delta: "lo",
    });
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0]?.content).toBe("Hello");
    expect(state.messages[0]?.streaming).toBe(true);

    state = reduceUIState(state, {
      type: "assistant.completed",
      messageId: "a1",
    });
    expect(state.messages[0]?.streaming).toBe(false);
  });

  it("tracks tool lifecycle", () => {
    let state = reduceUIState(base, {
      type: "tool.started",
      toolCallId: "t1",
      name: "grep",
      args: { pattern: "foo" },
    });
    state = reduceUIState(state, {
      type: "tool.delta",
      toolCallId: "t1",
      delta: "match",
    });
    state = reduceUIState(state, {
      type: "tool.completed",
      toolCallId: "t1",
      output: "match: file.ts",
    });
    expect(state.toolCalls.t1?.status).toBe("completed");
    expect(state.toolCalls.t1?.output).toBe("match: file.ts");
  });

  it("blocks approval until resolved", () => {
    let state = reduceUIState(base, {
      type: "approval.requested",
      approvalId: "ap1",
      toolCallId: "t1",
      toolName: "execute",
      args: { command: "ls" },
      description: "Run ls",
      riskLevel: "high",
    });
    expect(state.pendingApproval?.approvalId).toBe("ap1");

    state = reduceUIState(state, {
      type: "approval.resolved",
      approvalId: "ap1",
      decision: "approve",
    });
    expect(state.pendingApproval).toBeUndefined();
    expect(state.approvalHistory).toHaveLength(1);
  });

  it("tracks MCP trust prompt state", () => {
    let state = reduceUIState(base, {
      type: "mcp.trust.requested",
      trustId: "t1",
      fingerprint: "abc",
      serverNames: ["fs"],
    });
    expect(state.pendingMcpTrust?.fingerprint).toBe("abc");
    state = reduceUIState(state, {
      type: "mcp.trust.resolved",
      trustId: "t1",
      trusted: true,
    });
    expect(state.pendingMcpTrust).toBeUndefined();
  });

  it("updates token placeholder from usage events", () => {
    const state = reduceUIState(base, {
      type: "runtime.usage",
      inputTokens: 100,
      outputTokens: 50,
      totalTokens: 150,
    });
    expect(state.tokenPlaceholder).toBe("150");
  });

  it("accumulates usage with estimated cost", () => {
    const state = reduceUIState(base, {
      type: "runtime.usage",
      inputTokens: 1000,
      outputTokens: 500,
      totalTokens: 1500,
      estimatedCostUsd: 0.01,
    });
    expect(state.sessionUsage?.estimatedCostUsd).toBe(0.01);
    expect(state.tokenPlaceholder).toContain("$");
  });

  it("tracks subagent log on task tool row", () => {
    let state = reduceUIState(base, {
      type: "tool.started",
      toolCallId: "t1",
      name: "task",
      args: { description: "research" },
    });
    state = reduceUIState(state, {
      type: "subagent.started",
      subagentRunId: "t1",
      parentToolCallId: "t1",
      agentType: "explore",
      description: "research",
    });
    state = reduceUIState(state, {
      type: "subagent.delta",
      subagentRunId: "t1",
      delta: "hello",
    });
    expect(state.toolCalls.t1?.subagent?.log).toBe("hello");
    expect(state.toolCalls.t1?.subagent?.agentType).toBe("explore");
  });

  it("updates runtime status and errors", () => {
    let state = reduceUIState(base, {
      type: "runtime.status",
      status: "running",
    });
    expect(state.runtimeStatus).toBe("running");

    state = reduceUIState(state, {
      type: "runtime.error",
      message: "boom",
    });
    expect(state.runtimeStatus).toBe("failed");
    expect(state.runtimeError).toBe("boom");
  });
});
