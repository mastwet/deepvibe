import { Box, useInput, useStdout } from "@hermes/ink";
import { useEffect, useMemo, useState } from "react";
import { loadConfig } from "../../config/loader.js";
import type { DeepAgentsCodeConfig } from "../../config/types.js";
import {
  BUILTIN_MODELS,
  listSelectableModels,
  type SelectableModel,
} from "../../model/catalog.js";
import { formatProviderEndpointSummary } from "../../model/provider-config.js";
import { parseModelRef } from "../../model/types.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";
import { ProviderEndpointEditor } from "./ProviderEndpointEditor.js";

interface ModelPickerProps {
  currentModel: string;
  config?: DeepAgentsCodeConfig;
  models?: SelectableModel[];
  onCancel: () => void;
  onSelect: (modelId: string) => void;
  onSystemMessage?: (content: string) => void;
}

export function ModelPicker({
  currentModel,
  config,
  models: modelsProp,
  onCancel,
  onSelect,
  onSystemMessage,
}: ModelPickerProps) {
  const [loadedConfig, setLoadedConfig] = useState<DeepAgentsCodeConfig | undefined>(
    config,
  );
  const [mode, setMode] = useState<"models" | "endpoints">("models");

  useEffect(() => {
    if (config) {
      setLoadedConfig(config);
      return;
    }
    void loadConfig().then(setLoadedConfig);
  }, [config]);

  const models = useMemo(
    () => modelsProp ?? listSelectableModels(loadedConfig),
    [modelsProp, loadedConfig],
  );
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;
  const initial = Math.max(
    0,
    models.findIndex(
      (m) => m.id === currentModel || m.id.endsWith(`:${currentModel}`),
    ),
  );
  const [cursor, setCursor] = useState(initial >= 0 ? initial : 0);

  const currentRef = useMemo(() => {
    try {
      return parseModelRef(currentModel);
    } catch {
      return parseModelRef("openai:gpt-5.4");
    }
  }, [currentModel]);

  const endpointHint = useMemo(() => {
    if (
      currentRef.provider !== "openai" &&
      currentRef.provider !== "anthropic"
    ) {
      return null;
    }
    return formatProviderEndpointSummary(currentRef.provider, loadedConfig);
  }, [currentRef.provider, loadedConfig]);

  useInput((input, key) => {
    if (mode === "endpoints") return;

    if (key.escape || input === "q") {
      onCancel();
      return;
    }
    if (input === "e") {
      setMode("endpoints");
      return;
    }
    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1));
      return;
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(models.length - 1, c + 1));
      return;
    }
    if (key.return) {
      const m = models[cursor];
      if (m) onSelect(m.id);
    }
  });

  if (mode === "endpoints") {
    return (
      <ProviderEndpointEditor
        onBack={() => setMode("models")}
        onSaved={(msg) => {
          void loadConfig().then(setLoadedConfig);
          onSystemMessage?.(msg);
          setMode("models");
        }}
      />
    );
  }

  const width = Math.min(64, Math.max(44, cols - 4));
  const isCurrent = (id: string) => {
    if (id === currentModel) return true;
    if (id === "demo-model") return currentModel === "demo-model";
    try {
      const current = parseModelRef(currentModel);
      const candidate = parseModelRef(id);
      return (
        current.provider === candidate.provider &&
        current.model === candidate.model
      );
    } catch {
      return false;
    }
  };

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          Model
        </Fg>
        <Fg c="muted">↑↓ select · Enter · E endpoints · Esc</Fg>
        {models.map((m, i) => {
          const selected = i === cursor;
          const current = isCurrent(m.id);
          const dim = Boolean(m.unconfigured);
          return (
            <Box key={m.id} flexDirection="row">
              <Fg
                c={selected ? "accent" : dim ? "muted" : "text"}
                bold={selected}
                dim={dim && !selected}
              >
                {current ? "● " : "  "}
                {m.label}
              </Fg>
              <Fg c="muted" dim>
                {" "}
                ({m.id})
              </Fg>
              {m.unconfigured ? (
                <Fg c="warn" dim>
                  {" "}
                  no key
                </Fg>
              ) : null}
            </Box>
          );
        })}
        <Box marginTop={1} flexDirection="column">
          {endpointHint ? (
            <Fg c="muted" dim>
              {currentRef.provider} endpoint: {endpointHint}
            </Fg>
          ) : null}
          <Fg c="muted" dim>
            E = edit OpenAI / Anthropic API endpoint (saved to config.toml)
          </Fg>
          <Fg c="muted" dim>
            "no key" = provider not configured
          </Fg>
        </Box>
      </Box>
    </FloatBox>
  );
}

export { BUILTIN_MODELS };
