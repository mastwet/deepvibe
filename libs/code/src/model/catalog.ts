import type { DeepAgentsCodeConfig } from "../config/types.js";
import type { ProviderId } from "./types.js";
import { parseModelRef } from "./types.js";

export interface SelectableModel {
  id: string;
  label: string;
}

export const BUILTIN_MODELS: SelectableModel[] = [
  {
    id: "anthropic:claude-sonnet-4-20250514",
    label: "Claude Sonnet 4",
  },
  {
    id: "anthropic:claude-3-5-sonnet-latest",
    label: "Claude 3.5 Sonnet",
  },
  { id: "openai:gpt-4.1", label: "GPT-4.1" },
  { id: "openai:gpt-4.1-mini", label: "GPT-4.1 Mini" },
  { id: "demo-model", label: "Demo (no API)" },
];

function configuredProviders(config?: DeepAgentsCodeConfig): Set<ProviderId> | null {
  const keys = config?.providers
    ? (Object.keys(config.providers) as ProviderId[]).filter(
        (k) => k === "anthropic" || k === "openai",
      )
    : [];
  if (keys.length === 0) return null;
  return new Set(keys);
}

/** Models shown in the TUI picker (builtin list filtered by config.providers when set). */
export function listSelectableModels(
  config?: DeepAgentsCodeConfig,
): SelectableModel[] {
  const allowed = configuredProviders(config);
  if (!allowed) return [...BUILTIN_MODELS];

  return BUILTIN_MODELS.filter((entry) => {
    if (entry.id === "demo-model") return true;
    return allowed.has(parseModelRef(entry.id).provider);
  });
}
