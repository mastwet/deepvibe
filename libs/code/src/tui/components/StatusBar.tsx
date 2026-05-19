import { Box } from "@hermes/ink";
import type { RuntimeStatus } from "../../runtime/events.js";
import type { SandboxProvider } from "../../sandbox/types.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";
import { StatusIndicator } from "./StatusIndicator.js";

interface StatusBarProps {
  model: string;
  agent?: string;
  cwd: string;
  gitBranch?: string;
  runtimeStatus: RuntimeStatus;
  runtimeDetail?: string;
  tokenPlaceholder: string;
  sessionId?: string;
  sandboxProvider?: SandboxProvider;
  traceUrl?: string;
}

const statusLabel: Record<RuntimeStatus, string> = {
  idle: "idle",
  loading: "loading",
  running: "running",
  interrupted: "interrupted",
  failed: "failed",
  completed: "completed",
};

export function StatusBar({
  model,
  agent,
  cwd,
  gitBranch,
  runtimeStatus,
  runtimeDetail,
  tokenPlaceholder,
  sessionId,
  sandboxProvider,
  traceUrl,
}: StatusBarProps) {
  const { color } = useTheme();
  const active =
    runtimeStatus === "running" || runtimeStatus === "loading";
  const statusColorKey =
    runtimeStatus === "failed"
      ? "error"
      : active
        ? "statusGood"
        : "muted";

  const shortCwd = cwd.length > 28 ? `…${cwd.slice(-26)}` : cwd;
  const shortSession = sessionId ? sessionId.slice(0, 7) : null;

  return (
    <Box
      borderStyle="single"
      borderColor={color.border as `#${string}`}
      paddingX={1}
    >
      <Fg c="accent">{model}</Fg>
      {agent ? (
        <>
          <Fg c="muted"> │ </Fg>
          <Fg c="tool">{agent}</Fg>
        </>
      ) : null}
      {shortSession ? (
        <>
          <Fg c="muted"> │ </Fg>
          <Fg c="muted">#{shortSession}</Fg>
        </>
      ) : null}
      {sandboxProvider && sandboxProvider !== "local" ? (
        <>
          <Fg c="muted"> │ </Fg>
          <Fg c="warn">⬡ {sandboxProvider}</Fg>
        </>
      ) : null}
      <Fg c="muted"> │ </Fg>
      <Fg c="text">{shortCwd}</Fg>
      {gitBranch ? (
        <>
          <Fg c="muted"> │ </Fg>
          <Fg c="tool">{gitBranch}</Fg>
        </>
      ) : null}
      <Fg c="muted"> │ </Fg>
      {active ? (
        <StatusIndicator active />
      ) : (
        <Fg c={statusColorKey}>{statusLabel[runtimeStatus]}</Fg>
      )}
      {runtimeDetail ? (
        <Fg c="muted"> ({runtimeDetail})</Fg>
      ) : null}
      <Fg c="muted"> │ </Fg>
      <Fg c="text">{tokenPlaceholder}</Fg>
      {traceUrl ? (
        <>
          <Fg c="muted"> │ </Fg>
          <Fg c="tool">trace ↗</Fg>
        </>
      ) : null}
    </Box>
  );
}
