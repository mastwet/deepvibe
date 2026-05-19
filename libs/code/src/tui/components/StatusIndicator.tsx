import { Text } from "@hermes/ink";
import { useEffect, useState } from "react";
import unicodeSpinners from "unicode-animations";
import { STATUS_INDICATOR_TICK_MS } from "../config/timing.js";
import { useTheme } from "../ThemeContext.js";

const VERBS = [
  "thinking",
  "working",
  "coding",
  "running",
  "planning",
  "debugging",
] as const;

const VERB_PAD_LEN =
  VERBS.reduce((max, v) => Math.max(max, v.length), 0) + 1;

function padVerb(verb: string) {
  return `${verb}…`.padEnd(VERB_PAD_LEN, " ");
}

interface StatusIndicatorProps {
  active: boolean;
}

export function StatusIndicator({ active }: StatusIndicatorProps) {
  const { color } = useTheme();
  const [tick, setTick] = useState(0);
  const [verbTick, setVerbTick] = useState(0);

  const spinner = unicodeSpinners.braille;
  const intervalMs = Math.max(
    STATUS_INDICATOR_TICK_MS,
    spinner.interval ?? 80,
  );

  useEffect(() => {
    if (!active) return;
    const glyph = setInterval(() => setTick((n) => n + 1), intervalMs);
    const verb = setInterval(() => setVerbTick((n) => n + 1), 2500);
    return () => {
      clearInterval(glyph);
      clearInterval(verb);
    };
  }, [active, intervalMs]);

  if (!active) return null;

  const frame =
    spinner.frames[tick % spinner.frames.length] ?? "⠋";
  const verb = VERBS[verbTick % VERBS.length] ?? "working";

  return (
    <Text color={color.primary as `#${string}`}>
      {frame} {padVerb(verb)}
    </Text>
  );
}
