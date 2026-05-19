import { buildRichDiffPreview } from "./diff-format.js";

export function buildDiffPreview(
  toolName: string,
  args: unknown,
): string | undefined {
  return buildRichDiffPreview(toolName, args)?.raw;
}

export { buildRichDiffPreview } from "./diff-format.js";
export type { DiffLine, DiffPreviewResult } from "./diff-format.js";