import { AIMessage, AIMessageChunk } from "@langchain/core/messages";

export interface TokenUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export function extractTokenUsage(message: unknown): TokenUsage | undefined {
  const meta =
    (AIMessageChunk.isInstance(message) || AIMessage.isInstance(message)) &&
    message.usage_metadata
      ? message.usage_metadata
      : undefined;

  if (!meta) return undefined;

  const inputTokens = meta.input_tokens;
  const outputTokens = meta.output_tokens;
  const totalTokens = meta.total_tokens;

  if (
    inputTokens === undefined &&
    outputTokens === undefined &&
    totalTokens === undefined
  ) {
    return undefined;
  }

  return { inputTokens, outputTokens, totalTokens };
}

export function mergeUsage(
  current: TokenUsage | undefined,
  next: TokenUsage,
): TokenUsage {
  return {
    inputTokens: (current?.inputTokens ?? 0) + (next.inputTokens ?? 0),
    outputTokens: (current?.outputTokens ?? 0) + (next.outputTokens ?? 0),
    totalTokens: (current?.totalTokens ?? 0) + (next.totalTokens ?? 0),
  };
}
