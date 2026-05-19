import {
  createDeepAgent,
  createSummarizationMiddleware,
  registerHarnessProfile,
} from "deepagents";
import type { BaseLanguageModel } from "@langchain/core/language_models/base";
import type { DeepAgentsCodeConfig } from "../config/types.js";
import { parseModelRef } from "../model/types.js";
import { resolveSummarizationConfig } from "./summarization-config.js";

type CreateDeepAgentParams = NonNullable<Parameters<typeof createDeepAgent>[0]>;
export type CodeAgent = ReturnType<typeof createDeepAgent>;

function harnessProfileKey(
  model: CreateDeepAgentParams["model"],
  resolvedModelId?: string,
): string {
  if (resolvedModelId) {
    const ref = parseModelRef(resolvedModelId);
    return `${ref.provider}:${ref.model}`;
  }
  if (typeof model === "string") {
    const ref = parseModelRef(model);
    return `${ref.provider}:${ref.model}`;
  }
  if (model && typeof model === "object") {
    const record = model as {
      model?: string;
      model_name?: string;
      modelName?: string;
    };
    const bare =
      record.model ?? record.model_name ?? record.modelName ?? "claude-sonnet-4-20250514";
    const ref = parseModelRef(bare);
    return `${ref.provider}:${ref.model}`;
  }
  return "anthropic:claude-sonnet-4-20250514";
}

function registerSummarizationExclusion(profileKey: string): void {
  registerHarnessProfile(profileKey, {
    excludedMiddleware: ["SummarizationMiddleware"],
  });
}

/**
 * Wraps `createDeepAgent` with configurable summarization trigger/keep from local config.
 */
export function createCodeAgent(
  params: CreateDeepAgentParams & {
    appConfig?: DeepAgentsCodeConfig;
    resolvedModelId?: string;
  },
): CodeAgent {
  const summarization = resolveSummarizationConfig(params.appConfig ?? {});
  const backend = params.backend;
  if (!backend) {
    throw new Error("createCodeAgent requires a backend");
  }

  let customMiddleware = [...(params.middleware ?? [])];

  if (summarization.enabled) {
    const profileKey = harnessProfileKey(params.model, params.resolvedModelId);
    registerSummarizationExclusion(profileKey);

    customMiddleware = [
      createSummarizationMiddleware({
        backend,
        ...(summarization.trigger ? { trigger: summarization.trigger } : {}),
        ...(summarization.keep ? { keep: summarization.keep } : {}),
        ...(params.model && typeof params.model !== "string"
          ? { model: params.model as BaseLanguageModel }
          : {}),
      }),
      ...customMiddleware,
    ];
  }

  return createDeepAgent({
    ...params,
    middleware: customMiddleware,
  });
}
