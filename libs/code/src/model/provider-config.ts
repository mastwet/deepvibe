import type { DeepAgentsCodeConfig } from "../config/types.js";
import { PROVIDERS, type ProviderId } from "./providers-meta.js";
import type { ProviderConfig } from "./types.js";

/** Providers that support manual API endpoint in TUI and init template. */
export const ENDPOINT_CONFIGURABLE_PROVIDERS = ["openai", "anthropic"] as const;

export type EndpointConfigurableProvider =
  (typeof ENDPOINT_CONFIGURABLE_PROVIDERS)[number];

const PROVIDER_BASE_URL_ENV: Partial<Record<ProviderId, string>> = {
  openai: "OPENAI_BASE_URL",
  anthropic: "ANTHROPIC_BASE_URL",
};

/** Normalize `endpoint` alias and env overrides into a single base URL. */
export function resolveProviderBaseURL(
  provider: ProviderId,
  providerConfig?: ProviderConfig,
): string | undefined {
  const normalized = normalizeProviderConfig(providerConfig);
  const fromConfig = normalized?.baseURL?.trim();
  if (fromConfig) return fromConfig;

  const envKey = PROVIDER_BASE_URL_ENV[provider];
  const fromEnv = envKey ? process.env[envKey]?.trim() : undefined;
  if (fromEnv) return fromEnv;

  return PROVIDERS[provider].defaultBaseURL;
}

export function normalizeProviderConfig(
  providerConfig?: ProviderConfig,
): ProviderConfig | undefined {
  if (!providerConfig) return undefined;
  const endpoint =
    typeof providerConfig.endpoint === "string"
      ? providerConfig.endpoint.trim()
      : undefined;
  const baseURL = providerConfig.baseURL?.trim() || endpoint;
  if (!baseURL && !providerConfig.apiKey) {
    return providerConfig;
  }
  return {
    ...providerConfig,
    ...(baseURL ? { baseURL } : {}),
  };
}

export function formatProviderEndpointSummary(
  provider: EndpointConfigurableProvider,
  config?: DeepAgentsCodeConfig,
): string {
  const resolved = resolveProviderBaseURL(
    provider,
    config?.providers?.[provider],
  );
  if (resolved) {
    return resolved.length > 48 ? `${resolved.slice(0, 45)}…` : resolved;
  }
  return "(official default)";
}

export function providerBaseURLEnv(provider: ProviderId): string | undefined {
  return PROVIDER_BASE_URL_ENV[provider];
}
