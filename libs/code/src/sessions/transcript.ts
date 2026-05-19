import { appendFile, mkdir, readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { join } from "node:path";
import type { UIEvent } from "../runtime/events.js";
import { parseUIEvent } from "../runtime/events.js";
import { DEFAULT_SESSIONS_DIR } from "./store.js";

export function transcriptPathFor(
  sessionId: string,
  dir: string = DEFAULT_SESSIONS_DIR,
): string {
  return join(dir, `${sessionId}.jsonl`);
}

export class TranscriptStore {
  constructor(
    private readonly sessionId: string,
    private readonly dir: string = DEFAULT_SESSIONS_DIR,
  ) {}

  get path(): string {
    return transcriptPathFor(this.sessionId, this.dir);
  }

  async append(event: UIEvent): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const line = JSON.stringify(event);
    await appendFile(this.path, `${line}\n`, "utf8");
  }

  async readAll(): Promise<UIEvent[]> {
    try {
      const raw = await readFile(this.path, "utf8");
      const events: UIEvent[] = [];
      for (const line of raw.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        events.push(parseUIEvent(JSON.parse(trimmed)));
      }
      return events;
    } catch {
      return [];
    }
  }
}

export function transcriptToMarkdown(events: UIEvent[]): string {
  const lines: string[] = ["# Session transcript", ""];
  for (const event of events) {
    switch (event.type) {
      case "user.message":
        lines.push(`## User`, "", event.content, "");
        break;
      case "assistant.completed":
      case "assistant.delta":
        if (event.type === "assistant.delta" && event.delta) {
          lines.push(event.delta);
        }
        break;
      case "tool.completed":
        lines.push(
          `### Tool: completed`,
          "```",
          event.output.slice(0, 2000),
          "```",
          "",
        );
        break;
      case "approval.resolved":
        lines.push(`- Approval: **${event.decision}**`, "");
        break;
      default:
        break;
    }
  }
  return lines.join("\n");
}
