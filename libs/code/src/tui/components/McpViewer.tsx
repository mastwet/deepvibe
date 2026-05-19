import { Box, useInput, useStdout } from "@hermes/ink";
import { useEffect, useState } from "react";
import { loadConfig } from "../../config/loader.js";
import { fingerprintMcpConfig, loadMcpConfig } from "../../config/mcp.js";
import { loadMcpTrust } from "../../config/mcp-trust.js";
import { defaultMcpConfigPath } from "../../config/paths.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";

interface McpViewerProps {
  loadedToolNames: string[];
  onClose: () => void;
}

interface McpViewerData {
  fingerprint: string;
  serverNames: string[];
  configPath: string;
  trusted: boolean;
}

export function McpViewer({ loadedToolNames, onClose }: McpViewerProps) {
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [data, setData] = useState<McpViewerData>();

  useEffect(() => {
    void (async () => {
      try {
        const appConfig = await loadConfig();
        const configPath =
          appConfig.mcpConfigPath ?? (await defaultMcpConfigPath());
        const mcp = await loadMcpConfig(configPath);
        if (!mcp || Object.keys(mcp.mcpServers).length === 0) {
          setError(
            mcp
              ? "No MCP servers configured."
              : `MCP config not found${configPath ? `: ${configPath}` : ""}`,
          );
          return;
        }
        const fingerprint = fingerprintMcpConfig(mcp);
        const trusted = await loadMcpTrust();
        setData({
          fingerprint,
          serverNames: Object.keys(mcp.mcpServers).sort(),
          configPath,
          trusted: trusted.has(fingerprint),
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useInput((input, key) => {
    if (key.escape || input === "q") {
      onClose();
    }
  });

  const width = Math.min(100, Math.max(50, cols - 4));

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          MCP configuration
        </Fg>
        <Fg c="muted">Read-only · Esc close</Fg>
        {loading ? <Fg c="muted">Loading…</Fg> : null}
        {error ? <Fg c="error">{error}</Fg> : null}
        {data ? (
          <>
            <Fg c="muted">Fingerprint: {data.fingerprint}</Fg>
            <Fg c="text" wrap="wrap">
              Servers: {data.serverNames.join(", ") || "(none)"}
            </Fg>
            <Fg c="muted">Config: {data.configPath}</Fg>
            <Fg c={data.trusted ? "ok" : "warn"}>
              Trusted: {data.trusted ? "yes" : "no"}
            </Fg>
            <Fg c="text" wrap="wrap">
              Loaded tools:{" "}
              {loadedToolNames.length > 0
                ? loadedToolNames.join(", ")
                : "(none in this session)"}
            </Fg>
          </>
        ) : null}
      </Box>
    </FloatBox>
  );
}
