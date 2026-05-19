import { Box, ScrollBox } from "@hermes/ink";
import type { UIState } from "../../runtime/reducer.js";
import { Fg } from "../themed.js";
import { MessageRow } from "./MessageRow.js";
import { ToolRow } from "./ToolRow.js";

interface TranscriptProps {
  state: UIState;
  selectedToolId?: string;
  onToggleTool: (id: string) => void;
}

function EmptyState({ status }: { status: UIState["runtimeStatus"] }) {
  const messages: Record<UIState["runtimeStatus"], string> = {
    idle: "Send a message to start. Demo mode — no API keys needed.",
    loading: "Starting…",
    running: "Agent is working…",
    interrupted: "Run interrupted. Send another message to continue.",
    failed: "Something went wrong. Check the status bar.",
    completed: "Run completed. Send another message to continue.",
  };
  return (
    <Box flexDirection="column" marginY={1}>
      <Fg c="muted">{messages[status]}</Fg>
    </Box>
  );
}

export function Transcript({
  state,
  selectedToolId,
  onToggleTool,
}: TranscriptProps) {
  const toolList = Object.values(state.toolCalls);
  const hasContent =
    state.messages.length > 0 || toolList.length > 0 || state.runtimeError;

  return (
    <ScrollBox flexGrow={1} stickyScroll>
      <Box flexDirection="column">
        {!hasContent ? <EmptyState status={state.runtimeStatus} /> : null}
        {state.runtimeError ? (
          <Fg c="error">Error: {state.runtimeError}</Fg>
        ) : null}
        {state.messages.map((msg) => (
          <MessageRow key={msg.id} message={msg} />
        ))}
        {toolList.map((tool) => (
          <ToolRow
            key={tool.id}
            tool={tool}
            selected={selectedToolId === tool.id}
            onToggle={() => onToggleTool(tool.id)}
          />
        ))}
      </Box>
    </ScrollBox>
  );
}
