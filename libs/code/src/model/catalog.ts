import type { DeepAgentsCodeConfig } from "../config/types.js";
import { isProviderConfigured } from "./registry.js";
import { PROVIDER_IDS, type ProviderId } from "./providers-meta.js";
import { parseModelRef } from "./types.js";

export interface SelectableModel {
  id: string;
  label: string;
  /** True when the provider for this model has no API key available. */
  unconfigured?: boolean;
}

export const BUILTIN_MODELS: SelectableModel[] = [
  { id: "openai:gpt-5.4", label: "GPT-5.4" },
  { id: "openai:gpt-4.1", label: "GPT-4.1" },
  { id: "openai:gpt-4.1-mini", label: "GPT-4.1 Mini" },
  { id: "deepseek:deepseek-chat", label: "DeepSeek Chat" },
  { id: "deepseek:deepseek-reasoner", label: "DeepSeek Reasoner" },
  { id: "dashscope:qwen-plus", label: "通义千问 Plus" },
  { id: "dashscope:qwen-turbo", label: "通义千问 Turbo" },
  { id: "dashscope:qwen-max", label: "通义千问 Max" },
  { id: "zhipu:glm-4-plus", label: "智谱 GLM-4 Plus" },
  { id: "zhipu:glm-4-flash", label: "智谱 GLM-4 Flash" },
  { id: "moonshot:moonshot-v1-8k", label: "Kimi 8K" },
  { id: "moonshot:moonshot-v1-32k", label: "Kimi 32K" },
  { id: "baidu:ernie-4.0-8k", label: "文心 ERNIE 4.0" },
  { id: "doubao:doubao-1-5-pro-32k", label: "豆包 1.5 Pro 32K" },
  { id: "minimax:abab6.5s-chat", label: "MiniMax abab6.5s" },
  { id: "hunyuan:hunyuan-pro", label: "混元 Pro" },
  { id: "demo-model", label: "Demo (no API)" },
];

function configuredProviders(config?: DeepAgentsCodeConfig): Set<ProviderId> | null {
  if (!config?.providers) return null;
  const keys = Object.keys(config.providers).filter((k): k is ProviderId =>
    (PROVIDER_IDS as readonly string[]).includes(k),
  );
  if (keys.length === 0) return null;
  return new Set(keys);
}

/** Providers with an API key available (config or env var). */
export function providersWithKeys(config?: DeepAgentsCodeConfig): Set<ProviderId> {
  const result = new Set<ProviderId>();
  for (const id of PROVIDER_IDS) {
    if (isProviderConfigured(id, config)) {
      result.add(id);
    }
  }
  return result;
}

/** Models shown in the TUI picker (builtin list filtered by config.providers when set). */
export function listSelectableModels(
  config?: DeepAgentsCodeConfig,
): SelectableModel[] {
  const allowed = configuredProviders(config);
  const withKeys = providersWithKeys(config);

  const models = allowed
    ? BUILTIN_MODELS.filter((entry) => {
        if (entry.id === "demo-model") return true;
        return allowed.has(parseModelRef(entry.id).provider);
      })
    : [...BUILTIN_MODELS];

  return models.map((m) => {
    if (m.id === "demo-model") return m;
    const provider = parseModelRef(m.id).provider;
    return withKeys.size > 0 && !withKeys.has(provider)
      ? { ...m, unconfigured: true }
      : m;
  });
}
