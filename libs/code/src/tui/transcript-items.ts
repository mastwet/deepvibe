import type {
  ToolCallState,
  TranscriptMessage,
  UIState,
} from "../runtime/reducer.js";

export type TranscriptItem =
  | { kind: "message"; message: TranscriptMessage }
  | { kind: "tools"; toolIds: string[] };

export interface TranscriptRow {
  key: string;
  index: number;
  item: TranscriptItem;
}

export function anchorMessageIdForTool(state: UIState): string | undefined {
  const lastAssistant = [...state.messages].reverse().find((m) => m.role === "assistant");
  if (lastAssistant) return lastAssistant.id;
  return state.messages[state.messages.length - 1]?.id;
}

export function buildTranscriptRows(state: UIState): TranscriptRow[] {
  const toolsByAnchor = new Map<string, string[]>();
  const orphanTools: string[] = [];

  for (const tool of Object.values(state.toolCalls)) {
    const anchor = tool.anchorMessageId;
    if (!anchor) {
      orphanTools.push(tool.id);
      continue;
    }
    const list = toolsByAnchor.get(anchor) ?? [];
    list.push(tool.id);
    toolsByAnchor.set(anchor, list);
  }

  const rows: TranscriptRow[] = [];
  let index = 0;

  for (const message of state.messages) {
    rows.push({
      key: message.id,
      index: index++,
      item: { kind: "message", message },
    });
    const toolIds = toolsByAnchor.get(message.id);
    if (toolIds?.length) {
      rows.push({
        key: `${message.id}:tools`,
        index: index++,
        item: { kind: "tools", toolIds: [...toolIds] },
      });
    }
  }

  if (orphanTools.length > 0) {
    rows.push({
      key: "__orphan_tools__",
      index: index++,
      item: { kind: "tools", toolIds: orphanTools },
    });
  }

  return rows;
}

export function activeToolsForMessage(
  toolCalls: Record<string, ToolCallState>,
  toolIds: string[],
): ToolCallState[] {
  return toolIds
    .map((id) => toolCalls[id])
    .filter((t): t is ToolCallState => Boolean(t));
}

export function estimateTranscriptRowHeight(
  row: TranscriptRow,
  toolCalls: Record<string, ToolCallState>,
  cols: number,
): number {
  if (row.item.kind === "message") {
    const lines = Math.max(1, Math.ceil(row.item.message.content.length / Math.max(cols, 40)));
    const label = 1;
    return label + lines + (row.item.message.streaming ? 1 : 0);
  }
  const tools = activeToolsForMessage(toolCalls, row.item.toolIds);
  return Math.max(2, tools.length * 2);
}
