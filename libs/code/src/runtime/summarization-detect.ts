/** Snapshot of deepagents built-in summarization middleware state. */
export interface SummarizationNotice {
  cutoffIndex: number;
  historyFilePath?: string | null;
}

export function extractSummarizationNotice(
  values: unknown,
): SummarizationNotice | undefined {
  if (!values || typeof values !== "object") return undefined;

  const raw = (values as Record<string, unknown>)._summarizationEvent;
  if (!raw || typeof raw !== "object") return undefined;

  const event = raw as {
    cutoffIndex?: number;
    filePath?: string | null;
  };

  if (typeof event.cutoffIndex !== "number") return undefined;

  return {
    cutoffIndex: event.cutoffIndex,
    historyFilePath: event.filePath,
  };
}
