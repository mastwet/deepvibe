import { FilesystemBackend } from "deepagents";
import type { SandboxConfig, SandboxHandle, SandboxProvider } from "./types.js";

export function resolveSandboxProvider(
  config?: SandboxConfig,
  cliOverride?: SandboxProvider,
): SandboxProvider {
  const fromEnv = process.env.DEEPAGENTS_SANDBOX as
    | SandboxProvider
    | undefined;
  if (
    fromEnv === "modal" ||
    fromEnv === "deno" ||
    fromEnv === "local"
  ) {
    return fromEnv;
  }
  return cliOverride ?? config?.provider ?? "local";
}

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
  }
}

async function createLocalBackend(cwd: string): Promise<SandboxHandle> {
  return {
    provider: "local",
    label: `local:${cwd}`,
    backend: new FilesystemBackend({
      rootDir: cwd,
      virtualMode: true,
    }),
    close: async () => {},
  };
}

async function createModalBackend(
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

async function createDenoBackend(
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

/**
 * Create execution backend for createDeepAgent.
 */
export async function createSandboxBackend(
  cwd: string,
  config?: SandboxConfig,
  providerOverride?: SandboxProvider,
): Promise<SandboxHandle> {
  const provider = resolveSandboxProvider(config, providerOverride);

  switch (provider) {
    case "modal":
      return createModalBackend(config);
    case "deno":
      return createDenoBackend(config);
    case "local":
    default:
      return createLocalBackend(cwd);
  }
}
