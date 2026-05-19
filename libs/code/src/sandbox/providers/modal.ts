import type { SandboxConfig, SandboxHandle } from "../types.js";
import { sandboxCredentialStatus } from "../credentials.js";

export async function createModalBackend(
  config?: SandboxConfig,
): Promise<SandboxHandle> {
  const creds = sandboxCredentialStatus("modal");
  if (!creds.ok) {
    throw new Error(`Modal sandbox: ${creds.detail}`);
  }

  let ModalSandbox: typeof import("@langchain/modal").ModalSandbox;
  try {
    ({ ModalSandbox } = await import("@langchain/modal"));
  } catch {
    throw new Error(
      "Install @langchain/modal to use --sandbox modal (pnpm add @langchain/modal)",
    );
  }

  const sandbox = await ModalSandbox.create({
    imageName: config?.modal?.imageName ?? "python:3.12-slim",
    timeoutMs: config?.modal?.timeoutMs ?? 600_000,
  });

  return {
    provider: "modal",
    label: `modal:${sandbox.id}`,
    backend: sandbox,
    close: async () => {
      await sandbox.close();
    },
  };
}
