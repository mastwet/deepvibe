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
import type { SessionActions } from "../../app/useAppState.js";
import { ApprovalPrompt } from "./ApprovalPrompt.js";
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
  state: UIState & { composer: string; selectedToolId?: string };
  composerDisabled: boolean;
  onToggleTool: (id: string) => void;
  sessionActions?: SessionActions;
  onCloseSessionPicker: () => void;
  onCloseModelPicker: () => void;
  onCloseAgentPicker: () => void;
  onSelectSession: (sessionId: string) => void;
  onSelectModel: (modelId: string) => void;
  onSelectAgent: (agentName: string) => void;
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

export function AppLayout({
  state,
  composerDisabled,
  onToggleTool,
  onCloseSessionPicker,
  onCloseModelPicker,
  onCloseAgentPicker,
  onSelectSession,
  onSelectModel,
  onSelectAgent,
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

        {state.pendingApproval ? (
          <ApprovalPrompt approval={state.pendingApproval} />
        ) : null}

        <Box flexDirection="column" position="relative">
          <FloatingOverlays
            showSessionPicker={state.showSessionPicker}
            showModelPicker={state.showModelPicker}
            showAgentPicker={state.showAgentPicker}
            currentModel={state.model}
            currentAgent={state.activeAgent}
            onCloseSessionPicker={onCloseSessionPicker}
            onCloseModelPicker={onCloseModelPicker}
            onCloseAgentPicker={onCloseAgentPicker}
            onSelectSession={onSelectSession}
            onSelectModel={onSelectModel}
            onSelectAgent={onSelectAgent}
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
        />

        <Box marginTop={0}>
          <Fg c="muted">
            Ctrl+C interrupt/quit · {multilineKeyHint()} newline · Ctrl+P /help ·
            /sessions · /model · /agent · Tab tool
          </Fg>
        </Box>
      </Box>
    </AlternateScreen>
  );
}
