import { loadConfig } from "../config/loader.js";
import { CLI_NAME } from "../cli/constants.js";
import { createSessionStore } from "../sessions/factory.js";
import { multilineKeyHint } from "../terminal/platform.js";

export type SlashCommandResult =
  | { type: "quit" }
  | { type: "palette" }
  | { type: "session-picker" }
  | { type: "model-picker" }
  | { type: "agent-picker" }
  | { type: "mcp-viewer" }
  | { type: "interrupt" }
  | { type: "clear-composer" }
  | { type: "clear-transcript" }
  | { type: "switch-session"; sessionId?: string }
  | { type: "new-session" }
  | { type: "skill"; name: string }
  | { type: "toggle-theme" }
  | { type: "system"; content: string }
  | { type: "pass-through" };

export function parseSlashCommand(input: string): SlashCommandResult {
  const trimmed = input.trim();
  if (!trimmed.startsWith("/")) {
    return { type: "pass-through" };
  }

  const [cmd, ...rest] = trimmed.split(/\s+/);
  const arg = rest.join(" ").trim();

  switch (cmd) {
    case "/quit":
    case "/exit":
      return { type: "quit" };
    case "/help":
    case "/commands":
      return { type: "palette" };
    case "/interrupt":
    case "/stop":
      return { type: "interrupt" };
    case "/clear":
      return arg === "all" || arg === "transcript"
        ? { type: "clear-transcript" }
        : { type: "clear-composer" };
    case "/sessions":
      return arg ? { type: "switch-session", sessionId: arg } : { type: "session-picker" };
    case "/model":
    case "/models":
      return { type: "model-picker" };
    case "/agent":
    case "/agents":
      return { type: "agent-picker" };
    case "/mcp":
      return { type: "mcp-viewer" };
    case "/doctor":
      return {
        type: "system",
        content: `Run \`${CLI_NAME} doctor\` in another terminal for full diagnostics.`,
      };
    case "/resume":
      return { type: "switch-session", sessionId: arg || undefined };
    case "/new":
      return { type: "new-session" };
    case "/theme":
      return { type: "toggle-theme" };
    case "/skill":
      if (!arg) {
        return {
          type: "system",
          content: "Usage: /skill <name>  (list: deepvibe skills list)",
        };
      }
      return { type: "skill", name: arg.split(/\s+/)[0]! };
    default:
      return {
        type: "system",
        content: `Unknown command ${cmd}. Try /help (${multilineKeyHint()} for newline).`,
      };
  }
}

export async function formatSessionsList(): Promise<string> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const sessions = await store.list();
  if (sessions.length === 0) {
    return "No saved sessions.";
  }
  const lines = sessions.slice(0, 15).map((s) => {
    const title = s.title ? ` — ${s.title}` : "";
    const shortId = s.sessionId.slice(0, 8);
    return `  ${shortId}…  ${s.updatedAt.slice(0, 19)}  ${s.cwd}${title}`;
  });
  const more =
    sessions.length > 15
      ? `\n  … and ${sessions.length - 15} more (${CLI_NAME} sessions list)`
      : "";
  return [
    `Saved sessions (${sessions.length}):`,
    ...lines,
    more,
    "\nSwitch in TUI: /resume <id-prefix>  ·  New: /new",
  ].join("\n");
}

export function formatSessionInfo(
  sessionId: string | undefined,
  cwd: string,
  model: string,
  status: string,
  detail?: string,
  traceUrl?: string,
): string {
  if (!sessionId) {
    return "No active session (demo mode or not started).";
  }
  const lines = [
    `Session: ${sessionId}`,
    `cwd: ${cwd}`,
    `model: ${model}`,
    `status: ${status}${detail ? ` (${detail})` : ""}`,
  ];
  if (traceUrl) {
    lines.push(`trace: ${traceUrl}`);
  }
  return lines.join("\n");
}
