import type { SandboxConfig, SandboxHandle } from "../types.js";
import { sandboxCredentialStatus } from "../credentials.js";

export async function createDaytonaBackend(
  config?: SandboxConfig,
): Promise<SandboxHandle> {
  const creds = sandboxCredentialStatus("daytona");
  if (!creds.ok) {
    throw new Error(`Daytona sandbox: ${creds.detail}`);
  }

  let DaytonaSandbox: typeof import("@langchain/daytona").DaytonaSandbox;
  try {
    ({ DaytonaSandbox } = await import("@langchain/daytona"));
  } catch {
    throw new Error(
      "Install @langchain/daytona to use --sandbox daytona (pnpm add @langchain/daytona)",
    );
  }

  const sandbox = await DaytonaSandbox.create({
    language: config?.daytona?.language ?? "typescript",
    timeout: config?.daytona?.timeout ?? 1800,
  });

  return {
    provider: "daytona",
    label: `daytona:${sandbox.id}`,
    backend: sandbox,
    close: async () => {
      await sandbox.close();
    },
  };
}
