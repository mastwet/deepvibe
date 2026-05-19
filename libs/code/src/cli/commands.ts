import { writeFile } from "node:fs/promises";
import { createSessionStore } from "../sessions/factory.js";
import { resolveSessionStorageMode } from "../sessions/factory.js";
import {
  TranscriptStore,
  transcriptToMarkdown,
} from "../sessions/transcript.js";
import { loadConfig } from "../config/loader.js";
import { loadMcpConfig, fingerprintMcpConfig } from "../config/mcp.js";
import { loadMcpTrust } from "../config/mcp-trust.js";
import { discoverMemoryPaths } from "../context/discover.js";
import { compactSessionTranscript } from "../sessions/compact.js";
import {
  resolveSandboxProvider,
  sandboxCredentialStatus,
} from "../sandbox/factory.js";
import { cwd } from "node:process";
import { checkForUpdates } from "./version-check.js";
import { CLI_NAME, PACKAGE_NAME } from "./constants.js";
import { resolveConfigDir } from "../config/paths.js";
import {
  isProviderConfigured,
  PROVIDER_ENV_KEYS,
} from "../model/registry.js";
import type { ProviderId } from "../model/types.js";
import { resolveModelId } from "../model/resolve.js";

export async function runSessionsList(): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const sessions = await store.list();
  if (sessions.length === 0) {
    console.log("No sessions found.");
    return;
  }
  for (const s of sessions) {
    const title = s.title ? `  "${s.title}"` : "";
    console.log(
      `${s.sessionId}  ${s.updatedAt}  ${s.cwd}${s.model ? `  (${s.model})` : ""}${title}`,
    );
  }
  if (sessions.length > 0) {
    console.log(`\nResume: ${CLI_NAME} sessions resume [session-id]`);
  }
}

export async function runSessionsCompact(
  sessionId: string,
  options: { llm?: boolean; replace?: boolean } = {},
): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const record = await store.get(sessionId);
  if (!record) {
    console.error(`Session not found: ${sessionId}`);
    process.exit(1);
  }
  const result = await compactSessionTranscript(
    sessionId,
    store.transcriptDir,
    {
      ...(options.llm
        ? { llm: { model: resolveModelId(config.defaultModel, config) } }
        : {}),
      ...(options.replace ? { replace: true } : {}),
    },
  );
  console.log(
    `Compacted session ${sessionId}: ${result.before} → ${result.after} events.`,
  );
  console.log(`Summary: ${result.summaryPath}`);
  if (result.llmSummaryPath) {
    console.log(`LLM summary: ${result.llmSummaryPath}`);
  }
}

export async function runSessionsDelete(sessionId: string): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const ok = await store.delete(sessionId);
  if (!ok) {
    console.error(`Session not found or could not delete: ${sessionId}`);
    process.exit(1);
  }
  console.log(`Deleted session ${sessionId}`);
}

export async function runSessionsExport(sessionId: string): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const record = await store.get(sessionId);
  if (!record) {
    console.error(`Session not found: ${sessionId}`);
    process.exit(1);
  }
  const transcript = new TranscriptStore(sessionId, store.transcriptDir);
  const events = await transcript.readAll();
  const md = transcriptToMarkdown(events);
  const outPath = `${sessionId}-transcript.md`;
  await writeFile(outPath, md, "utf8");
  console.log(`Wrote ${outPath}`);
}

export async function runDoctor(options: { checkUpdates?: boolean } = {}): Promise<void> {
  const workingDir = cwd();
  const config = await loadConfig();
  const memory = await discoverMemoryPaths(workingDir);
  const mcpPath = config.mcpConfigPath ?? undefined;
  const mcp = await loadMcpConfig(mcpPath);

  const configDir = await resolveConfigDir();
  const sessionMode = await resolveSessionStorageMode(config);
  console.log(`${CLI_NAME} — diagnostics\n`);
  console.log(`config dir: ${configDir}`);
  console.log(
    `sessions: ${sessionMode} (${sessionMode === "sqlite" ? config.sessionDatabasePath : config.sessionStoragePath})`,
  );
  console.log(`checkpoints: ${config.checkpointDatabasePath}`);
  console.log(`cwd: ${workingDir}`);
  const providerIds: ProviderId[] = ["anthropic", "openai"];
  console.log("model providers:");
  for (const provider of providerIds) {
    const envKey = PROVIDER_ENV_KEYS[provider];
    const configured = isProviderConfigured(provider);
    const inConfig = Boolean(config.providers?.[provider]);
    console.log(
      `  ${provider}: ${envKey}=${configured ? "set" : "missing"}${inConfig ? " (in config.providers)" : ""}`,
    );
  }
  console.log(
    `defaultModel: ${resolveModelId(config.defaultModel, config)}`,
  );
  console.log(
    `memory files: ${memory.length ? memory.join(", ") : "(none found)"}`,
  );
  if (mcp) {
    const fp = fingerprintMcpConfig(mcp);
    const trusted = await loadMcpTrust();
    console.log(
      `MCP servers: ${Object.keys(mcp.mcpServers).join(", ")} (fp: ${fp}, trusted: ${trusted.has(fp)})`,
    );
  } else {
    console.log("MCP config: not loaded");
  }

  const provider = resolveSandboxProvider(config.sandbox);
  const cred = sandboxCredentialStatus(provider);
  console.log(
    `sandbox: ${provider} (${cred.ok ? cred.detail : `missing — ${cred.detail}`})`,
  );
  console.log(
    `optional packages: @langchain/modal, @langchain/deno (for remote sandboxes)`,
  );
  console.log(
    `agent summarization: built-in via deepagents (emits session.summarized in TUI)`,
  );
  console.log(
    `subagent observability: task tool streams nested output in TUI`,
  );
  console.log(`MCP OAuth: ${CLI_NAME} mcp auth <server> (HTTP servers with oauth block)`);

  if (options.checkUpdates !== false) {
    const version = await checkForUpdates();
    console.log(`\npackage: ${PACKAGE_NAME}@${version.current}`);
    if (version.latest) {
      console.log(`npm latest: ${version.latest}`);
    }
    if (version.updateAvailable) {
      console.log(
        `update available: pnpm add -g ${PACKAGE_NAME}@${version.latest}`,
      );
    } else if (version.error) {
      console.log(`update check: skipped (${version.error})`);
    } else if (version.latest) {
      console.log("update check: up to date");
    }
  }
}
