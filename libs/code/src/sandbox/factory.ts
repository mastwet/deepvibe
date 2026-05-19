import type { SandboxConfig, SandboxProvider } from "./types.js";
import { ensureSandboxProvidersRegistered } from "./register-providers.js";
import { createSandboxViaRegistry } from "./registry.js";

export { sandboxCredentialStatus } from "./credentials.js";
export {
  registerSandboxProvider,
  getRegisteredSandboxProviders,
} from "./registry.js";

const ENV_PROVIDERS = new Set<SandboxProvider>([
  "local",
  "modal",
  "deno",
  "daytona",
  "langsmith",
  "runloop",
  "agentcore",
]);

function isSandboxProvider(value: string): value is SandboxProvider {
  return ENV_PROVIDERS.has(value as SandboxProvider);
}

export function resolveSandboxProvider(
  config?: SandboxConfig,
  cliOverride?: SandboxProvider,
): SandboxProvider {
  const fromEnv = process.env.DEEPAGENTS_SANDBOX;
  if (fromEnv && isSandboxProvider(fromEnv)) {
    return fromEnv;
  }
  return cliOverride ?? config?.provider ?? "local";
}

/**
 * Create execution backend for createDeepAgent.
 */
export async function createSandboxBackend(
  cwd: string,
  config?: SandboxConfig,
  providerOverride?: SandboxProvider,
) {
  ensureSandboxProvidersRegistered();
  const provider = resolveSandboxProvider(config, providerOverride);
  return createSandboxViaRegistry(provider, cwd, config);
}
