import { useCallback, useEffect, useRef, useState } from "react";
import { useApp, useInput } from "@hermes/ink";
import type { RuntimeController } from "../runtime/controller.js";
import { AppLayout } from "../tui/components/AppLayout.js";
import { ThemeProvider } from "../tui/ThemeContext.js";
import { themeByName } from "../tui/theme.js";
import { isOverlayBlocking } from "../tui/components/FloatingOverlays.js";
import { isWindowsTerminal } from "../terminal/platform.js";
import { copyToClipboard } from "../terminal/clipboard.js";
import { applyComposerTabCompletion } from "../tui/composer-completion.js";
import { useAppState, type SessionActions } from "./useAppState.js";
import { loadConfig, saveConfig } from "../config/loader.js";
import type { SandboxProvider } from "../sandbox/types.js";

interface AppProps {
  runtime: RuntimeController;
  cwd: string;
  sessionActions?: SessionActions;
  skillLaunchMessage?: string;
  sandboxProvider?: SandboxProvider;
}

export function App({
  runtime,
  cwd,
  sessionActions,
  skillLaunchMessage,
  sandboxProvider,
}: AppProps) {
  const { exit } = useApp();

  const [themeName, setThemeName] = useState<"dark" | "light">("dark");
  const themeInitialized = useRef(false);
  const themeNameRef = useRef(themeName);
  themeNameRef.current = themeName;

  useEffect(() => {
    void loadConfig().then((cfg) => {
      if (cfg.theme === "light" || cfg.theme === "dark") {
        setThemeName(cfg.theme);
      }
      themeInitialized.current = true;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeName((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      void loadConfig().then((cfg) => saveConfig({ ...cfg, theme: next }));
      return next;
    });
  }, []);

  const {
    state,
    skillNames,
    submit,
    appendComposer,
    setComposer,
    resolveApproval,
    cancelUserQuestion,
    resolveMcpTrust,
    interrupt,
    composerDisabled,
    dispatch,
    closeSessionPicker,
    closeModelPicker,
    closeAgentPicker,
    closeMcpViewer,
    selectModel,
    selectSession,
    selectAgent,
    pushSystem,
  } = useAppState(runtime, cwd, sessionActions, {
    skillLaunchMessage,
    onToggleTheme: toggleTheme,
  });

  const [shiftHeld, setShiftHeld] = useState(false);
  const blocked = isOverlayBlocking(state);

  useInput((input, key) => {
    if (blocked && !state.showCommandPalette) {
      if (key.escape) {
        if (state.showSessionPicker) {
          closeSessionPicker();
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

    if (key.ctrl && input === "t") {
      toggleTheme();
      return;
    }

    if (key.ctrl && input === "y") {
      const lastAssistant = [...state.messages]
        .reverse()
        .find((m) => m.role === "assistant" && m.content.trim());
      const copied = copyToClipboard(
        state.traceUrl ?? lastAssistant?.content ?? "",
      );
      if (copied) {
        dispatch({
          type: "system.message",
          content: state.traceUrl
            ? "Trace URL copied to clipboard."
            : "Last assistant message copied to clipboard.",
        });
      }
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
      if (state.showAgentPicker) {
        closeAgentPicker();
        return;
      }
      if (state.pendingApproval) {
        resolveApproval("reject");
        return;
      }
      if (state.pendingUserQuestion) {
        cancelUserQuestion();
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

    if (state.pendingUserQuestion?.options?.length && /^[1-9]$/.test(input)) {
      const idx = Number(input) - 1;
      const option = state.pendingUserQuestion.options[idx];
      if (option) {
        setComposer(option);
        return;
      }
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

    if (key.tab) {
      const completed = applyComposerTabCompletion(state.composer, {
        skillNames,
      });
      if (completed) {
        setComposer(completed);
        return;
      }
      if (state.selectedToolId) {
        dispatch({ type: "tool.toggle", toolCallId: state.selectedToolId });
      }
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

    const canCompose =
      state.pendingUserQuestion || (!composerDisabled && !blocked);
    if (canCompose && input && !key.ctrl && !key.meta) {
      appendComposer(input);
    }
  });

  return (
    <ThemeProvider
      theme={themeByName(themeName)}
      themeName={themeName}
      toggleTheme={toggleTheme}
    >
      <AppLayout
        state={state}
        composerDisabled={composerDisabled}
        sandboxProvider={sandboxProvider}
        onToggleTool={(id) => dispatch({ type: "tool.toggle", toolCallId: id })}
        onCloseSessionPicker={closeSessionPicker}
        onCloseModelPicker={closeModelPicker}
        onCloseAgentPicker={closeAgentPicker}
        onCloseMcpViewer={closeMcpViewer}
        onSelectSession={selectSession}
        onSelectModel={selectModel}
        onSelectAgent={selectAgent}
        onModelSystemMessage={pushSystem}
      />
    </ThemeProvider>
  );
}
