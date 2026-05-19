export type SandboxProvider =
  | "local"
  | "modal"
  | "deno"
  | "daytona"
  | "langsmith"
  | "runloop"
  | "agentcore";

/** Providers with a registered backend factory (local + optional remotes). */
export type ImplementedSandboxProvider = "local" | "modal" | "deno" | "daytona";

export interface ModalSandboxOptions {
  imageName?: string;
  timeoutMs?: number;
}

export interface DenoSandboxOptions {
  /** Passed to DenoSandbox as `timeout` (e.g. "10m"). */
  timeout?: string;
}

export interface DaytonaSandboxOptions {
  /** Command execution timeout in seconds (Daytona SDK). */
  timeout?: number;
  language?: "typescript" | "python" | "javascript";
}

export interface SandboxConfig {
  provider?: SandboxProvider;
  modal?: ModalSandboxOptions;
  deno?: DenoSandboxOptions;
  daytona?: DaytonaSandboxOptions;
}

export interface SandboxHandle {
  provider: SandboxProvider;
  label: string;
  backend: unknown;
  close: () => Promise<void>;
}
