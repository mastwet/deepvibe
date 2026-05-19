import {
  AlternateScreen,
  Box,
  NoSelect,
  ScrollBox,
  type ScrollBoxHandle,
  useStdout,
} from "@hermes/ink";
import { useMemo, useRef } from "react";
import type { UIState } from "../../runtime/reducer.js";
import type { SandboxProvider } from "../../sandbox/types.js";
import { ApprovalPrompt } from "./ApprovalPrompt.js";
import { AskUserPrompt } from "./AskUserPrompt.js";
import { McpTrustPrompt } from "./McpTrustPrompt.js";
import { CommandPalette } from "./CommandPalette.js";
import { Composer } from "./Composer.js";
import { StatusBar } from "./StatusBar.js";
import { FloatingOverlays, isOverlayBlocking } from "./FloatingOverlays.js";
import { MessageRow } from "./MessageRow.js";
import { ThinkingTree } from "./ThinkingTree.js";
import { TranscriptScrollbar } from "./TranscriptScrollbar.js";
import { Fg } from "../themed.js";
import {
  activeToolsForMessage,
  buildTranscriptRows,
  estimateTranscriptRowHeight,
} from "../transcript-items.js";
import { useVirtualHistory } from "../hooks/useVirtualHistory.js";
import { multilineKeyHint } from "../../terminal/platform.js";

export interface AppLayoutProps {
  state: UIState & { composer: string; selectedToolId?: string; showMcpViewer?: boolean };
  composerDisabled: boolean;
  onToggleTool: (id: string) => void;
  sandboxProvider?: SandboxProvider;
  /** MCP tool names active in this session (passed to McpViewer). */
  loadedMcpToolNames?: string[];
  onCloseSessionPicker: () => void;
  onCloseModelPicker: () => void;
  onCloseAgentPicker: () => void;
  onCloseMcpViewer: () => void;
  onSelectSession: (sessionId: string) => void;
  onSelectModel: (modelId: string) => void;
  onSelectAgent: (agentName: string) => void;
  onModelSystemMessage?: (content: string) => void;
}

function WelcomeGuide() {
  return (
    <Box flexDirection="column" marginY={1} paddingX={1}>
      <Fg bold c="accent">
        Welcome to deepvibe
      </Fg>
      <Fg c="muted">Your terminal coding agent — powered by deepagents.</Fg>
      <Box marginTop={1} flexDirection="column">
        <Fg c="text">Quick start:</Fg>
        <Fg c="muted">  · Type a task and press Enter to start</Fg>
        <Fg c="muted">  · Ctrl+P or /help   command palette</Fg>
        <Fg c="muted">  · /model             pick model · E API endpoint</Fg>
        <Fg c="muted">  · /sessions          manage sessions</Fg>
        <Fg c="muted">  · /theme or Ctrl+T   toggle dark/light</Fg>
        <Fg c="muted">  · /clear all         clear transcript</Fg>
        <Fg c="muted">  · Ctrl+C             interrupt / quit</Fg>
      </Box>
      <Box marginTop={1}>
        <Fg c="muted">Demo mode — send any message to begin.</Fg>
      </Box>
    </Box>
  );
}

function EmptyState({ status }: { status: UIState["runtimeStatus"] }) {
  if (status === "idle") {
    return <WelcomeGuide />;
  }
  const messages: Partial<Record<UIState["runtimeStatus"], string>> = {
    loading: "Starting…",
    running: "Agent is working…",
    interrupted: "Run interrupted. Send another message to continue.",
    failed: "Something went wrong. Check the status bar.",
    completed: "Run completed. Send another message to continue.",
  };
  const msg = messages[status];
  return msg ? (
    <Box flexDirection="column" marginY={1}>
      <Fg c="muted">{msg}</Fg>
    </Box>
  ) : null;
}

export function AppLayout({
  state,
  composerDisabled,
  onToggleTool,
  sandboxProvider,
  loadedMcpToolNames = [],
  onCloseSessionPicker,
  onCloseModelPicker,
  onCloseAgentPicker,
  onCloseMcpViewer,
  onSelectSession,
  onSelectModel,
  onSelectAgent,
  onModelSystemMessage,
}: AppLayoutProps) {
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;
  const scrollRef = useRef<ScrollBoxHandle | null>(null);

  const rows = useMemo(() => buildTranscriptRows(state), [state.messages, state.toolCalls]);
  const virtualItems = useMemo(() => rows.map((r) => ({ key: r.key })), [rows]);
  const liveTailActive = state.messages.some((m) => m.streaming);

  const virtualHistory = useVirtualHistory(scrollRef, virtualItems, cols, {
    liveTailActive,
    estimateHeight: (index) => {
      const row = rows[index];
      if (!row) return 4;
      return estimateTranscriptRowHeight(row, state.toolCalls, cols);
    },
  });

  const hasContent =
    rows.length > 0 || state.runtimeError;
  const blocked = isOverlayBlocking(state);

  const firstUserIdx = rows.findIndex(
    (r) => r.item.kind === "message" && r.item.message.role === "user",
  );

  return (
    <AlternateScreen>
      <Box flexDirection="column" height="100%">
        <Box marginBottom={1}>
          <Fg bold c="accent">
            deepvibe
          </Fg>
          <Fg c="muted"> — terminal coding agent</Fg>
        </Box>

        <CommandPalette open={state.showCommandPalette} />

        <Box flexDirection="row" flexGrow={1} overflow="hidden" minHeight={0}>
          <ScrollBox
            ref={scrollRef}
            flexGrow={1}
            flexShrink={1}
            stickyScroll
            flexDirection="column"
          >
            <Box flexDirection="column" paddingX={1}>
              {!hasContent ? <EmptyState status={state.runtimeStatus} /> : null}
              {state.runtimeError ? (
                <Fg c="error">Error: {state.runtimeError}</Fg>
              ) : null}

              {virtualHistory.topSpacer > 0 ? (
                <Box height={virtualHistory.topSpacer} />
              ) : null}

              {rows
                .slice(virtualHistory.start, virtualHistory.end)
                .map((row) => (
                  <Box
                    key={row.key}
                    flexDirection="column"
                    ref={virtualHistory.measureRef(row.key)}
                  >
                    {row.item.kind === "message" &&
                    row.item.message.role === "user" &&
                    firstUserIdx >= 0 &&
                    row.index > firstUserIdx ? (
                      <Box marginTop={1}>
                        <Fg c="border">───</Fg>
                      </Box>
                    ) : null}

                    {row.item.kind === "message" ? (
                      <MessageRow message={row.item.message} />
                    ) : (
                      <ThinkingTree
                        tools={activeToolsForMessage(
                          state.toolCalls,
                          row.item.toolIds,
                        )}
                        selectedToolId={state.selectedToolId}
                        onToggleTool={onToggleTool}
                      />
                    )}
                  </Box>
                ))}

              {virtualHistory.bottomSpacer > 0 ? (
                <Box height={virtualHistory.bottomSpacer} />
              ) : null}
            </Box>
          </ScrollBox>

          <NoSelect flexShrink={0} marginLeft={1}>
            <TranscriptScrollbar scrollRef={scrollRef} />
          </NoSelect>
        </Box>

        {state.pendingMcpTrust ? (
          <McpTrustPrompt trust={state.pendingMcpTrust} />
        ) : null}

        {state.pendingUserQuestion ? (
          <AskUserPrompt question={state.pendingUserQuestion} />
        ) : null}

        {state.pendingApproval ? (
          <ApprovalPrompt approval={state.pendingApproval} />
        ) : null}

        <Box flexDirection="column" position="relative">
          <FloatingOverlays
            showSessionPicker={state.showSessionPicker}
            showModelPicker={state.showModelPicker}
            showAgentPicker={state.showAgentPicker}
            showMcpViewer={state.showMcpViewer ?? false}
            currentModel={state.model}
            currentAgent={state.activeAgent}
            loadedMcpToolNames={loadedMcpToolNames}
            onCloseSessionPicker={onCloseSessionPicker}
            onCloseModelPicker={onCloseModelPicker}
            onCloseAgentPicker={onCloseAgentPicker}
            onCloseMcpViewer={onCloseMcpViewer}
            onSelectSession={onSelectSession}
            onSelectModel={onSelectModel}
            onSelectAgent={onSelectAgent}
            onModelSystemMessage={onModelSystemMessage}
          />
          <Composer
            value={state.composer}
            disabled={composerDisabled || blocked}
            placeholder={`Message or /help… (${multilineKeyHint()} newline)`}
          />
        </Box>

        <StatusBar
          model={state.model}
          agent={state.activeAgent}
          cwd={state.cwd}
          gitBranch={state.gitBranch}
          runtimeStatus={state.runtimeStatus}
          runtimeDetail={state.runtimeDetail}
          tokenPlaceholder={state.tokenPlaceholder}
          sessionId={state.sessionId}
          sandboxProvider={sandboxProvider}
          traceUrl={state.traceUrl}
        />

        <Box marginTop={0}>
          <Fg c="muted">
            Ctrl+C interrupt/quit · {multilineKeyHint()} newline · Ctrl+P /help ·
            Ctrl+T theme · /sessions · /model · /agent · Tab tool
          </Fg>
        </Box>
      </Box>
    </AlternateScreen>
  );
}
