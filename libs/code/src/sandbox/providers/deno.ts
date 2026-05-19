import type { SandboxConfig, SandboxHandle } from "../types.js";
import { sandboxCredentialStatus } from "../credentials.js";

export async function createDenoBackend(
  config?: SandboxConfig,
): Promise<SandboxHandle> {
  const creds = sandboxCredentialStatus("deno");
  if (!creds.ok) {
    throw new Error(`Deno sandbox: ${creds.detail}`);
  }

  let DenoSandbox: typeof import("@langchain/deno").DenoSandbox;
  try {
    ({ DenoSandbox } = await import("@langchain/deno"));
  } catch {
    throw new Error(
      "Install @langchain/deno to use --sandbox deno (pnpm add @langchain/deno)",
    );
  }

  const sandbox = await DenoSandbox.create({
    timeout: (config?.deno?.timeout ?? "10m") as "10m",
  });

  return {
    provider: "deno",
    label: `deno:${sandbox.id}`,
    backend: sandbox,
    close: async () => {
      await sandbox.close();
    },
  };
}
