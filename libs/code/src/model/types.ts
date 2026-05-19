import {
  hasAnyProviderPrefix,
  matchProviderPrefix,
  type ProviderId,
} from "./providers-meta.js";

export type { ProviderId } from "./providers-meta.js";
export { PROVIDER_IDS, isProviderId, hasAnyProviderPrefix } from "./providers-meta.js";

export interface ModelRef {
  provider: ProviderId;
  model: string;
}

export interface ProviderConfig {
  apiKey?: string;
  /** OpenAI-compatible or Anthropic API base URL (proxy, Azure, private gateway). */
  baseURL?: string;
  /** Alias for `baseURL` (same meaning). */
  endpoint?: string;
  [key: string]: unknown;
}

export type ProvidersConfig = Partial<Record<ProviderId, ProviderConfig>>;

export const DEFAULT_MODEL_REF = "openai:gpt-5.4";

export function inferProviderFromModelName(model: string): ProviderId {
  const bare = model.trim();
  if (/^claude/i.test(bare)) return "anthropic";
  if (/^gpt-|^o[134]-/i.test(bare)) return "openai";
  if (/^deepseek/i.test(bare)) return "deepseek";
  if (/^qwen/i.test(bare)) return "dashscope";
  if (/^glm/i.test(bare)) return "zhipu";
  if (/^moonshot|^kimi/i.test(bare)) return "moonshot";
  if (/^ernie/i.test(bare)) return "baidu";
  if (/^doubao|^ep-/i.test(bare)) return "doubao";
  if (/^abab/i.test(bare)) return "minimax";
  if (/^hunyuan/i.test(bare)) return "hunyuan";
  return "openai";
}

export function parseModelRef(raw: string): ModelRef {
  const trimmed = raw.trim();
  const prefixed = matchProviderPrefix(trimmed);
  if (prefixed) {
    return prefixed;
  }
  return {
    provider: inferProviderFromModelName(trimmed),
    model: trimmed,
  };
}

export function formatModelRef(ref: ModelRef): string {
  return `${ref.provider}:${ref.model}`;
}

export function normalizeModelId(raw?: string): string {
  if (!raw?.trim()) return DEFAULT_MODEL_REF;
  const ref = parseModelRef(raw);
  return formatModelRef(ref);
}

export function bareModelName(modelId: string): string {
  return parseModelRef(modelId).model;
}

export function hasProviderPrefix(raw: string): boolean {
  return hasAnyProviderPrefix(raw);
}
