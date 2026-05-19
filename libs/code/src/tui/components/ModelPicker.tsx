import { Box, useInput, useStdout } from "@hermes/ink";
import { useEffect, useMemo, useState } from "react";
import { loadConfig } from "../../config/loader.js";
import type { DeepAgentsCodeConfig } from "../../config/types.js";
import {
  BUILTIN_MODELS,
  listSelectableModels,
  type SelectableModel,
} from "../../model/catalog.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";

interface ModelPickerProps {
  currentModel: string;
  config?: DeepAgentsCodeConfig;
  models?: SelectableModel[];
  onCancel: () => void;
  onSelect: (modelId: string) => void;
}

export function ModelPicker({
  currentModel,
  config,
  models: modelsProp,
  onCancel,
  onSelect,
}: ModelPickerProps) {
  const [loadedConfig, setLoadedConfig] = useState<DeepAgentsCodeConfig | undefined>(
    config,
  );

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
      setCursor((c) => Math.min(models.length - 1, c + 1));
      return;
    }
    if (key.return) {
      const m = models[cursor];
      if (m) onSelect(m.id);
    }
  });

  const width = Math.min(60, Math.max(40, cols - 4));
  const isCurrent = (id: string) =>
    id === currentModel ||
    id === `anthropic:${currentModel}` ||
    id === `openai:${currentModel}`;

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          Model
        </Fg>
        <Fg c="muted">↑↓ · Enter · Esc</Fg>
        {models.map((m, i) => (
          <Fg key={m.id} c={i === cursor ? "accent" : "text"} bold={i === cursor}>
            {isCurrent(m.id) ? "● " : "  "}
            {m.label} ({m.id})
          </Fg>
        ))}
      </Box>
    </FloatBox>
  );
}

export { BUILTIN_MODELS };
