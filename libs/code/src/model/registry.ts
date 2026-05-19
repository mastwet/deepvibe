import { ChatAnthropic } from "@langchain/anthropic";
import { ChatOpenAI } from "@langchain/openai";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { ProviderConfig, ProviderId } from "./types.js";
import type { ModelRef } from "./types.js";

export const PROVIDER_ENV_KEYS: Record<ProviderId, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
};

export function providerApiKeyEnv(provider: ProviderId): string {
  return PROVIDER_ENV_KEYS[provider];
}

export function isProviderConfigured(provider: ProviderId): boolean {
  return Boolean(process.env[PROVIDER_ENV_KEYS[provider]]?.trim());
}

export function createChatModelForProvider(
  ref: ModelRef,
  providerConfig?: ProviderConfig,
): BaseChatModel {
  const apiKey =
    providerConfig?.apiKey ??
    process.env[PROVIDER_ENV_KEYS[ref.provider]]?.trim();

  if (!apiKey) {
    throw new Error(
      `${PROVIDER_ENV_KEYS[ref.provider]} is required for ${ref.provider} models. ` +
        `Set the key or use --demo for offline TUI.`,
    );
  }

  switch (ref.provider) {
    case "anthropic":
      return new ChatAnthropic({
        model: ref.model,
        temperature: 0,
        apiKey,
        ...(providerConfig?.baseURL
          ? { anthropicApiUrl: String(providerConfig.baseURL) }
          : {}),
      });
    case "openai":
      return new ChatOpenAI({
        model: ref.model,
        temperature: 0,
        apiKey,
        ...(providerConfig?.baseURL
          ? { configuration: { baseURL: String(providerConfig.baseURL) } }
          : {}),
      });
    default: {
      const _exhaustive: never = ref.provider;
      throw new Error(`Unsupported provider: ${String(_exhaustive)}`);
    }
  }
}
