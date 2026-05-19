import type { RuntimeStatus, UIEvent } from "../runtime/events.js";

const TERMINAL_STATUSES = new Set<RuntimeStatus>([
  "completed",
  "failed",
  "interrupted",
]);

export interface HeadlessJsonOutput {
  exitCode: number;
  status: "completed" | "failed" | "interrupted";
  sessionId?: string;
  cwd?: string;
  model?: string;
  agent?: string;
  traceUrl?: string;
  finalMessage: string;
  events: UIEvent[];
}

function assistantTextFromEvents(events: UIEvent[]): string {
  const deltas = new Map<string, string>();
  let completed = "";

  for (const event of events) {
    if (event.type === "assistant.delta" && event.delta) {
      deltas.set(
        event.messageId,
        (deltas.get(event.messageId) ?? "") + event.delta,
      );
    }
    if (event.type === "assistant.completed") {
      if (event.content) {
        completed = event.content;
      } else {
        const fromDeltas = deltas.get(event.messageId);
        if (fromDeltas) completed = fromDeltas;
      }
    }
  }

  if (completed) return completed;
  const parts = [...deltas.values()];
  return parts.length > 0 ? parts[parts.length - 1]! : "";
}

export function buildHeadlessJsonOutput(
  exitCode: number,
  events: UIEvent[],
): HeadlessJsonOutput {
  let status: HeadlessJsonOutput["status"] =
    exitCode === 0 ? "completed" : "failed";
  let sessionId: string | undefined;
  let cwd: string | undefined;
  let model: string | undefined;
  let agent: string | undefined;
  let traceUrl: string | undefined;

  for (const event of events) {
    if (event.type === "session.started" || event.type === "session.resumed") {
      sessionId = event.sessionId;
      cwd = event.cwd;
      model = event.model ?? model;
      agent = event.agent ?? agent;
    }
    if (event.type === "runtime.status") {
      if (TERMINAL_STATUSES.has(event.status)) {
        status = event.status as HeadlessJsonOutput["status"];
      }
      traceUrl = event.traceUrl ?? traceUrl;
    }
  }

  if (exitCode === 124) {
    status = "interrupted";
  }

  return {
    exitCode,
    status,
    sessionId,
    cwd,
    model,
    agent,
    traceUrl,
    finalMessage: assistantTextFromEvents(events),
    events,
  };
}
