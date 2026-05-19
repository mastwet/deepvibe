import { Box } from "@hermes/ink";
import { SessionPicker } from "./SessionPicker.js";
import { ModelPicker } from "./ModelPicker.js";
import { AgentPicker } from "./AgentPicker.js";

interface FloatingOverlaysProps {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showAgentPicker: boolean;
  currentModel: string;
  currentAgent: string;
  onCloseSessionPicker: () => void;
  onCloseModelPicker: () => void;
  onCloseAgentPicker: () => void;
  onSelectSession: (sessionId: string) => void;
  onSelectModel: (modelId: string) => void;
  onSelectAgent: (agentName: string) => void;
}

export function FloatingOverlays({
  showSessionPicker,
  showModelPicker,
  showAgentPicker,
  currentModel,
  currentAgent,
  onCloseSessionPicker,
  onCloseModelPicker,
  onCloseAgentPicker,
  onSelectSession,
  onSelectModel,
  onSelectAgent,
}: FloatingOverlaysProps) {
  if (!showSessionPicker && !showModelPicker && !showAgentPicker) return null;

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
    </Box>
  );
}

export function isOverlayBlocking(state: {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showAgentPicker: boolean;
  showCommandPalette: boolean;
  pendingApproval?: unknown;
  pendingMcpTrust?: unknown;
}): boolean {
  return Boolean(
    state.showSessionPicker ||
      state.showModelPicker ||
      state.showAgentPicker ||
      state.showCommandPalette ||
      state.pendingApproval ||
      state.pendingMcpTrust,
  );
}
