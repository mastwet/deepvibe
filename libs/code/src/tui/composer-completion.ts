import { BUILTIN_MODELS } from "../model/catalog.js";

/** Slash commands available for Tab completion (first token only). */
export const COMPOSABLE_SLASH_COMMANDS = [
  "/help",
  "/commands",
  "/quit",
  "/exit",
  "/interrupt",
  "/stop",
  "/clear",
  "/sessions",
  "/session",
  "/model",
  "/models",
  "/agent",
  "/agents",
  "/mcp",
  "/doctor",
  "/resume",
  "/new",
  "/theme",
  "/skill",
] as const;

export interface ComposerCompletionContext {
  skillNames?: string[];
}

function longestCommonPrefix(values: string[]): string {
  if (values.length === 0) return "";
  let prefix = values[0]!;
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return "";
    }
  }
  return prefix;
}

function completeToken(prefix: string, candidates: string[]): string | null {
  const matches = candidates.filter((c) => c.startsWith(prefix));
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0]!;
  const common = longestCommonPrefix(matches);
  return common.length > prefix.length ? common : matches[0]!;
}

/**
 * Apply one Tab completion step to the composer buffer.
 * Returns the updated value, or null if nothing to complete.
 */
export function applyComposerTabCompletion(
  input: string,
  ctx: ComposerCompletionContext = {},
): string | null {
  const trimmedStart = input.length - input.trimStart().length;
  const leading = input.slice(0, trimmedStart);
  const body = input.slice(trimmedStart);

  if (body.startsWith("/")) {
    const [cmdToken, ...rest] = body.split(/\s/);
    const restSuffix = rest.length > 0 ? ` ${rest.join(" ")}` : "";

    if (cmdToken === "/skill") {
      const skillPrefix = rest.join(" ");
      const skills = ctx.skillNames ?? [];
      const match = completeToken(skillPrefix, skills);
      if (!match) return null;
      return `${leading}/skill ${match}`;
    }

    const match = completeToken(cmdToken ?? "/", [...COMPOSABLE_SLASH_COMMANDS]);
    if (!match || match === cmdToken) return null;
    return `${leading}${match}${restSuffix}`;
  }

  const modelIds = BUILTIN_MODELS.map((m) => m.id);
  if (
    body.includes(":") ||
    modelIds.some((id) => id.startsWith(body))
  ) {
    const match = completeToken(body, modelIds);
    if (!match || match === body) return null;
    return `${leading}${match}`;
  }

  return null;
}
