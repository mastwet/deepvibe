#!/usr/bin/env node
import { cwd } from "node:process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { runHeadless } from "./headless/run.js";
import { buildHeadlessJsonOutput } from "./headless/json-output.js";
import { parseHeadlessCli } from "./headless/options.js";
import { loadConfig } from "./config/loader.js";
import { parseSandboxFlag, SANDBOX_CLI_CHOICES } from "./sandbox/cli-parse.js";
import { parseShellAllowListCli } from "./approvals/shell-policy.js";
import { parseMcpCliFlags } from "./config/mcp-cli.js";
import { runUpdate } from "./cli/update.js";
import {
  runDoctor,
  runSessionsCompact,
  runSessionsExport,
  runSessionsList,
  runSessionsDelete,
} from "./cli/commands.js";
import {
  parseSessionsDeleteArgs,
  parseSessionsListArgs,
} from "./cli/sessions-list.js";
import { runThreadsCommand } from "./cli/threads.js";
import { runInit } from "./cli/init.js";
import { runAgentsInit } from "./cli/agents.js";
import { runAgentsManage } from "./cli/agents-manage.js";
import { parseAgentCliFlag } from "./agents/resolve.js";
import { runMcpAuth } from "./cli/mcp-auth.js";
import { runSkillsCommand } from "./cli/skills.js";
import { runSessionsResume } from "./cli/sessions-resume.js";
import { assertSkillExists } from "./skills/list.js";
import { formatSkillActivationMessage } from "./skills/parse.js";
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
  ${CLI_NAME} sessions list [opts]  List saved sessions (--agent --cwd --branch -n --sort -v --json)
  ${CLI_NAME} threads list [opts]   Alias for sessions list
  ${CLI_NAME} sessions resume [id]  Resume session in agent TUI
  ${CLI_NAME} sessions export <id>  Export session transcript to markdown
  ${CLI_NAME} sessions compact <id> [--llm]  Compact transcript + summary
  ${CLI_NAME} sessions delete <id> [--dry-run]  Delete session and transcript
  ${CLI_NAME} init [--force]        Scaffold ~/.deepvibe config files
  ${CLI_NAME} agents list              List agent profiles in ~/.deepvibe/agents/
  ${CLI_NAME} agents create <name>   Create agent profile directory + AGENTS.md
  ${CLI_NAME} agents reset --agent <name> [--target <other>]  Reset profile prompt
  ${CLI_NAME} agents delete --agent <name>  Remove agent profile
  ${CLI_NAME} agents init [--force]    Create AGENTS.md in current directory
  ${CLI_NAME} skills list           List project and user skills
  ${CLI_NAME} skills create <name>  Create skill in ~/.deepvibe/skills/
  ${CLI_NAME} skills info <name>    Show skill metadata and SKILL.md
  ${CLI_NAME} skills delete <name>  Delete user skill
  ${CLI_NAME} mcp auth <server>     OAuth login for HTTP MCP server in mcp.json
  ${CLI_NAME} doctor                Environment diagnostics (+ npm update check)
  ${CLI_NAME} update [--check]      Check or print self-update instructions
  ${CLI_NAME} --version             Print version
  ${CLI_NAME} --help

Options:
  -a, --agent <name>             Agent profile under ~/.deepvibe/agents/<name>/
  --allow <tools>                Comma-separated tools allowed without prompt (tool-level)
  --shell-allow-list <mode>      Shell execute policy: recommended | all | comma list
  --session <id>                 Resume session by id (with --agent / --headless)
  --model <id>                   Model ref, e.g. openai:gpt-5.4 or deepseek:deepseek-chat
  --skill <name>                 Load a skill at startup (agent / headless)
  --sandbox <${SANDBOX_CLI_CHOICES}>  Execution backend (or DEEPAGENTS_SANDBOX)
  --mcp-config <path>            MCP config file (overrides config mcpConfigPath)
  --no-mcp                       Skip MCP tool loading

Headless (--headless):
  -q, --quiet                    Print only final assistant text (no streaming)
  --no-stream                    Buffer assistant text, write once per message
  --json                         Emit final result as JSON (events + finalMessage)
  --max-turns <N>                Stop after N assistant completions
  --timeout <seconds>            Exit 124 if the run exceeds the limit
  --stdin                        Read prompt from stdin (no positional prompt)

Environment:
  OPENAI_API_KEY                 Default openai: models (e.g. gpt-5.4)
  DEEPSEEK_API_KEY, DASHSCOPE_API_KEY, …  For domestic providers (see deepvibe doctor)
  ANTHROPIC_API_KEY              Optional, for anthropic: models if configured manually
  MODAL_TOKEN_ID / MODAL_TOKEN_SECRET   For --sandbox modal
  DENO_DEPLOY_TOKEN              For --sandbox deno
  DAYTONA_API_KEY                For --sandbox daytona

Config: ${PREFERRED_CONFIG_DIR}/config.toml (or config.json; legacy: ~/.deepagents-js/)
`);
}

function parseShellAllowList(args: string[]) {
  const idx = args.indexOf("--shell-allow-list");
  if (idx === -1) return undefined;
  return parseShellAllowListCli(args[idx + 1]);
}

function parseAllowList(args: string[]): string[] | undefined {
  const idx = args.indexOf("--allow");
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  if (!value) return undefined;
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}

function parseSkillName(args: string[]): string | undefined {
  const idx = args.indexOf("--skill");
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  if (!value || value.startsWith("--")) return undefined;
  return value;
}

async function resolveSkillLaunchMessage(
  cwd: string,
  skillName: string | undefined,
): Promise<string | undefined> {
  if (!skillName) return undefined;
  const skill = await assertSkillExists(cwd, skillName);
  return formatSkillActivationMessage(skill.name, skill.content);
}

function isSessionsOrThreadsList(args: string[]): boolean {
  return (
    (args[0] === "sessions" || args[0] === "threads") &&
    (args[1] === "list" || args[1] === "ls")
  );
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (
    args.includes("--version") ||
    (args.includes("-v") && !isSessionsOrThreadsList(args))
  ) {
    console.log(await readVersion());
    return;
  }

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args[0] === "sessions") {
    const sessionMcpFlags = parseMcpCliFlags(args);
    try {
      if (args[1] === "list" || args[1] === "ls") {
        const options = parseSessionsListArgs(args.slice(2));
        await runSessionsList(options);
        return;
      }
      if (args[1] === "resume") {
        await runSessionsResume(args[2], {
          mcpConfigPath: sessionMcpFlags.mcpConfigPath,
          noMcp: sessionMcpFlags.noMcp,
        });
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
        const deleteOptions = parseSessionsDeleteArgs(args.slice(3));
        await runSessionsDelete(args[2], deleteOptions);
        return;
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
    console.error(
      `Usage: ${CLI_NAME} sessions list | resume [id] | export <id> | compact <id> | delete <id>`,
    );
    process.exit(1);
  }

  if (args[0] === "threads") {
    try {
      await runThreadsCommand(args[1], args.slice(2));
      return;
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "threads_usage") {
        console.error(
          `Usage: ${CLI_NAME} threads list | resume [id] | export <id> | compact <id> | delete <id>`,
        );
        process.exit(1);
      }
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
  }

  if (args[0] === "init") {
    await runInit(args.includes("--force"));
    return;
  }

  if (args[0] === "agents") {
    if (args[1] === "init") {
      await runAgentsInit(cwd(), args.includes("--force"));
      return;
    }
    if (
      args[1] === "list" ||
      args[1] === "ls" ||
      args[1] === "create" ||
      args[1] === "reset" ||
      args[1] === "delete"
    ) {
      await runAgentsManage(args[1], args.slice(2));
      return;
    }
    if (!args[1] || args[1] === "--help" || args[1] === "-h") {
      console.error(
        `Usage: ${CLI_NAME} agents list | create <name> | reset --agent <name> | delete --agent <name> | init`,
      );
      process.exit(1);
    }
  }

  if (args[0] === "skills") {
    try {
      await runSkillsCommand(args[1], args.slice(2));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
    return;
  }

  if (args[0] === "mcp" && args[1] === "auth" && args[2]) {
    const mcpAuthFlags = parseMcpCliFlags(args);
    await runMcpAuth(args[2], mcpAuthFlags.mcpConfigPath);
    return;
  }

  if (args[0] === "doctor") {
    await runDoctor({ checkUpdates: !args.includes("--no-update-check") });
    return;
  }

  if (args[0] === "update") {
    await runUpdate({ checkOnly: args.includes("--check") });
    return;
  }

  const workingDir = cwd();
  const allowTools = parseAllowList(args);
  const sandboxProvider = parseSandboxFlag(args);
  const shellAllowList = parseShellAllowList(args);
  const sessionIdx = args.indexOf("--session");
  const sessionId =
    sessionIdx !== -1 ? args[sessionIdx + 1] : undefined;
  const modelIdx = args.indexOf("--model");
  const model = modelIdx !== -1 ? args[modelIdx + 1] : undefined;
  const agentName = parseAgentCliFlag(args);
  const skillName = parseSkillName(args);
  const mcpFlags = parseMcpCliFlags(args);

  const resumeIdx = args.indexOf("--resume");
  if (resumeIdx !== -1) {
    const resumeId = args[resumeIdx + 1]?.startsWith("--")
      ? undefined
      : args[resumeIdx + 1];
    await runSessionsResume(resumeId ?? sessionId, {
      agentName,
      mcpConfigPath: mcpFlags.mcpConfigPath,
      noMcp: mcpFlags.noMcp,
    });
    return;
  }

  const headlessIdx = args.indexOf("--headless");
  if (headlessIdx !== -1) {
    try {
      const parsed = await parseHeadlessCli(args, headlessIdx);
      const config = await loadConfig();
      const skillPrefix = await resolveSkillLaunchMessage(workingDir, skillName);
      const prompt = skillPrefix
        ? `${skillPrefix}\n\n---\n\n${parsed.prompt}`
        : parsed.prompt;
      const { exitCode, events } = await runHeadless({
        prompt,
        cwd: workingDir,
        allowTools: parsed.allowTools ?? allowTools,
        sessionId: parsed.sessionId ?? sessionId,
        agentName: parsed.agentName ?? agentName,
        model: parsed.model ?? model,
        skillName,
        sessionStoragePath: config.sessionStoragePath,
        sandboxProvider: parsed.sandboxProvider ?? sandboxProvider,
        shellAllowList: parsed.shellAllowList ?? shellAllowList,
        quiet: parsed.quiet || parsed.json,
        noStream: parsed.noStream,
        json: parsed.json,
        maxTurns: parsed.maxTurns,
        timeoutSeconds: parsed.timeoutSeconds,
        mcpConfigPath: parsed.mcpConfigPath ?? mcpFlags.mcpConfigPath,
        noMcp: parsed.noMcp ?? mcpFlags.noMcp,
      });
      if (parsed.json) {
        console.log(
          JSON.stringify(buildHeadlessJsonOutput(exitCode, events), null, 2),
        );
      }
      process.exit(exitCode);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
  }

  const useAgent = args.includes("--agent") || agentName !== undefined;

  let skillLaunchMessage: string | undefined;
  if (skillName) {
    try {
      skillLaunchMessage = await resolveSkillLaunchMessage(workingDir, skillName);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(message);
      process.exit(1);
    }
  }

  await runTui({
    cwd: workingDir,
    useAgent,
    sessionId,
    agentName,
    model,
    allowTools,
    sandboxProvider,
    shellAllowList,
    skillName,
    skillLaunchMessage,
    mcpConfigPath: mcpFlags.mcpConfigPath,
    noMcp: mcpFlags.noMcp,
  });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
