import { DEFAULT_AGENT_NAME } from "../agents/constants.js";
import type {
  ApprovalDecision,
  RuntimeStatus,
  UIEvent,
} from "./events.js";
import { formatTokenPlaceholder } from "./usage-cost.js";
import type { DiffLine } from "../approvals/diff-format.js";

export type MessageRole = "user" | "assistant";

export interface TranscriptMessage {
  id: string;
  role: MessageRole;
  content: string;
  streaming: boolean;
}

export type ToolCallStatus = "running" | "completed" | "failed";

export type SubagentRunStatus = "running" | "completed" | "failed";

export interface SubagentRunState {
  agentType?: string;
  description: string;
  status: SubagentRunStatus;
  log: string;
  output?: string;
  error?: string;
}

export interface ToolCallState {
  id: string;
  name: string;
  args: unknown;
  description?: string;
  status: ToolCallStatus;
  output: string;
  error?: string;
  expanded: boolean;
  /** Message row tools render under (last assistant at tool.started). */
  anchorMessageId?: string;
  subagent?: SubagentRunState;
}

export interface ApprovalState {
  approvalId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
  description: string;
  riskLevel: "low" | "medium" | "high";
  diffPreview?: string;
  diffSummary?: string;
  diffLines?: DiffLine[];
  cwd?: string;
}

export interface McpTrustState {
  trustId: string;
  fingerprint: string;
  serverNames: string[];
  configPath?: string;
}

export interface UserQuestionState {
  questionId: string;
  toolCallId: string;
  question: string;
  options?: string[];
}

export interface SessionUsageTotals {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export interface UIState {
  sessionId?: string;
  cwd: string;
  model: string;
  gitBranch?: string;
  tokenPlaceholder: string;
  sessionUsage?: SessionUsageTotals;
  runtimeStatus: RuntimeStatus;
  runtimeDetail?: string;
  runtimeError?: string;
  traceUrl?: string;
  messages: TranscriptMessage[];
  toolCalls: Record<string, ToolCallState>;
  pendingApproval?: ApprovalState;
  pendingUserQuestion?: UserQuestionState;
  pendingMcpTrust?: McpTrustState;
  approvalHistory: Array<{
    approvalId: string;
    decision: ApprovalDecision;
  }>;
  showCommandPalette: boolean;
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showAgentPicker: boolean;
  activeAgent: string;
}

export const initialUIState = (cwd: string): UIState => ({
  cwd,
  model: "demo-model",
  tokenPlaceholder: "—",
  runtimeStatus: "idle",
  messages: [],
  toolCalls: {},
  approvalHistory: [],
  showCommandPalette: false,
  showSessionPicker: false,
  showModelPicker: false,
  showAgentPicker: false,
  activeAgent: DEFAULT_AGENT_NAME,
});

export function reduceUIState(state: UIState, event: UIEvent): UIState {
  switch (event.type) {
    case "session.started":
    case "session.resumed":
      return {
        ...state,
        sessionId: event.sessionId,
        cwd: event.cwd,
        model: event.model ?? state.model,
        activeAgent: event.agent ?? state.activeAgent,
        runtimeError: undefined,
      };

    case "user.message":
      return {
        ...state,
        messages: [
          ...state.messages,
          {
            id: event.messageId,
            role: "user",
            content: event.content,
            streaming: false,
          },
        ],
      };

    case "assistant.delta": {
      const existing = state.messages.find((m) => m.id === event.messageId);
      if (existing) {
        return {
          ...state,
          messages: state.messages.map((m) =>
            m.id === event.messageId
              ? {
                  ...m,
                  content: m.content + event.delta,
                  streaming: true,
                }
              : m,
          ),
        };
      }
      return {
        ...state,
        messages: [
          ...state.messages,
          {
            id: event.messageId,
            role: "assistant",
            content: event.delta,
            streaming: true,
          },
        ],
      };
    }

    case "assistant.completed":
      return {
        ...state,
        messages: state.messages.map((m) =>
          m.id === event.messageId
            ? {
                ...m,
                content: event.content ?? m.content,
                streaming: false,
              }
            : m,
        ),
      };

    case "tool.started": {
      const lastAssistant = [...state.messages]
        .reverse()
        .find((m) => m.role === "assistant");
      const anchorMessageId =
        lastAssistant?.id ?? state.messages[state.messages.length - 1]?.id;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [event.toolCallId]: {
            id: event.toolCallId,
            name: event.name,
            args: event.args,
            description: event.description,
            status: "running",
            output: "",
            expanded: event.name === "task",
            anchorMessageId,
          },
        },
      };
    }

    case "tool.delta": {
      const tool = state.toolCalls[event.toolCallId];
      if (!tool) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [event.toolCallId]: {
            ...tool,
            output: tool.output + event.delta,
          },
        },
      };
    }

    case "tool.completed": {
      const tool = state.toolCalls[event.toolCallId];
      if (!tool) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [event.toolCallId]: {
            ...tool,
            status: "completed",
            output: event.output,
          },
        },
      };
    }

    case "tool.failed": {
      const tool = state.toolCalls[event.toolCallId];
      if (!tool) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [event.toolCallId]: {
            ...tool,
            status: "failed",
            error: event.error,
          },
        },
      };
    }

    case "approval.requested":
      return {
        ...state,
        pendingApproval: {
          approvalId: event.approvalId,
          toolCallId: event.toolCallId,
          toolName: event.toolName,
          args: event.args,
          description: event.description,
          riskLevel: event.riskLevel,
          diffPreview: event.diffPreview,
          diffSummary: event.diffSummary,
          diffLines: event.diffLines,
          cwd: event.cwd,
        },
      };

    case "approval.resolved":
      return {
        ...state,
        pendingApproval: undefined,
        approvalHistory: [
          ...state.approvalHistory,
          {
            approvalId: event.approvalId,
            decision: event.decision,
          },
        ],
      };

    case "user.question.requested":
      return {
        ...state,
        pendingUserQuestion: {
          questionId: event.questionId,
          toolCallId: event.toolCallId,
          question: event.question,
          options: event.options,
        },
      };

    case "user.question.resolved":
      return {
        ...state,
        pendingUserQuestion: undefined,
      };

    case "runtime.status":
      return {
        ...state,
        runtimeStatus: event.status,
        runtimeDetail: event.detail,
        runtimeError:
          event.status === "failed" ? state.runtimeError : undefined,
        traceUrl: event.traceUrl ?? state.traceUrl,
      };

    case "runtime.error":
      return {
        ...state,
        runtimeStatus: "failed",
        runtimeError: event.message,
      };

    case "runtime.usage": {
      const input = (state.sessionUsage?.inputTokens ?? 0) + (event.inputTokens ?? 0);
      const output =
        (state.sessionUsage?.outputTokens ?? 0) + (event.outputTokens ?? 0);
      const total =
        (state.sessionUsage?.totalTokens ?? 0) +
        (event.totalTokens ?? (event.inputTokens ?? 0) + (event.outputTokens ?? 0));
      const estimatedCostUsd =
        (state.sessionUsage?.estimatedCostUsd ?? 0) +
        (event.estimatedCostUsd ?? 0);
      const sessionUsage: SessionUsageTotals = {
        inputTokens: input,
        outputTokens: output,
        totalTokens: total,
        estimatedCostUsd,
      };
      const tokenPlaceholder =
        total > 0
          ? formatTokenPlaceholder(
              { totalTokens: total },
              estimatedCostUsd > 0 ? estimatedCostUsd : undefined,
            )
          : state.tokenPlaceholder;
      return {
        ...state,
        sessionUsage,
        tokenPlaceholder,
      };
    }

    case "subagent.started": {
      const parent = state.toolCalls[event.parentToolCallId];
      if (!parent) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [event.parentToolCallId]: {
            ...parent,
            expanded: true,
            subagent: {
              agentType: event.agentType,
              description: event.description,
              status: "running",
              log: "",
            },
          },
        },
      };
    }

    case "subagent.delta": {
      const tool = Object.values(state.toolCalls).find(
        (t) => t.subagent && t.id === event.subagentRunId,
      );
      if (!tool?.subagent) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [tool.id]: {
            ...tool,
            subagent: {
              ...tool.subagent,
              log: tool.subagent.log + event.delta,
            },
          },
        },
      };
    }

    case "subagent.completed": {
      const tool = Object.values(state.toolCalls).find(
        (t) => t.subagent && t.id === event.subagentRunId,
      );
      if (!tool?.subagent) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [tool.id]: {
            ...tool,
            status: "completed",
            output: event.output ?? tool.output,
            subagent: {
              ...tool.subagent,
              status: "completed",
              output: event.output,
            },
          },
        },
      };
    }

    case "subagent.failed": {
      const tool = Object.values(state.toolCalls).find(
        (t) => t.subagent && t.id === event.subagentRunId,
      );
      if (!tool?.subagent) return state;
      return {
        ...state,
        toolCalls: {
          ...state.toolCalls,
          [tool.id]: {
            ...tool,
            status: "failed",
            error: event.error,
            subagent: {
              ...tool.subagent,
              status: "failed",
              error: event.error,
            },
          },
        },
      };
    }

    case "mcp.trust.requested":
      return {
        ...state,
        pendingMcpTrust: {
          trustId: event.trustId,
          fingerprint: event.fingerprint,
          serverNames: event.serverNames,
          configPath: event.configPath,
        },
      };

    case "mcp.trust.resolved":
      return {
        ...state,
        pendingMcpTrust: undefined,
      };

    case "session.summarized":
      return {
        ...state,
        runtimeDetail: event.detail ?? `Context summarized (${event.cutoffIndex} messages)`,
      };

    default:
      return state;
  }
}

export function toggleToolExpanded(
  state: UIState,
  toolCallId: string,
): UIState {
  const tool = state.toolCalls[toolCallId];
  if (!tool) return state;
  return {
    ...state,
    toolCalls: {
      ...state.toolCalls,
      [toolCallId]: { ...tool, expanded: !tool.expanded },
    },
  };
}

export function setCommandPaletteOpen(
  state: UIState,
  open: boolean,
): UIState {
  return {
    ...state,
    showCommandPalette: open,
    ...(open
      ? {
          showSessionPicker: false,
          showModelPicker: false,
          showAgentPicker: false,
        }
      : {}),
  };
}

export function setSessionPickerOpen(state: UIState, open: boolean): UIState {
  return {
    ...state,
    showSessionPicker: open,
    ...(open
      ? {
          showCommandPalette: false,
          showModelPicker: false,
          showAgentPicker: false,
        }
      : {}),
  };
}

export function setModelPickerOpen(state: UIState, open: boolean): UIState {
  return {
    ...state,
    showModelPicker: open,
    ...(open
      ? {
          showCommandPalette: false,
          showSessionPicker: false,
          showAgentPicker: false,
        }
      : {}),
  };
}

export function setAgentPickerOpen(state: UIState, open: boolean): UIState {
  return {
    ...state,
    showAgentPicker: open,
    ...(open
      ? {
          showCommandPalette: false,
          showSessionPicker: false,
          showModelPicker: false,
        }
      : {}),
  };
}

export function setModel(state: UIState, model: string): UIState {
  return { ...state, model };
}

export function setActiveAgent(state: UIState, agent: string): UIState {
  return { ...state, activeAgent: agent };
}
