import type { ShellAllowList } from "../config/types.js";

/** Safe read-only / build commands allowed under `recommended`. */
export const RECOMMENDED_SHELL_PREFIXES = [
  "pnpm",
  "npm",
  "npx",
  "node",
  "bun",
  "yarn",
  "git",
  "ls",
  "dir",
  "cat",
  "type",
  "echo",
  "pwd",
  "cd",
  "mkdir",
  "cp",
  "copy",
  "mv",
  "move",
  "rm",
  "del",
  "touch",
  "which",
  "where",
  "rg",
  "grep",
  "find",
  "head",
  "tail",
  "wc",
  "python",
  "python3",
  "pip",
  "uv",
  "cargo",
  "go",
  "make",
  "tsc",
  "vitest",
  "eslint",
  "prettier",
];

export function parseShellAllowListCli(raw: string | undefined): ShellAllowList | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (trimmed === "recommended" || trimmed === "all") return trimmed;
  return trimmed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function resolveShellAllowList(
  configAllowList?: ShellAllowList,
  cliAllowList?: ShellAllowList,
): ShellAllowList {
  return cliAllowList ?? configAllowList ?? "recommended";
}

function firstCommandToken(command: string): string {
  const trimmed = command.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^(?:sudo\s+)?([^\s|&;]+)/);
  return (match?.[1] ?? trimmed).toLowerCase();
}

export function isShellCommandAllowed(
  command: string,
  allowList: ShellAllowList,
): boolean {
  if (allowList === "all") return true;
  const token = firstCommandToken(command);
  if (!token) return false;

  if (allowList === "recommended") {
    return RECOMMENDED_SHELL_PREFIXES.some(
      (prefix) => token === prefix || token.endsWith(`/${prefix}`),
    );
  }

  return allowList.some((entry) => {
    const e = entry.toLowerCase();
    return token === e || token.startsWith(`${e} `);
  });
}

export function shellPolicyRejectReason(
  command: string,
  allowList: ShellAllowList,
): string {
  return (
    `Shell command blocked by allow list (${formatAllowListSummary(allowList)}): ` +
    `${command.slice(0, 120)}${command.length > 120 ? "…" : ""}`
  );
}

export function formatAllowListSummary(allowList: ShellAllowList): string {
  if (allowList === "all") return "all";
  if (allowList === "recommended") return "recommended";
  return allowList.join(", ");
}
