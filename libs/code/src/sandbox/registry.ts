import type {
  SandboxConfig,
  SandboxHandle,
  SandboxProvider,
} from "./types.js";

export type SandboxBackendFactory = (
  cwd: string,
  config?: SandboxConfig,
) => Promise<SandboxHandle>;

const factories = new Map<SandboxProvider, SandboxBackendFactory>();

export function registerSandboxProvider(
  name: SandboxProvider,
  factory: SandboxBackendFactory,
): void {
  factories.set(name, factory);
}

export function getRegisteredSandboxProviders(): SandboxProvider[] {
  return [...factories.keys()];
}

export function getSandboxFactory(
  provider: SandboxProvider,
): SandboxBackendFactory | undefined {
  return factories.get(provider);
}

export async function createSandboxViaRegistry(
  provider: SandboxProvider,
  cwd: string,
  config?: SandboxConfig,
): Promise<SandboxHandle> {
  const factory = factories.get(provider);
  if (!factory) {
    throw new Error(
      `Sandbox provider "${provider}" is not registered. ` +
        `Registered: ${getRegisteredSandboxProviders().join(", ") || "(none)"}`,
    );
  }
  return factory(cwd, config);
}
