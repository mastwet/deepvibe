import type { SandboxProvider } from "./types.js";

const CLI_SANDBOX_VALUES: SandboxProvider[] = [
  "local",
  "modal",
  "deno",
  "daytona",
  "langsmith",
  "runloop",
  "agentcore",
];

export function parseSandboxCliValue(
  value: string | undefined,
): SandboxProvider | undefined {
  if (!value) return undefined;
  return CLI_SANDBOX_VALUES.includes(value as SandboxProvider)
    ? (value as SandboxProvider)
    : undefined;
}

export function parseSandboxFlag(args: string[]): SandboxProvider | undefined {
  const idx = args.indexOf("--sandbox");
  if (idx === -1) return undefined;
  return parseSandboxCliValue(args[idx + 1]);
}

export const SANDBOX_CLI_CHOICES = CLI_SANDBOX_VALUES.join("|");
