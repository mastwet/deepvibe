import { stdin as processStdin } from "node:process";
import { parseAgentCliFlag } from "../agents/resolve.js";
import { parseShellAllowListCli } from "../approvals/shell-policy.js";
import type { ShellAllowList } from "../config/types.js";
import { parseMcpCliFlags } from "../config/mcp-cli.js";
import { parseSandboxFlag } from "../sandbox/cli-parse.js";
import type { SandboxProvider } from "../sandbox/types.js";

/** Exit code when `--timeout` elapses (GNU timeout convention). */
export const EXIT_CODE_TIMEOUT = 124;

export interface HeadlessCliFlags {
  quiet: boolean;
  noStream: boolean;
  json: boolean;
  maxTurns?: number;
  timeoutSeconds?: number;
  stdin: boolean;
  model?: string;
  allowTools?: string[];
  sessionId?: string;
  agentName?: string;
  sandboxProvider?: SandboxProvider;
  shellAllowList?: ShellAllowList;
  mcpConfigPath?: string;
  noMcp?: boolean;
}

export interface ParsedHeadlessArgv extends HeadlessCliFlags {
  prompt: string;
}

const HEADLESS_ONLY = new Set([
  "--quiet",
  "-q",
  "--no-stream",
  "--stdin",
  "--json",
]);

const TAKES_VALUE = new Set([
  "--allow",
  "--session",
  "--agent",
  "-a",
  "--model",
  "--sandbox",
  "--shell-allow-list",
  "--mcp-config",
  "--max-turns",
  "--timeout",
]);

const SHARED_SKIP = new Set([
  "--allow",
  "--session",
  "--agent",
  "-a",
  "--model",
  "--sandbox",
  "--shell-allow-list",
  "--resume",
]);

function parsePositiveInt(
  name: string,
  raw: string | undefined,
): number | undefined {
  if (raw === undefined) {
    throw new Error(`Missing value for ${name}`);
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`${name} requires a positive integer, got: ${raw}`);
  }
  return n;
}

function parseAllowList(args: string[]): string[] | undefined {
  const idx = args.indexOf("--allow");
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  if (!value) return undefined;
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

function parseShellAllowList(args: string[]) {
  const idx = args.indexOf("--shell-allow-list");
  if (idx === -1) return undefined;
  return parseShellAllowListCli(args[idx + 1]);
}

/**
 * Parse argv for the `--headless` branch (shared flags + headless-only flags).
 */
export function parseHeadlessArgv(
  args: string[],
  headlessIdx: number,
): Omit<ParsedHeadlessArgv, "prompt"> & { promptParts: string[] } {
  const quiet = args.includes("--quiet") || args.includes("-q");
  const noStream = args.includes("--no-stream") || args.includes("--json");
  const json = args.includes("--json");
  const stdin = args.includes("--stdin");

  const maxTurnsIdx = args.indexOf("--max-turns");
  const maxTurns =
    maxTurnsIdx !== -1
      ? parsePositiveInt("--max-turns", args[maxTurnsIdx + 1])
      : undefined;

  const timeoutIdx = args.indexOf("--timeout");
  const timeoutSeconds =
    timeoutIdx !== -1
      ? parsePositiveInt("--timeout", args[timeoutIdx + 1])
      : undefined;

  const modelIdx = args.indexOf("--model");
  const model = modelIdx !== -1 ? args[modelIdx + 1] : undefined;

  const sessionIdx = args.indexOf("--session");
  const sessionId = sessionIdx !== -1 ? args[sessionIdx + 1] : undefined;

  const promptParts: string[] = [];
  for (let i = headlessIdx + 1; i < args.length; i++) {
    const arg = args[i];
    if (!arg) continue;
    if (HEADLESS_ONLY.has(arg)) continue;
    if (TAKES_VALUE.has(arg)) {
      i += 1;
      continue;
    }
    if (SHARED_SKIP.has(arg)) {
      i += 1;
      continue;
    }
    if (arg.startsWith("--")) continue;
    promptParts.push(arg);
  }

  return {
    quiet,
    noStream,
    json,
    maxTurns,
    timeoutSeconds,
    stdin,
    model,
    allowTools: parseAllowList(args),
    sessionId,
    agentName: parseAgentCliFlag(args),
    sandboxProvider: parseSandboxFlag(args),
    shellAllowList: parseShellAllowList(args),
    ...parseMcpCliFlags(args),
    promptParts,
  };
}

export function validateHeadlessPrompt(
  stdin: boolean,
  promptParts: string[],
): void {
  const positional = promptParts.join(" ").trim();
  if (stdin && positional) {
    throw new Error("Cannot use --stdin together with a positional prompt");
  }
  if (!stdin && !positional) {
    throw new Error(
      "Missing prompt: provide a positional argument or use --stdin",
    );
  }
}

async function readStdinText(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of processStdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function resolveHeadlessPrompt(
  useStdin: boolean,
  promptParts: string[],
): Promise<string> {
  validateHeadlessPrompt(useStdin, promptParts);
  if (useStdin) {
    const raw = await readStdinText();
    const trimmed = raw.trim();
    if (!trimmed) {
      throw new Error("Empty prompt on stdin");
    }
    return trimmed;
  }
  return promptParts.join(" ").trim();
}

export async function parseHeadlessCli(
  args: string[],
  headlessIdx: number,
): Promise<ParsedHeadlessArgv> {
  const parsed = parseHeadlessArgv(args, headlessIdx);
  const prompt = await resolveHeadlessPrompt(parsed.stdin, parsed.promptParts);
  const { promptParts: _drop, ...flags } = parsed;
  return { ...flags, prompt };
}
