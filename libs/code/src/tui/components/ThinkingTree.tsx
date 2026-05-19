import { Box } from "@hermes/ink";
import type { ToolCallState } from "../../runtime/reducer.js";
import { Fg } from "../themed.js";
import { Spinner } from "./Spinner.js";

type TreeBranch = "mid" | "last";

function treeLead(rails: readonly boolean[], branch: TreeBranch): string {
  return `${rails.map((on) => (on ? "│ " : "  ")).join("")}${branch === "mid" ? "├─ " : "└─ "}`;
}

interface ThinkingTreeProps {
  tools: ToolCallState[];
  selectedToolId?: string;
  onToggleTool: (id: string) => void;
}

export function ThinkingTree({
  tools,
  selectedToolId: _selectedToolId,
}: ThinkingTreeProps) {
  if (tools.length === 0) return null;

  return (
    <Box flexDirection="column" marginBottom={1} marginLeft={1}>
      <Fg c="muted" dim>
        tools
      </Fg>
      {tools.map((tool, i) => {
        const branch: TreeBranch = i < tools.length - 1 ? "mid" : "last";
        const lead = treeLead([], branch);
        const summary =
          tool.description ?? `${tool.name}(${JSON.stringify(tool.args)})`;
        return (
          <Box key={tool.id} flexDirection="column">
            <Box>
              <Fg c="muted" dim>
                {lead}
              </Fg>
              {tool.status === "running" ? (
                <Spinner variant="tool" />
              ) : (
                <Fg c={tool.status === "completed" ? "ok" : "error"}>
                  {tool.status === "completed" ? "✓ " : "✗ "}
                </Fg>
              )}
              <Fg
                c={
                  tool.status === "failed"
                    ? "error"
                    : tool.status === "completed"
                      ? "ok"
                      : "toolRunning"
                }
              >
                {summary}
                {tool.expanded ? " ▼" : " ▶"}
              </Fg>
            </Box>
            {tool.expanded ? (
              <Box marginLeft={2} flexDirection="column">
                {tool.subagent ? (
                  <Fg c="accent" wrap="wrap">
                    subagent
                    {tool.subagent.agentType
                      ? ` (${tool.subagent.agentType})`
                      : ""}
                    : {tool.subagent.description}
                  </Fg>
                ) : null}
                <Fg c="muted" wrap="wrap">
                  {tool.output || tool.error || "(no output)"}
                </Fg>
              </Box>
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}
