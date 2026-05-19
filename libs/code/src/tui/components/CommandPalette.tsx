import { Box } from "@hermes/ink";
import { CLI_NAME } from "../../cli/constants.js";
import { multilineKeyHint } from "../../terminal/platform.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";

const COMMANDS = [
  { name: "/help", desc: "Show this palette (Ctrl+P)" },
  { name: "/quit", desc: "Exit" },
  { name: "/interrupt", desc: "Stop the current run" },
  { name: "/session", desc: "Show active session id and status" },
  { name: "/sessions", desc: "Session picker (or /sessions <id>)" },
  { name: "/model", desc: "Model picker" },
  { name: "/agent", desc: "Agent profile picker" },
  { name: "/mcp", desc: "MCP config viewer (Ctrl+M)" },
  { name: "/clear", desc: "Clear composer" },
  { name: "/clear all", desc: "Clear on-screen transcript (not disk)" },
  { name: "/resume [id]", desc: `Exit → ${CLI_NAME} sessions resume` },
  { name: "/doctor", desc: `Full diagnostics via ${CLI_NAME} doctor` },
  { name: "/theme", desc: "Toggle dark/light theme (Ctrl+T)" },
];

interface CommandPaletteProps {
  open: boolean;
}

export function CommandPalette({ open }: CommandPaletteProps) {
  const { color } = useTheme();
  if (!open) return null;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={color.accent as `#${string}`}
      paddingX={1}
      marginBottom={1}
    >
      <Fg bold c="accent">
        Commands
      </Fg>
      <Fg c="muted">{multilineKeyHint()} newline · Enter send</Fg>
      {COMMANDS.map((cmd) => (
        <Box key={cmd.name}>
          <Fg c="accent">{cmd.name}</Fg>
          <Fg c="muted"> — {cmd.desc}</Fg>
        </Box>
      ))}
    </Box>
  );
}
