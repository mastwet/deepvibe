import { copyFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { UIEvent } from "../runtime/events.js";
import { TranscriptStore, transcriptPathFor } from "./transcript.js";
import { DEFAULT_SESSIONS_DIR } from "./store.js";
import {
  summarizeTranscriptWithLlm,
  type LlmSummarizeOptions,
} from "./summarize.js";

export interface CompactOptions {
  maxUserMessages?: number;
  maxToolRows?: number;
  /** When true, generate LLM summary (requires ANTHROPIC_API_KEY). */
  llm?: boolean | LlmSummarizeOptions;
  /** Replace main transcript with compacted events. */
  replace?: boolean;
}

/**
 * Rule-based transcript compaction (no LLM). Keeps recent user turns and tool summary.
 */
export function compactTranscriptEvents(
  events: UIEvent[],
  options: CompactOptions = {},
): UIEvent[] {
  const maxUser = options.maxUserMessages ?? 20;
  const maxTools = options.maxToolRows ?? 30;

  const sessionEvents = events.filter(
    (e) => e.type === "session.started" || e.type === "session.resumed",
  );
  const userMessages = events.filter((e) => e.type === "user.message");
  const keptUsers = userMessages.slice(-maxUser);

  const userIds = new Set(
    keptUsers.map((e) => (e.type === "user.message" ? e.messageId : "")),
  );

  const assistantByMessage = new Map<string, UIEvent[]>();

  for (const event of events) {
    if (event.type === "assistant.delta") {
      const list = assistantByMessage.get(event.messageId) ?? [];
      list.push(event);
      assistantByMessage.set(event.messageId, list);
    }
    if (event.type === "assistant.completed" && event.messageId) {
      const list = assistantByMessage.get(event.messageId) ?? [];
      list.push(event);
      assistantByMessage.set(event.messageId, list);
    }
  }

  const toolEvents = events.filter(
    (e) =>
      e.type === "tool.started" ||
      e.type === "tool.completed" ||
      e.type === "tool.failed",
  );
  const keptTools = toolEvents.slice(-maxTools);

  const approvalEvents = events.filter(
    (e) => e.type === "approval.resolved",
  );

  const result: UIEvent[] = [...sessionEvents];

  for (const event of events) {
    if (event.type === "user.message" && userIds.has(event.messageId)) {
      result.push(event);
    }
  }

  const assistantIds = [...assistantByMessage.keys()].slice(-maxUser);
  for (const id of assistantIds) {
    const chunks = assistantByMessage.get(id);
    if (chunks) result.push(...chunks);
  }

  result.push(...keptTools);
  result.push(...approvalEvents.slice(-10));

  result.push({
    type: "runtime.status",
    status: "completed",
    detail: `Compacted from ${events.length} events`,
  });

  return result;
}

export function compactTranscriptSummary(events: UIEvent[]): string {
  const users = events.filter((e) => e.type === "user.message").length;
  const tools = events.filter((e) => e.type === "tool.completed").length;
  const approvals = events.filter(
    (e) => e.type === "approval.resolved",
  ).length;
  return [
    "# Session summary",
    "",
    `- User messages: ${users}`,
    `- Tool completions: ${tools}`,
    `- Approvals: ${approvals}`,
    `- Total events: ${events.length}`,
    "",
  ].join("\n");
}

export async function compactSessionTranscript(
  sessionId: string,
  dir: string = DEFAULT_SESSIONS_DIR,
  options?: CompactOptions,
): Promise<{
  before: number;
  after: number;
  summaryPath: string;
  llmSummaryPath?: string;
}> {
  const store = new TranscriptStore(sessionId, dir);
  const events = await store.readAll();
  const compacted = compactTranscriptEvents(events, options);

  const compactPath = transcriptPathFor(sessionId, dir).replace(
    ".jsonl",
    ".compact.jsonl",
  );
  const summaryPath = join(dir, `${sessionId}-summary.md`);
  const llmSummaryPath = join(dir, `${sessionId}-summary-llm.md`);

  const body = compacted.map((e) => JSON.stringify(e)).join("\n") + "\n";
  await writeFile(compactPath, body, "utf8");

  if (options?.replace) {
    const mainPath = transcriptPathFor(sessionId, dir);
    await copyFile(compactPath, `${mainPath}.bak`);
    await writeFile(mainPath, body, "utf8");
  }

  let summary = compactTranscriptSummary(events);
  let writtenLlmPath: string | undefined;

  const llmOpt = options?.llm;
  if (llmOpt) {
    const llmOptions =
      typeof llmOpt === "object" ? llmOpt : ({} as LlmSummarizeOptions);
    const llmText = await summarizeTranscriptWithLlm(events, llmOptions);
    const llmDoc = `# Session summary (LLM)\n\n${llmText}\n`;
    await writeFile(llmSummaryPath, llmDoc, "utf8");
    writtenLlmPath = llmSummaryPath;
    summary = `${summary}\nSee also: ${llmSummaryPath}\n`;
  }

  await writeFile(summaryPath, summary, "utf8");

  return {
    before: events.length,
    after: compacted.length,
    summaryPath,
    llmSummaryPath: writtenLlmPath,
  };
}
