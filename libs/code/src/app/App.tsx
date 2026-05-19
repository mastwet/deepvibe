import { useState } from "react";
import { useApp, useInput } from "@hermes/ink";
import type { RuntimeController } from "../runtime/controller.js";
import { AppLayout } from "../tui/components/AppLayout.js";
import { ThemeProvider } from "../tui/ThemeContext.js";
import { isOverlayBlocking } from "../tui/components/FloatingOverlays.js";
import { isWindowsTerminal } from "../terminal/platform.js";
import { useAppState, type SessionActions } from "./useAppState.js";

interface AppProps {
  runtime: RuntimeController;
  cwd: string;
  sessionActions?: SessionActions;
  skillLaunchMessage?: string;
}

export function App({
  runtime,
  cwd,
  sessionActions,
  skillLaunchMessage,
}: AppProps) {
  const { exit } = useApp();
  const {
    state,
    submit,
    appendComposer,
    setComposer,
    resolveApproval,
    resolveMcpTrust,
    interrupt,
    composerDisabled,
    dispatch,
    closeSessionPicker,
    closeModelPicker,
    closeAgentPicker,
    selectModel,
    selectSession,
    selectAgent,
  } = useAppState(runtime, cwd, sessionActions, { skillLaunchMessage });

  const [shiftHeld, setShiftHeld] = useState(false);
  const blocked = isOverlayBlocking(state);

  useInput((input, key) => {
    if (blocked && !state.showCommandPalette) {
      if (key.escape) {
        if (state.showSessionPicker) {
          closeSessionPicker();
          return;
        }
        if (state.showModelPicker) {
          closeModelPicker();
          return;
        }
        if (state.showAgentPicker) {
          closeAgentPicker();
          return;
        }
      }
      if (
        state.showSessionPicker ||
        state.showModelPicker ||
        state.showAgentPicker
      ) {
        return;
      }
    }

    if (key.ctrl && input === "c") {
      if (state.runtimeStatus === "running" || state.runtimeStatus === "loading") {
        interrupt();
        return;
      }
      exit();
      return;
    }

    if (key.escape) {
      if (state.showCommandPalette) {
        dispatch({ type: "palette.toggle", open: false });
        return;
      }
      if (state.showSessionPicker) {
        closeSessionPicker();
        return;
      }
      if (state.showModelPicker) {
        closeModelPicker();
        return;
      }
      if (state.showAgentPicker) {
        closeAgentPicker();
        return;
      }
      if (state.pendingApproval) {
        resolveApproval("reject");
        return;
      }
      setComposer("");
      return;
    }

    if (state.pendingMcpTrust) {
      if (input === "y" || input === "Y") {
        resolveMcpTrust(true);
        return;
      }
      if (input === "n" || input === "N") {
        resolveMcpTrust(false);
        return;
      }
      return;
    }

    if (state.pendingApproval) {
      if (input === "a") {
        resolveApproval("approve");
        return;
      }
      if (input === "r") {
        resolveApproval("reject");
        return;
      }
      if (input === "A") {
        resolveApproval("always");
        return;
      }
      return;
    }

    if (key.ctrl && input === "p") {
      dispatch({ type: "palette.toggle" });
      return;
    }

    if (key.return) {
      const multiline =
        isWindowsTerminal() ? key.ctrl : shiftHeld || key.shift;
      if (multiline) {
        appendComposer("\n");
        return;
      }
      if (submit() === "quit") {
        exit();
      }
      return;
    }

    if (key.upArrow && Object.keys(state.toolCalls).length > 0) {
      const ids = Object.keys(state.toolCalls);
      const idx = state.selectedToolId
        ? ids.indexOf(state.selectedToolId)
        : -1;
      const next = ids[Math.max(0, idx - 1)] ?? ids[0];
      dispatch({ type: "tool.select", toolCallId: next });
      return;
    }

    if (key.downArrow && Object.keys(state.toolCalls).length > 0) {
      const ids = Object.keys(state.toolCalls);
      const idx = state.selectedToolId
        ? ids.indexOf(state.selectedToolId)
        : -1;
      const next = ids[Math.min(ids.length - 1, idx + 1)] ?? ids[0];
      dispatch({ type: "tool.select", toolCallId: next });
      return;
    }

    if (key.tab && state.selectedToolId) {
      dispatch({ type: "tool.toggle", toolCallId: state.selectedToolId });
      return;
    }

    if (key.backspace || key.delete) {
      setComposer(state.composer.slice(0, -1));
      return;
    }

    if (key.shift) {
      setShiftHeld(true);
      return;
    }

    if (!composerDisabled && !blocked && input && !key.ctrl && !key.meta) {
      appendComposer(input);
    }
  });

  return (
    <ThemeProvider>
      <AppLayout
        state={state}
        composerDisabled={composerDisabled}
        sessionActions={sessionActions}
        onToggleTool={(id) => dispatch({ type: "tool.toggle", toolCallId: id })}
        onCloseSessionPicker={closeSessionPicker}
        onCloseModelPicker={closeModelPicker}
        onCloseAgentPicker={closeAgentPicker}
        onSelectSession={selectSession}
        onSelectModel={selectModel}
        onSelectAgent={selectAgent}
      />
    </ThemeProvider>
  );
}
