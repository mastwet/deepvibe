import { ChatAnthropic } from "@langchain/anthropic";
import { ChatOpenAI } from "@langchain/openai";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { DeepAgentsCodeConfig } from "../config/types.js";
import {
  normalizeProviderConfig,
  resolveProviderBaseURL,
} from "./provider-config.js";
import {
  isOpenAICompatibleProvider,
  providerEnvKey,
  type ProviderId,
} from "./providers-meta.js";
import type { ModelRef, ProviderConfig } from "./types.js";

export const PROVIDER_ENV_KEYS: Record<ProviderId, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
  deepseek: "DEEPSEEK_API_KEY",
  dashscope: "DASHSCOPE_API_KEY",
  zhipu: "ZHIPU_API_KEY",
  moonshot: "MOONSHOT_API_KEY",
  baidu: "QIANFAN_API_KEY",
  doubao: "ARK_API_KEY",
  minimax: "MINIMAX_API_KEY",
  hunyuan: "HUNYUAN_API_KEY",
};

export function providerApiKeyEnv(provider: ProviderId): string {
  return providerEnvKey(provider);
}

function readApiKey(
  provider: ProviderId,
  providerConfig?: ProviderConfig,
): string | undefined {
  const normalized = normalizeProviderConfig(providerConfig);
  const fromConfig = normalized?.apiKey?.trim();
  if (fromConfig) return fromConfig;
  return process.env[PROVIDER_ENV_KEYS[provider]]?.trim() || undefined;
}

export function isProviderConfigured(
  provider: ProviderId,
  config?: DeepAgentsCodeConfig,
): boolean {
  return Boolean(readApiKey(provider, config?.providers?.[provider]));
}

export function createChatModelForProvider(
  ref: ModelRef,
  providerConfig?: ProviderConfig,
): BaseChatModel {
  const normalized = normalizeProviderConfig(providerConfig);
  const apiKey = readApiKey(ref.provider, normalized);

  if (!apiKey) {
    throw new Error(
      `${PROVIDER_ENV_KEYS[ref.provider]} is required for ${ref.provider} models. ` +
        `Set the key in the environment, [providers.${ref.provider}] in ~/.deepvibe/config.toml, or use --demo.`,
    );
  }

  if (ref.provider === "anthropic") {
    const baseURL = resolveProviderBaseURL(ref.provider, normalized);
    return new ChatAnthropic({
      model: ref.model,
      temperature: 0,
      apiKey,
      ...(baseURL ? { anthropicApiUrl: baseURL } : {}),
    });
  }

  if (isOpenAICompatibleProvider(ref.provider)) {
    const baseURL = resolveProviderBaseURL(ref.provider, normalized);
    return new ChatOpenAI({
      model: ref.model,
      temperature: 0,
      apiKey,
      ...(baseURL ? { configuration: { baseURL } } : {}),
    });
  }

  throw new Error(`Unsupported provider: ${ref.provider}`);
}
