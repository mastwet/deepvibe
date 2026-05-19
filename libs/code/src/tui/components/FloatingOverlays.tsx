import { Box } from "@hermes/ink";
import { SessionPicker } from "./SessionPicker.js";
import { ModelPicker } from "./ModelPicker.js";
import { AgentPicker } from "./AgentPicker.js";
import { McpViewer } from "./McpViewer.js";

interface FloatingOverlaysProps {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showAgentPicker: boolean;
  showMcpViewer: boolean;
  currentModel: string;
  currentAgent: string;
  loadedMcpToolNames: string[];
  onCloseSessionPicker: () => void;
  onCloseModelPicker: () => void;
  onCloseAgentPicker: () => void;
  onCloseMcpViewer: () => void;
  onSelectSession: (sessionId: string) => void;
  onSelectModel: (modelId: string) => void;
  onSelectAgent: (agentName: string) => void;
  onModelSystemMessage?: (content: string) => void;
}

export function FloatingOverlays({
  showSessionPicker,
  showModelPicker,
  showAgentPicker,
  showMcpViewer,
  currentModel,
  currentAgent,
  loadedMcpToolNames,
  onCloseSessionPicker,
  onCloseModelPicker,
  onCloseAgentPicker,
  onCloseMcpViewer,
  onSelectSession,
  onSelectModel,
  onSelectAgent,
  onModelSystemMessage,
}: FloatingOverlaysProps) {
  if (
    !showSessionPicker &&
    !showModelPicker &&
    !showAgentPicker &&
    !showMcpViewer
  ) {
    return null;
  }

  return (
    <Box
      flexDirection="column"
      position="absolute"
      bottom="100%"
      left={0}
      width="100%"
    >
      {showSessionPicker ? (
        <SessionPicker
          onCancel={onCloseSessionPicker}
          onSelect={(id) => {
            onCloseSessionPicker();
            onSelectSession(id);
          }}
        />
      ) : null}
      {showModelPicker ? (
        <ModelPicker
          currentModel={currentModel}
          onCancel={onCloseModelPicker}
          onSystemMessage={onModelSystemMessage}
          onSelect={(id) => {
            onCloseModelPicker();
            onSelectModel(id);
          }}
        />
      ) : null}
      {showAgentPicker ? (
        <AgentPicker
          currentAgent={currentAgent}
          onCancel={onCloseAgentPicker}
          onSelect={(name) => {
            onCloseAgentPicker();
            onSelectAgent(name);
          }}
        />
      ) : null}
      {showMcpViewer ? (
        <McpViewer
          loadedToolNames={loadedMcpToolNames}
          onClose={onCloseMcpViewer}
        />
      ) : null}
    </Box>
  );
}

export function isOverlayBlocking(state: {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showAgentPicker: boolean;
  showMcpViewer?: boolean;
  showCommandPalette: boolean;
  pendingApproval?: unknown;
  pendingMcpTrust?: unknown;
}): boolean {
  return Boolean(
    state.showSessionPicker ||
      state.showModelPicker ||
      state.showAgentPicker ||
      state.showMcpViewer ||
      state.showCommandPalette ||
      state.pendingApproval ||
      state.pendingMcpTrust,
  );
}
