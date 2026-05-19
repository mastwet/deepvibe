export type ProviderId = "anthropic" | "openai";

export interface ModelRef {
  provider: ProviderId;
  model: string;
}

export interface ProviderConfig {
  apiKey?: string;
  baseURL?: string;
  [key: string]: unknown;
}

export type ProvidersConfig = Partial<Record<ProviderId, ProviderConfig>>;

export const DEFAULT_MODEL_REF = "anthropic:claude-sonnet-4-20250514";

const PROVIDER_PREFIX = /^(anthropic|openai):/;

export function isProviderId(value: string): value is ProviderId {
  return value === "anthropic" || value === "openai";
}

export function inferProviderFromModelName(model: string): ProviderId {
  if (/^gpt-|^o[134]-/i.test(model)) return "openai";
  return "anthropic";
}

export function parseModelRef(raw: string): ModelRef {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(anthropic|openai):(.+)$/);
  if (match) {
    return {
      provider: match[1] as ProviderId,
      model: match[2]!,
    };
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
  return PROVIDER_PREFIX.test(raw.trim());
}
