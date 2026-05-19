import { describe, expect, it } from "vitest";
import { extractSummarizationNotice } from "./summarization-detect.js";

describe("extractSummarizationNotice", () => {
  it("reads _summarizationEvent from agent state", () => {
    const notice = extractSummarizationNotice({
      messages: [],
      _summarizationEvent: {
        cutoffIndex: 42,
        filePath: "/tmp/history.md",
      },
    });
    expect(notice?.cutoffIndex).toBe(42);
    expect(notice?.historyFilePath).toBe("/tmp/history.md");
  });

  it("returns undefined when absent", () => {
    expect(extractSummarizationNotice({ messages: [] })).toBeUndefined();
  });
});
