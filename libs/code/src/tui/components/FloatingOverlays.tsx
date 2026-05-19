import { Box } from "@hermes/ink";
import { SessionPicker } from "./SessionPicker.js";
import { ModelPicker } from "./ModelPicker.js";

interface FloatingOverlaysProps {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  currentModel: string;
  onCloseSessionPicker: () => void;
  onCloseModelPicker: () => void;
  onSelectSession: (sessionId: string) => void;
  onSelectModel: (modelId: string) => void;
}

export function FloatingOverlays({
  showSessionPicker,
  showModelPicker,
  currentModel,
  onCloseSessionPicker,
  onCloseModelPicker,
  onSelectSession,
  onSelectModel,
}: FloatingOverlaysProps) {
  if (!showSessionPicker && !showModelPicker) return null;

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
    </Box>
  );
}

export function isOverlayBlocking(state: {
  showSessionPicker: boolean;
  showModelPicker: boolean;
  showCommandPalette: boolean;
  pendingApproval?: unknown;
  pendingMcpTrust?: unknown;
}): boolean {
  return Boolean(
    state.showSessionPicker ||
      state.showModelPicker ||
      state.showCommandPalette ||
      state.pendingApproval ||
      state.pendingMcpTrust,
  );
}
