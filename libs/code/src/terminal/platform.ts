import { platform } from "node:os";

export type TerminalPlatform = "windows" | "macos" | "linux" | "wsl" | "unknown";

export function detectTerminalPlatform(): TerminalPlatform {
  const p = platform();
  if (p === "win32") return "windows";
  if (p === "darwin") return "macos";
  if (p === "linux") {
    if (process.env.WSL_DISTRO_NAME || process.env.WSL_INTEROP) {
      return "wsl";
    }
    return "linux";
  }
  return "unknown";
}

export function isWindowsTerminal(): boolean {
  return detectTerminalPlatform() === "windows";
}

/** Prefer Ctrl+Enter for multiline on Windows; Shift+Enter elsewhere. */
export function multilineKeyHint(): string {
  return isWindowsTerminal() ? "Ctrl+Enter" : "Shift+Enter";
}

export function supportsColor(): boolean {
  if (process.env.NO_COLOR) return false;
  if (process.env.FORCE_COLOR) return true;
  if (!process.stdout.isTTY) return false;
  if (isWindowsTerminal()) {
    return process.env.TERM !== "dumb";
  }
  return true;
}

export function assertInteractiveTty(context: string): void {
  if (process.stdin.isTTY && process.stdout.isTTY) return;
  throw new Error(
    `${context} requires an interactive terminal (stdin/stdout TTY). ` +
      `On Windows use Windows Terminal or PowerShell 7+; for SSH use \`ssh -t\`.`,
  );
}
