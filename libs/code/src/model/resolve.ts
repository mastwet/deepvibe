import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { DeepAgentsCodeConfig } from "../config/types.js";
import { providerEnvKey } from "./providers-meta.js";
import {
  createChatModelForProvider,
  isProviderConfigured,
} from "./registry.js";
import type { ProviderId } from "./providers-meta.js";
import {
  DEFAULT_MODEL_REF,
  formatModelRef,
  parseModelRef,
  type ModelRef,
} from "./types.js";

const ENV_MODEL_BY_PROVIDER: Partial<Record<ProviderId, string>> = {
  anthropic: "ANTHROPIC_MODEL",
  openai: "OPENAI_MODEL",
  deepseek: "DEEPSEEK_MODEL",
  dashscope: "DASHSCOPE_MODEL",
  zhipu: "ZHIPU_MODEL",
  moonshot: "MOONSHOT_MODEL",
  baidu: "QIANFAN_MODEL",
  doubao: "DOUBAO_MODEL",
  minimax: "MINIMAX_MODEL",
  hunyuan: "HUNYUAN_MODEL",
};

function envDefaultModelId(): string | undefined {
  if (process.env.DEEPAGENTS_MODEL?.trim()) {
    return process.env.DEEPAGENTS_MODEL.trim();
  }
  for (const [provider, envName] of Object.entries(ENV_MODEL_BY_PROVIDER)) {
    const bare = process.env[envName]?.trim();
    if (!bare) continue;
    return bare.includes(":") ? bare : `${provider}:${bare}`;
  }
  return undefined;
}

export function resolveModelRef(
  modelId?: string,
  config?: DeepAgentsCodeConfig,
): ModelRef {
  const raw =
    modelId?.trim() ||
    config?.defaultModel?.trim() ||
    envDefaultModelId() ||
    DEFAULT_MODEL_REF;
  return parseModelRef(raw);
}

export function resolveModelId(
  modelId?: string,
  config?: DeepAgentsCodeConfig,
): string {
  return formatModelRef(resolveModelRef(modelId, config));
}

export function resolveChatModel(
  modelId?: string,
  config?: DeepAgentsCodeConfig,
): BaseChatModel {
  const ref = resolveModelRef(modelId, config);
  if (!isProviderConfigured(ref.provider, config)) {
    throw new Error(
      `${providerApiKeyLabel(ref.provider)} is required for ${formatModelRef(ref)}. ` +
        `Set the key in the environment, [providers.${ref.provider}] in ~/.deepvibe/config.toml, or use --demo.`,
    );
  }
  return createChatModelForProvider(
    ref,
    config?.providers?.[ref.provider],
  );
}

function providerApiKeyLabel(provider: ModelRef["provider"]): string {
  return providerEnvKey(provider);
}
