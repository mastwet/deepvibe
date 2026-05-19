export type SandboxProvider = "local" | "modal" | "deno";

export interface ModalSandboxOptions {
  imageName?: string;
  timeoutMs?: number;
}

export interface DenoSandboxOptions {
  /** Passed to DenoSandbox as `timeout` (e.g. "10m"). */
  timeout?: string;
}

export interface SandboxConfig {
  provider?: SandboxProvider;
  modal?: ModalSandboxOptions;
  deno?: DenoSandboxOptions;
}

export interface SandboxHandle {
  provider: SandboxProvider;
  label: string;
  backend: unknown;
  close: () => Promise<void>;
}
