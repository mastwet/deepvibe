import type { ModelPricing } from "../config/types.js";
import type { TokenUsage } from "./usage.js";

export type { ModelPricing };

const DEFAULT_PRICING: ModelPricing = {
  inputPerMillion: 3,
  outputPerMillion: 15,
};

const MODEL_PRICING: Array<{ match: RegExp; pricing: ModelPricing }> = [
  {
    match: /opus/i,
    pricing: { inputPerMillion: 15, outputPerMillion: 75 },
  },
  {
    match: /sonnet/i,
    pricing: { inputPerMillion: 3, outputPerMillion: 15 },
  },
  {
    match: /haiku/i,
    pricing: { inputPerMillion: 0.8, outputPerMillion: 4 },
  },
];

function pricingLookupId(modelId: string): string {
  const colon = modelId.indexOf(":");
  return colon >= 0 ? modelId.slice(colon + 1) : modelId;
}

export function resolveModelPricing(
  modelId: string,
  overrides?: Record<string, ModelPricing>,
): ModelPricing {
  const bare = pricingLookupId(modelId);
  if (overrides?.[modelId]) return overrides[modelId]!;
  if (overrides?.[bare]) return overrides[bare]!;

  for (const { match, pricing } of MODEL_PRICING) {
    if (match.test(bare)) return pricing;
  }
  return DEFAULT_PRICING;
}

export function estimateUsageCostUsd(
  usage: TokenUsage,
  modelId: string,
  overrides?: Record<string, ModelPricing>,
): number | undefined {
  const input = usage.inputTokens ?? 0;
  const output = usage.outputTokens ?? 0;
  if (input === 0 && output === 0) return undefined;

  const pricing = resolveModelPricing(modelId, overrides);
  const cost =
    (input / 1_000_000) * pricing.inputPerMillion +
    (output / 1_000_000) * pricing.outputPerMillion;
  return Math.round(cost * 10_000) / 10_000;
}

export function formatTokenPlaceholder(
  usage: TokenUsage,
  estimatedUsd?: number,
): string {
  const total =
    usage.totalTokens ??
    (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
  if (total <= 0) return "—";
  const tok =
    total >= 1000 ? `${(total / 1000).toFixed(1)}k` : String(total);
  if (estimatedUsd === undefined) return tok;
  const usd =
    estimatedUsd < 0.01 ? "<$0.01" : `$${estimatedUsd.toFixed(2)}`;
  return `${tok} · ${usd}`;
}
