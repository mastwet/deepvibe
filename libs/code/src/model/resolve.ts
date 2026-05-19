import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { DeepAgentsCodeConfig } from "../config/types.js";
import {
  createChatModelForProvider,
  isProviderConfigured,
} from "./registry.js";
import {
  DEFAULT_MODEL_REF,
  formatModelRef,
  parseModelRef,
  type ModelRef,
} from "./types.js";

function envDefaultModelId(): string | undefined {
  if (process.env.DEEPAGENTS_MODEL?.trim()) {
    return process.env.DEEPAGENTS_MODEL.trim();
  }
  if (process.env.ANTHROPIC_MODEL?.trim()) {
    const bare = process.env.ANTHROPIC_MODEL.trim();
    return bare.includes(":") ? bare : `anthropic:${bare}`;
  }
  if (process.env.OPENAI_MODEL?.trim()) {
    const bare = process.env.OPENAI_MODEL.trim();
    return bare.includes(":") ? bare : `openai:${bare}`;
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
  if (!isProviderConfigured(ref.provider)) {
    throw new Error(
      `${providerApiKeyLabel(ref.provider)} is required for ${formatModelRef(ref)}. ` +
        `Use --demo for offline TUI.`,
    );
  }
  return createChatModelForProvider(
    ref,
    config?.providers?.[ref.provider],
  );
}

function providerApiKeyLabel(provider: ModelRef["provider"]): string {
  return provider === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENAI_API_KEY";
}
