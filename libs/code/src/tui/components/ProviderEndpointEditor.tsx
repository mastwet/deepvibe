import { Box, useInput, useStdout } from "@hermes/ink";
import TextInput from "ink-text-input";
import { useCallback, useEffect, useState } from "react";
import { patchProviderConfig } from "../../config/update-providers.js";
import { loadConfig } from "../../config/loader.js";
import type { DeepAgentsCodeConfig } from "../../config/types.js";
import {
  ENDPOINT_CONFIGURABLE_PROVIDERS,
  formatProviderEndpointSummary,
} from "../../model/provider-config.js";
import { PROVIDERS } from "../../model/providers-meta.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";

interface ProviderEndpointEditorProps {
  onBack: () => void;
  onSaved: (message: string) => void;
}

export function ProviderEndpointEditor({
  onBack,
  onSaved,
}: ProviderEndpointEditorProps) {
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;
  const width = Math.min(72, Math.max(48, cols - 4));

  const [config, setConfig] = useState<DeepAgentsCodeConfig | undefined>();
  const [cursor, setCursor] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void loadConfig().then(setConfig);
  }, []);

  const providers = ENDPOINT_CONFIGURABLE_PROVIDERS;
  const selected = providers[cursor]!;

  const startEdit = useCallback(() => {
    const current =
      config?.providers?.[selected]?.baseURL?.trim() ||
      (typeof config?.providers?.[selected]?.endpoint === "string"
        ? config.providers[selected]!.endpoint!.trim()
        : "") ||
      "";
    setDraft(current);
    setEditing(true);
  }, [config, selected]);

  const saveEndpoint = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    try {
      const trimmed = draft.trim();
      await patchProviderConfig(selected, {
        baseURL: trimmed || "",
        endpoint: undefined,
      });
      const next = await loadConfig();
      setConfig(next);
      setEditing(false);
      onSaved(
        trimmed
          ? `Saved ${selected} endpoint → ${trimmed}`
          : `Cleared ${selected} custom endpoint (using official default / env).`,
      );
    } catch (err) {
      onSaved(
        `Failed to save endpoint: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setSaving(false);
    }
  }, [draft, onSaved, saving, selected]);

  useInput((input, key) => {
    if (editing) {
      if (key.escape) {
        setEditing(false);
        return;
      }
      if (key.return) {
        void saveEndpoint();
      }
      return;
    }

    if (key.escape || input === "q") {
      onBack();
      return;
    }
    if (input === "e" || key.return) {
      startEdit();
      return;
    }
    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1));
      return;
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(providers.length - 1, c + 1));
    }
  });

  if (editing) {
    return (
      <FloatBox>
        <Box flexDirection="column" width={width}>
          <Fg bold c="accent">
            API endpoint — {PROVIDERS[selected].displayName}
          </Fg>
          <Fg c="muted">Enter URL · Esc cancel · empty = official default</Fg>
          <Box marginTop={1}>
            <TextInput value={draft} onChange={setDraft} placeholder="https://..." />
          </Box>
        </Box>
      </FloatBox>
    );
  }

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          API endpoints
        </Fg>
        <Fg c="muted">↑↓ · Enter/E edit · Esc back to models</Fg>
        {providers.map((id, i) => {
          const active = i === cursor;
          return (
            <Box key={id} flexDirection="column" marginTop={i === 0 ? 1 : 0}>
              <Fg c={active ? "accent" : "text"} bold={active}>
                {active ? "● " : "  "}
                {id} ({PROVIDERS[id].displayName})
              </Fg>
              <Fg c="muted" dim>
                {"    "}
                {formatProviderEndpointSummary(id, config)}
              </Fg>
            </Box>
          );
        })}
        <Box marginTop={1}>
          <Fg c="muted" dim>
            Also set OPENAI_BASE_URL / ANTHROPIC_BASE_URL env, or baseURL in
            ~/.deepvibe/config.toml
          </Fg>
        </Box>
      </Box>
    </FloatBox>
  );
}
