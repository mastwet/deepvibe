import type { DeepAgentsCodeConfig } from "../config/types.js";

/** Matches deepagents `ContextSize`. */
export interface ContextSizeSpec {
  type: "messages" | "tokens" | "fraction";
  value: number;
}

export interface ResolvedSummarizationConfig {
  enabled: boolean;
  trigger?: ContextSizeSpec;
  keep?: ContextSizeSpec;
}

export function parseContextSize(raw: unknown): ContextSizeSpec | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const type = record.type;
  const value = record.value;
  if (
    (type === "messages" || type === "tokens" || type === "fraction") &&
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  ) {
    return { type, value };
  }
  return undefined;
}

export function resolveSummarizationConfig(
  config: DeepAgentsCodeConfig,
): ResolvedSummarizationConfig {
  const block = config.summarization;
  if (block?.enabled === false) {
    return { enabled: false };
  }

  return {
    enabled: true,
    trigger: parseContextSize(block?.trigger),
    keep: parseContextSize(block?.keep),
  };
}
