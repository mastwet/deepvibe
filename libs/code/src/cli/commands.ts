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
import { resolveConfigDir, resolveConfigPath } from "../config/paths.js";
import { formatAllowListSummary } from "../approvals/shell-policy.js";
import { getRegisteredSandboxProviders } from "../sandbox/registry.js";
import { ensureSandboxProvidersRegistered } from "../sandbox/register-providers.js";
import { isProviderConfigured, PROVIDER_ENV_KEYS } from "../model/registry.js";
import { resolveProviderBaseURL } from "../model/provider-config.js";
import { PROVIDER_IDS, PROVIDERS } from "../model/providers-meta.js";
import { resolveModelId } from "../model/resolve.js";
import {
  runSessionsListWithStore,
  type SessionsDeleteOptions,
  type SessionsListOptions,
} from "./sessions-list.js";
import { getLangSmithConfig } from "../observability/langsmith.js";

export async function runSessionsList(
  options: SessionsListOptions = {
    limit: 20,
    sort: "updated",
    verbose: false,
    json: false,
  },
): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  await runSessionsListWithStore(store, options);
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

export async function runSessionsDelete(
  sessionId: string,
  options: SessionsDeleteOptions = { dryRun: false, json: false },
): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const existing = await store.get(sessionId);

  if (options.dryRun) {
    if (options.json) {
      console.log(
        JSON.stringify(
          { sessionId, exists: Boolean(existing), dryRun: true },
          null,
          2,
        ),
      );
      return;
    }
    if (existing) {
      console.log(`Would delete session ${sessionId}.`);
    } else {
      console.log(`Session ${sessionId} not found. Nothing to delete.`);
    }
    console.log("No changes made.");
    return;
  }

  const ok = await store.delete(sessionId);
  if (!ok) {
    console.error(`Session not found or could not delete: ${sessionId}`);
    process.exit(1);
  }
  if (options.json) {
    console.log(JSON.stringify({ sessionId, deleted: true }, null, 2));
    return;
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
  const configPath = await resolveConfigPath();
  const sessionMode = await resolveSessionStorageMode(config);
  ensureSandboxProvidersRegistered();
  console.log(`${CLI_NAME} — diagnostics\n`);
  console.log(`config dir: ${configDir}`);
  console.log(`config file: ${configPath}`);
  console.log(
    `sessions: ${sessionMode} (${sessionMode === "sqlite" ? config.sessionDatabasePath : config.sessionStoragePath})`,
  );
  console.log(`checkpoints: ${config.checkpointDatabasePath}`);
  console.log(`cwd: ${workingDir}`);
  console.log("model providers:");
  for (const provider of PROVIDER_IDS) {
    const envKey = PROVIDER_ENV_KEYS[provider];
    const meta = PROVIDERS[provider];
    const configured = isProviderConfigured(provider, config);
    const inConfig = Boolean(config.providers?.[provider]?.apiKey);
    const base = resolveProviderBaseURL(provider, config.providers?.[provider]);
    console.log(
      `  ${provider} (${meta.displayName}): ${envKey}=${configured ? "set" : "missing"}${inConfig ? " (config apiKey)" : ""}`,
    );
    if (base) {
      console.log(`    endpoint: ${base}`);
    } else if (provider === "openai" || provider === "anthropic") {
      console.log(`    endpoint: (official default)`);
    }
  }
  console.log(
    `defaultModel: ${resolveModelId(config.defaultModel, config)}`,
  );
  console.log(
    `shell.allowList: ${formatAllowListSummary(config.shell?.allowList ?? "recommended")}`,
  );
  console.log(`approvalPolicy: ${config.approvalPolicy ?? "interactive"}`);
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
    `registered sandbox providers: ${getRegisteredSandboxProviders().join(", ")}`,
  );
  const optionalPkgs = [
    "@langchain/modal",
    "@langchain/deno",
    "@langchain/daytona",
  ] as const;
  console.log("optional sandbox packages:");
  for (const pkg of optionalPkgs) {
    let installed = false;
    try {
      await import(pkg);
      installed = true;
    } catch {
      installed = false;
    }
    console.log(`  ${pkg}: ${installed ? "installed" : "not installed"}`);
  }
  for (const stub of ["langsmith", "runloop", "agentcore"] as const) {
    const stubCred = sandboxCredentialStatus(stub);
    if (!stubCred.ok) {
      console.log(`  ${stub}: stub — ${stubCred.detail}`);
    }
  }
  console.log(
    `agent summarization: built-in via deepagents (emits session.summarized in TUI)`,
  );
  console.log(
    `subagent observability: task tool streams nested output in TUI`,
  );
  console.log(`MCP OAuth: ${CLI_NAME} mcp auth <server> (HTTP servers with oauth block)`);

  const ls = getLangSmithConfig();
  console.log(
    `LangSmith tracing: ${ls.enabled ? "enabled" : "disabled"}${ls.enabled ? ` (project: ${ls.projectName})` : " (set LANGCHAIN_API_KEY or LANGSMITH_API_KEY to enable)"}`,
  );

  if (options.checkUpdates !== false) {
    const version = await checkForUpdates();
    console.log(`\npackage: ${PACKAGE_NAME}@${version.current}`);
    if (version.latest) {
      console.log(`npm latest: ${version.latest}`);
    }
    if (version.updateAvailable) {
      console.log(
        `update available: pnpm add -g ${PACKAGE_NAME}@latest`,
      );
    } else if (version.error) {
      console.log(`update check: skipped (${version.error})`);
    } else if (version.latest) {
      console.log("update check: up to date");
    }
  }
}
