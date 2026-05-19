import { Box, useInput, useStdout } from "@hermes/ink";
import { useEffect, useState } from "react";
import { listAgents, type AgentSummary } from "../../agents/store.js";
import { DEFAULT_AGENT_NAME } from "../../agents/constants.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";

interface AgentPickerProps {
  currentAgent: string;
  onCancel: () => void;
  onSelect: (agentName: string) => void;
}

export function AgentPicker({
  currentAgent,
  onCancel,
  onSelect,
}: AgentPickerProps) {
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;

  useEffect(() => {
    void listAgents().then(setAgents);
  }, []);

  const names =
    agents.length > 0
      ? agents.map((a) => a.name)
      : [DEFAULT_AGENT_NAME];

  const initial = Math.max(
    0,
    names.findIndex((n) => n === currentAgent),
  );
  const [cursor, setCursor] = useState(initial >= 0 ? initial : 0);

  useInput((input, key) => {
    if (key.escape || input === "q") {
      onCancel();
      return;
    }
    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1));
      return;
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(names.length - 1, c + 1));
      return;
    }
    if (key.return) {
      const name = names[cursor];
      if (name) onSelect(name);
    }
  });

  const width = Math.min(56, Math.max(36, cols - 4));

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          Agent profile
        </Fg>
        <Fg c="muted">↑↓ · Enter · Esc</Fg>
        {names.map((name, i) => {
          const meta = agents.find((a) => a.name === name);
          const incomplete = meta && !meta.hasAgentsMd;
          return (
            <Fg key={name} c={i === cursor ? "accent" : "text"} bold={i === cursor}>
              {name === currentAgent ? "● " : "  "}
              {name}
              {incomplete ? " (incomplete)" : ""}
            </Fg>
          );
        })}
      </Box>
    </FloatBox>
  );
}
