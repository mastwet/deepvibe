import { AgentRuntime } from "../runtime/agent-runtime.js";
import {
  approvalPolicyFromConfig,
  loadConfig,
} from "../config/loader.js";
import { resolveModelId } from "../model/resolve.js";
import type { SandboxProvider } from "../sandbox/types.js";

export interface AgentRuntimeBuildOptions {
  cwd: string;
  sessionId?: string;
  model?: string;
  allowTools?: string[];
  sandboxProvider?: SandboxProvider;
}

export async function createAgentRuntime(
  options: AgentRuntimeBuildOptions,
): Promise<AgentRuntime> {
  const config = await loadConfig();
  const policy = approvalPolicyFromConfig(config, options.allowTools);

  return new AgentRuntime({
    cwd: options.cwd,
    sessionId: options.sessionId,
    model: resolveModelId(options.model, config),
    approvalPolicy: policy,
    sessionStoragePath: config.sessionStoragePath,
    sandboxProvider: options.sandboxProvider,
  });
}
