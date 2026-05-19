import { Box } from "@hermes/ink";
import type { ToolCallState } from "../../runtime/reducer.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";
import { Spinner } from "./Spinner.js";

interface ToolRowProps {
  tool: ToolCallState;
  selected: boolean;
  onToggle: () => void;
}

export function ToolRow({ tool, selected }: ToolRowProps) {
  const { color } = useTheme();
  const statusColor =
    tool.status === "failed"
      ? color.error
      : tool.status === "completed"
        ? color.ok
        : color.toolRunning;

  const summary =
    tool.description ?? `${tool.name}(${JSON.stringify(tool.args)})`;

  return (
    <Box
      flexDirection="column"
      marginBottom={1}
      borderStyle={selected ? "round" : undefined}
      borderColor={
        selected ? (color.accent as `#${string}`) : undefined
      }
      paddingX={selected ? 1 : 0}
    >
      <Box>
        {tool.status === "running" ? (
          <Spinner variant="tool" color={statusColor} />
        ) : (
          <Fg c={tool.status === "completed" ? "ok" : "error"}>
            {tool.status === "completed" ? "✓ " : "✗ "}
          </Fg>
        )}
        <Fg c={tool.status === "failed" ? "error" : tool.status === "completed" ? "ok" : "toolRunning"}>
          {tool.status === "running" ? ` ${summary}` : summary}
          {tool.expanded ? " ▼" : " ▶"}
        </Fg>
      </Box>
      {tool.expanded ? (
        <Box flexDirection="column" marginLeft={2} marginTop={0}>
          {tool.subagent ? (
            <>
              <Fg c="accent">
                subagent
                {tool.subagent.agentType
                  ? ` (${tool.subagent.agentType})`
                  : ""}
                : {tool.subagent.description}
              </Fg>
              {tool.subagent.log ? (
                <Fg c="muted" wrap="wrap">
                  {tool.subagent.log}
                </Fg>
              ) : null}
            </>
          ) : null}
          <Fg c="muted" wrap="wrap">
            {tool.output || tool.error || tool.subagent?.output || "(no output)"}
          </Fg>
        </Box>
      ) : null}
    </Box>
  );
}
