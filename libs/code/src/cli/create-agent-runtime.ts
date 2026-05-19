import { AgentRuntime } from "../runtime/agent-runtime.js";
import {
  approvalPolicyFromConfig,
  loadConfig,
} from "../config/loader.js";
import { resolveModelId } from "../model/resolve.js";
import type { SandboxProvider } from "../sandbox/types.js";
import type { ShellAllowList } from "../config/types.js";
import { resolveShellAllowList } from "../approvals/shell-policy.js";

export interface AgentRuntimeBuildOptions {
  cwd: string;
  sessionId?: string;
  agentName?: string;
  model?: string;
  allowTools?: string[];
  sandboxProvider?: SandboxProvider;
  shellAllowList?: ShellAllowList;
  skillName?: string;
  mcpConfigPath?: string;
  noMcp?: boolean;
}

export async function createAgentRuntime(
  options: AgentRuntimeBuildOptions,
): Promise<AgentRuntime> {
  const config = await loadConfig();
  const policy = approvalPolicyFromConfig(config, options.allowTools);
  const shellAllowList = resolveShellAllowList(
    config.shell?.allowList,
    options.shellAllowList,
  );

  return new AgentRuntime({
    cwd: options.cwd,
    sessionId: options.sessionId,
    agentName: options.agentName,
    model: resolveModelId(options.model, config),
    approvalPolicy: policy,
    sessionStoragePath: config.sessionStoragePath,
    sandboxProvider: options.sandboxProvider,
    shellAllowList,
    skillName: options.skillName,
    mcpConfigPath: options.mcpConfigPath,
    noMcp: options.noMcp,
  });
}
