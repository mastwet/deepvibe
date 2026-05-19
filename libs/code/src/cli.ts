#!/usr/bin/env node
import { cwd } from "node:process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runHeadless } from "./headless/run.js";
import { parseHeadlessCli } from "./headless/options.js";
import { loadConfig } from "./config/loader.js";
import type { SandboxProvider } from "./sandbox/types.js";
import {
  runDoctor,
  runSessionsCompact,
  runSessionsExport,
  runSessionsList,
  runSessionsDelete,
} from "./cli/commands.js";
import { runInit } from "./cli/init.js";
import { runAgentsInit } from "./cli/agents.js";
import { runMcpAuth } from "./cli/mcp-auth.js";
import { runSessionsResume } from "./cli/sessions-resume.js";
import { runTui } from "./cli/run-tui.js";
import { CLI_NAME } from "./cli/constants.js";
import { PREFERRED_CONFIG_DIR } from "./config/paths.js";

async function readVersion(): Promise<string> {
  try {
    const pkgPath = join(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "package.json",
    );
    const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as {
      version?: string;
    };
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

function printHelp(): void {
  console.log(`
${CLI_NAME} — DeepAgent coding agent TUI & CLI

Usage:
  ${CLI_NAME} [--demo]              Demo TUI (no API keys, default)
  ${CLI_NAME} --agent               Real agent TUI (requires provider API key)
  ${CLI_NAME} --resume [session-id] Resume session in agent TUI (latest if omitted)
  ${CLI_NAME} --headless <prompt>   Non-interactive run for scripts/CI
  ${CLI_NAME} --headless --stdin      Read prompt from stdin
  ${CLI_NAME} sessions list         List saved sessions
  ${CLI_NAME} sessions resume [id]  Resume session in agent TUI
  ${CLI_NAME} sessions export <id>  Export session transcript to markdown
  ${CLI_NAME} sessions compact <id> [--llm]  Compact transcript + summary
  ${CLI_NAME} sessions delete <id>       Delete session and transcript
  ${CLI_NAME} init [--force]        Scaffold ~/.deepvibe config files
  ${CLI_NAME} agents init [--force] Create AGENTS.md in current directory
  ${CLI_NAME} mcp auth <server>     OAuth login for HTTP MCP server in mcp.json
  ${CLI_NAME} doctor                Environment diagnostics (+ npm update check)
  ${CLI_NAME} --version             Print version
  ${CLI_NAME} --help

Options:
  --allow <tools>                Comma-separated tools allowed without prompt
  --session <id>                 Resume session by id (with --agent / --headless)
  --model <id>                   Model ref, e.g. anthropic:claude-sonnet-4-20250514 or openai:gpt-4.1
  --sandbox <local|modal|deno>   Execution backend (or DEEPAGENTS_SANDBOX)

Headless (--headless):
  -q, --quiet                    Print only final assistant text (no streaming)
  --no-stream                    Buffer assistant text, write once per message
  --max-turns <N>                Stop after N assistant completions
  --timeout <seconds>            Exit 124 if the run exceeds the limit
  --stdin                        Read prompt from stdin (no positional prompt)

Environment:
  ANTHROPIC_API_KEY              For anthropic: models (--agent, --headless, sessions --llm)
  OPENAI_API_KEY                 For openai: models
  MODAL_TOKEN_ID / MODAL_TOKEN_SECRET   For --sandbox modal
  DENO_DEPLOY_TOKEN              For --sandbox deno

Config: ${PREFERRED_CONFIG_DIR}/ (legacy: ~/.deepagents-js/)
`);
}

function parseSandbox(args: string[]): SandboxProvider | undefined {
  const idx = args.indexOf("--sandbox");
  if (idx === -1) return undefined;
  const value = args[idx + 1] as SandboxProvider | undefined;
  if (value === "local" || value === "modal" || value === "deno") {
    return value;
  }
  return undefined;
}

function parseAllowList(args: string[]): string[] | undefined {
  const idx = args.indexOf("--allow");
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  if (!value) return undefined;
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--version") || args.includes("-v")) {
    console.log(await readVersion());
    return;
  }

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args[0] === "sessions") {
    if (args[1] === "list") {
      await runSessionsList();
      return;
    }
    if (args[1] === "resume") {
      await runSessionsResume(args[2]);
      return;
    }
    if (args[1] === "export" && args[2]) {
      await runSessionsExport(args[2]);
      return;
    }
    if (args[1] === "compact" && args[2]) {
      await runSessionsCompact(args[2], {
        llm: args.includes("--llm"),
        replace: args.includes("--replace"),
      });
      return;
    }
    if (args[1] === "delete" && args[2]) {
      await runSessionsDelete(args[2]);
      return;
    }
    console.error(
      `Usage: ${CLI_NAME} sessions list | resume [id] | export <id> | compact <id> | delete <id>`,
    );
    process.exit(1);
  }

  if (args[0] === "init") {
    await runInit(args.includes("--force"));
    return;
  }

  if (args[0] === "agents" && args[1] === "init") {
    await runAgentsInit(cwd(), args.includes("--force"));
    return;
  }

  if (args[0] === "mcp" && args[1] === "auth" && args[2]) {
    await runMcpAuth(args[2]);
    return;
  }

  if (args[0] === "doctor") {
    await runDoctor();
    return;
  }

  const workingDir = cwd();
  const allowTools = parseAllowList(args);
  const sandboxProvider = parseSandbox(args);
  const sessionIdx = args.indexOf("--session");
  const sessionId =
    sessionIdx !== -1 ? args[sessionIdx + 1] : undefined;
  const modelIdx = args.indexOf("--model");
  const model = modelIdx !== -1 ? args[modelIdx + 1] : undefined;

  const resumeIdx = args.indexOf("--resume");
  if (resumeIdx !== -1) {
    const resumeId = args[resumeIdx + 1]?.startsWith("--")
      ? undefined
      : args[resumeIdx + 1];
    await runSessionsResume(resumeId ?? sessionId);
    return;
  }

  const headlessIdx = args.indexOf("--headless");
  if (headlessIdx !== -1) {
    try {
      const parsed = await parseHeadlessCli(args, headlessIdx);
      const config = await loadConfig();
      const { exitCode } = await runHeadless({
        prompt: parsed.prompt,
        cwd: workingDir,
        allowTools: parsed.allowTools ?? allowTools,
        sessionId: parsed.sessionId ?? sessionId,
        model: parsed.model ?? model,
        sessionStoragePath: config.sessionStoragePath,
        sandboxProvider: parsed.sandboxProvider ?? sandboxProvider,
        quiet: parsed.quiet,
        noStream: parsed.noStream,
        maxTurns: parsed.maxTurns,
        timeoutSeconds: parsed.timeoutSeconds,
      });
      process.exit(exitCode);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
  }

  const useAgent = args.includes("--agent");

  await runTui({
    cwd: workingDir,
    useAgent,
    sessionId,
    model,
    allowTools,
    sandboxProvider,
  });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
