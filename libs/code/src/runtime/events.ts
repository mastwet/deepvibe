import { z } from "zod";

export const runtimeStatusSchema = z.enum([
  "idle",
  "loading",
  "running",
  "interrupted",
  "failed",
  "completed",
]);

export type RuntimeStatus = z.infer<typeof runtimeStatusSchema>;

export const approvalDecisionSchema = z.enum([
  "approve",
  "reject",
  "always",
]);

export type ApprovalDecision = z.infer<typeof approvalDecisionSchema>;

export const riskLevelSchema = z.enum(["low", "medium", "high"]);

export type RiskLevel = z.infer<typeof riskLevelSchema>;

const baseEvent = z.object({
  timestamp: z.number().optional(),
});

export const sessionStartedEvent = baseEvent.extend({
  type: z.literal("session.started"),
  sessionId: z.string(),
  cwd: z.string(),
  model: z.string().optional(),
  agent: z.string().optional(),
});

export const sessionResumedEvent = baseEvent.extend({
  type: z.literal("session.resumed"),
  sessionId: z.string(),
  cwd: z.string(),
  model: z.string().optional(),
  agent: z.string().optional(),
});

export const userMessageEvent = baseEvent.extend({
  type: z.literal("user.message"),
  messageId: z.string(),
  content: z.string(),
});

export const assistantDeltaEvent = baseEvent.extend({
  type: z.literal("assistant.delta"),
  messageId: z.string(),
  delta: z.string(),
});

export const assistantCompletedEvent = baseEvent.extend({
  type: z.literal("assistant.completed"),
  messageId: z.string(),
  content: z.string().optional(),
});

export const toolStartedEvent = baseEvent.extend({
  type: z.literal("tool.started"),
  toolCallId: z.string(),
  name: z.string(),
  args: z.unknown(),
  description: z.string().optional(),
});

export const toolDeltaEvent = baseEvent.extend({
  type: z.literal("tool.delta"),
  toolCallId: z.string(),
  delta: z.string(),
});

export const toolCompletedEvent = baseEvent.extend({
  type: z.literal("tool.completed"),
  toolCallId: z.string(),
  output: z.string(),
});

export const toolFailedEvent = baseEvent.extend({
  type: z.literal("tool.failed"),
  toolCallId: z.string(),
  error: z.string(),
});

export const approvalRequestedEvent = baseEvent.extend({
  type: z.literal("approval.requested"),
  approvalId: z.string(),
  toolCallId: z.string(),
  toolName: z.string(),
  args: z.unknown(),
  description: z.string(),
  riskLevel: riskLevelSchema,
  diffPreview: z.string().optional(),
  diffSummary: z.string().optional(),
  diffLines: z
    .array(
      z.object({
        kind: z.enum(["add", "remove", "context", "header", "meta"]),
        text: z.string(),
      }),
    )
    .optional(),
  cwd: z.string().optional(),
});

export const approvalResolvedEvent = baseEvent.extend({
  type: z.literal("approval.resolved"),
  approvalId: z.string(),
  decision: approvalDecisionSchema,
});

export const userQuestionRequestedEvent = baseEvent.extend({
  type: z.literal("user.question.requested"),
  questionId: z.string(),
  toolCallId: z.string(),
  question: z.string(),
  options: z.array(z.string()).optional(),
});

export const userQuestionResolvedEvent = baseEvent.extend({
  type: z.literal("user.question.resolved"),
  questionId: z.string(),
  answer: z.string(),
  cancelled: z.boolean().optional(),
});

export const runtimeStatusEvent = baseEvent.extend({
  type: z.literal("runtime.status"),
  status: runtimeStatusSchema,
  detail: z.string().optional(),
  traceUrl: z.string().optional(),
});

export const runtimeErrorEvent = baseEvent.extend({
  type: z.literal("runtime.error"),
  message: z.string(),
  recoverable: z.boolean().optional(),
});

export const runtimeUsageEvent = baseEvent.extend({
  type: z.literal("runtime.usage"),
  inputTokens: z.number().optional(),
  outputTokens: z.number().optional(),
  totalTokens: z.number().optional(),
  estimatedCostUsd: z.number().optional(),
});

export const subagentStartedEvent = baseEvent.extend({
  type: z.literal("subagent.started"),
  subagentRunId: z.string(),
  parentToolCallId: z.string(),
  agentType: z.string().optional(),
  description: z.string(),
});

export const subagentDeltaEvent = baseEvent.extend({
  type: z.literal("subagent.delta"),
  subagentRunId: z.string(),
  delta: z.string(),
});

export const subagentCompletedEvent = baseEvent.extend({
  type: z.literal("subagent.completed"),
  subagentRunId: z.string(),
  output: z.string().optional(),
});

export const subagentFailedEvent = baseEvent.extend({
  type: z.literal("subagent.failed"),
  subagentRunId: z.string(),
  error: z.string(),
});

export const mcpTrustRequestedEvent = baseEvent.extend({
  type: z.literal("mcp.trust.requested"),
  trustId: z.string(),
  fingerprint: z.string(),
  serverNames: z.array(z.string()),
  configPath: z.string().optional(),
});

export const mcpTrustResolvedEvent = baseEvent.extend({
  type: z.literal("mcp.trust.resolved"),
  trustId: z.string(),
  trusted: z.boolean(),
});

export const sessionSummarizedEvent = baseEvent.extend({
  type: z.literal("session.summarized"),
  cutoffIndex: z.number(),
  historyFilePath: z.string().nullable().optional(),
  detail: z.string().optional(),
});

export const uiEventSchema = z.discriminatedUnion("type", [
  sessionStartedEvent,
  sessionResumedEvent,
  userMessageEvent,
  assistantDeltaEvent,
  assistantCompletedEvent,
  toolStartedEvent,
  toolDeltaEvent,
  toolCompletedEvent,
  toolFailedEvent,
  approvalRequestedEvent,
  approvalResolvedEvent,
  userQuestionRequestedEvent,
  userQuestionResolvedEvent,
  runtimeStatusEvent,
  runtimeErrorEvent,
  runtimeUsageEvent,
  mcpTrustRequestedEvent,
  mcpTrustResolvedEvent,
  sessionSummarizedEvent,
  subagentStartedEvent,
  subagentDeltaEvent,
  subagentCompletedEvent,
  subagentFailedEvent,
]);

export type UIEvent = z.infer<typeof uiEventSchema>;

export function parseUIEvent(event: unknown): UIEvent {
  return uiEventSchema.parse(event);
}

export type UIEventListener = (event: UIEvent) => void;

export type UserCommand =
  | { type: "user.submit"; content: string }
  | { type: "user.interrupt" }
  | {
      type: "approval.resolve";
      approvalId: string;
      decision: ApprovalDecision;
    }
  | {
      type: "user.question.resolve";
      questionId: string;
      answer: string;
      cancelled?: boolean;
    }
  | { type: "session.quit" }
  | { type: "mcp.trust.resolve"; trustId: string; trusted: boolean };
