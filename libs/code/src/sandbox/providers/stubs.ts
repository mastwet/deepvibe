import type { SandboxConfig, SandboxHandle, SandboxProvider } from "../types.js";
import { sandboxCredentialStatus } from "../credentials.js";

const STUB_HINTS: Record<
  Extract<SandboxProvider, "langsmith" | "runloop" | "agentcore">,
  string
> = {
  langsmith:
    "LangSmith sandbox is planned for a future release. Use --sandbox daytona, modal, or deno today.",
  runloop:
    "Runloop sandbox is planned for a future release. See docs/sandbox.md.",
  agentcore:
    "AWS Bedrock AgentCore sandbox is planned for a future release. See docs/sandbox.md.",
};

function createStubFactory(
  provider: Extract<SandboxProvider, "langsmith" | "runloop" | "agentcore">,
): (cwd: string, config?: SandboxConfig) => Promise<SandboxHandle> {
  return async () => {
    const creds = sandboxCredentialStatus(provider);
    throw new Error(
      `${provider} sandbox: ${creds.detail}. ${STUB_HINTS[provider]}`,
    );
  };
}

export const createLangsmithBackend = createStubFactory("langsmith");
export const createRunloopBackend = createStubFactory("runloop");
export const createAgentcoreBackend = createStubFactory("agentcore");
