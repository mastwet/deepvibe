import { loadConfig } from "../config/loader.js";
import { CLI_NAME } from "./constants.js";
import { runTui } from "./run-tui.js";
import { createSessionStore } from "../sessions/factory.js";
import { resolveSessionRecord } from "../sessions/resolve.js";
import { cwd } from "node:process";

export async function runSessionsResume(
  sessionId: string | undefined,
  options: {
    agent?: boolean;
    agentName?: string;
    mcpConfigPath?: string;
    noMcp?: boolean;
  } = {},
): Promise<void> {
  const config = await loadConfig();
  const store = await createSessionStore(config);
  const record = await resolveSessionRecord(store, sessionId);

  if (!record) {
    console.error(
      sessionId
        ? `Session not found: ${sessionId}`
        : "No sessions found. Run the agent first or use `sessions list`.",
    );
    process.exit(1);
  }

  console.log(
    `Resuming ${record.sessionId} (cwd: ${record.cwd}, updated: ${record.updatedAt})`,
  );

  await runTui({
    cwd: record.cwd || cwd(),
    useAgent: options.agent !== false,
    sessionId: record.sessionId,
    agentName: options.agentName ?? record.agent,
    model: record.model,
    mcpConfigPath: options.mcpConfigPath,
    noMcp: options.noMcp,
  });
}

export function printSessionsResumeHint(sessionId: string): void {
  console.log(
    `To resume in the TUI: ${CLI_NAME} sessions resume ${sessionId}`,
  );
}
