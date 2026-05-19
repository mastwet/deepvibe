import type { SandboxProvider } from "./types.js";

export function sandboxCredentialStatus(
  provider: SandboxProvider,
): { ok: boolean; detail: string } {
  switch (provider) {
    case "local":
      return { ok: true, detail: "filesystem backend (cwd)" };
    case "modal":
      if (
        process.env.MODAL_TOKEN_ID &&
        process.env.MODAL_TOKEN_SECRET
      ) {
        return { ok: true, detail: "MODAL_TOKEN_ID/SECRET set" };
      }
      return {
        ok: false,
        detail: "missing MODAL_TOKEN_ID or MODAL_TOKEN_SECRET",
      };
    case "deno":
      if (process.env.DENO_DEPLOY_TOKEN) {
        return { ok: true, detail: "DENO_DEPLOY_TOKEN set" };
      }
      return { ok: false, detail: "missing DENO_DEPLOY_TOKEN" };
    case "daytona":
      if (process.env.DAYTONA_API_KEY) {
        return { ok: true, detail: "DAYTONA_API_KEY set" };
      }
      return { ok: false, detail: "missing DAYTONA_API_KEY" };
    case "langsmith":
      return {
        ok: false,
        detail:
          "stub — set LANGSMITH_API_KEY and install future @langchain/langsmith sandbox package",
      };
    case "runloop":
      return {
        ok: false,
        detail: "stub — set RUNLOOP_API_KEY (provider not yet implemented)",
      };
    case "agentcore":
      return {
        ok: false,
        detail:
          "stub — AWS Bedrock AgentCore sandbox (provider not yet implemented)",
      };
  }
}
