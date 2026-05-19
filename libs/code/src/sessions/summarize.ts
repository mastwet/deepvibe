import { HumanMessage } from "@langchain/core/messages";
import { loadConfig } from "../config/loader.js";
import { resolveChatModel, resolveModelRef } from "../model/resolve.js";
import { isProviderConfigured } from "../model/registry.js";
import { formatModelRef } from "../model/types.js";
import type { UIEvent } from "../runtime/events.js";

const SUMMARIZE_PROMPT = `You are summarizing a coding-agent terminal session transcript.
Produce a concise markdown summary with:
- Goals the user asked for
- Key actions taken (files, commands, tools)
- Outcomes and any blockers
- Open items if the session ended incomplete

Keep it under 400 words. Use bullet lists where helpful.`;

export function eventsToPlainText(events: UIEvent[]): string {
  const lines: string[] = [];
  const assistantBuffers = new Map<string, string>();

  for (const event of events) {
    switch (event.type) {
      case "user.message":
        lines.push(`\n[USER] ${event.content}`);
        break;
      case "assistant.delta": {
        const prev = assistantBuffers.get(event.messageId) ?? "";
        assistantBuffers.set(event.messageId, prev + event.delta);
        break;
      }
      case "assistant.completed": {
        const text = assistantBuffers.get(event.messageId);
        if (text) lines.push(`\n[ASSISTANT] ${text}`);
        break;
      }
      case "tool.started":
        lines.push(
          `\n[TOOL START] ${event.name} ${JSON.stringify(event.args).slice(0, 500)}`,
        );
        break;
      case "tool.completed":
        lines.push(
          `\n[TOOL DONE] ${event.output.slice(0, 800)}`,
        );
        break;
      case "tool.failed":
        lines.push(`\n[TOOL FAIL] ${event.error}`);
        break;
      case "approval.resolved":
        lines.push(`\n[APPROVAL] ${event.decision}`);
        break;
      default:
        break;
    }
  }

  return lines.join("\n").trim();
}

export interface LlmSummarizeOptions {
  model?: string;
  maxInputChars?: number;
}

export async function summarizeTranscriptWithLlm(
  events: UIEvent[],
  options: LlmSummarizeOptions = {},
): Promise<string> {
  const config = await loadConfig();
  const ref = resolveModelRef(options.model, config);

  if (!isProviderConfigured(ref.provider)) {
    throw new Error(
      `API key for ${ref.provider} is required for --llm summarization (${formatModelRef(ref)})`,
    );
  }

  let text = eventsToPlainText(events);
  const maxChars = options.maxInputChars ?? 80_000;
  if (text.length > maxChars) {
    text = `${text.slice(0, maxChars)}\n\n…(truncated for summarization)`;
  }

  const model = resolveChatModel(options.model, config);

  const response = await model.invoke([
    new HumanMessage(`${SUMMARIZE_PROMPT}\n\n---\n\n${text}`),
  ]);

  const content = response.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((block) =>
        typeof block === "object" && block && "text" in block
          ? String((block as { text: string }).text)
          : "",
      )
      .join("");
  }
  return String(content);
}
