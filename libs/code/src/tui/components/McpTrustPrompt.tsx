import { Box } from "@hermes/ink";
import type { McpTrustState } from "../../runtime/reducer.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";

interface McpTrustPromptProps {
  trust: McpTrustState;
}

export function McpTrustPrompt({ trust }: McpTrustPromptProps) {
  const { color } = useTheme();
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor={color.accent as `#${string}`}
      paddingX={1}
      marginBottom={1}
    >
      <Fg bold c="accent">
        Trust MCP configuration?
      </Fg>
      <Fg c="muted">Fingerprint: {trust.fingerprint}</Fg>
      <Fg c="text" wrap="wrap">
        Servers: {trust.serverNames.join(", ") || "(none)"}
      </Fg>
      {trust.configPath ? (
        <Fg c="muted">Config: {trust.configPath}</Fg>
      ) : null}
      <Box marginTop={1}>
        <Fg c="ok">[y]</Fg>
        <Fg c="text"> trust </Fg>
        <Fg c="muted">· </Fg>
        <Fg c="error">[n]</Fg>
        <Fg c="text"> deny</Fg>
      </Box>
    </Box>
  );
}
