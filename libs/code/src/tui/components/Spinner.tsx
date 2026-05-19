import { Text } from "@hermes/ink";
import { useEffect, useMemo, useState } from "react";
import spinners, { type BrailleSpinnerName } from "unicode-animations";
import { useTheme } from "../ThemeContext.js";

const THINK: BrailleSpinnerName[] = ["helix", "orbit", "pulse", "dna"];
const TOOL: BrailleSpinnerName[] = ["cascade", "scan", "rain", "sparkle"];

function pickSpinner(names: BrailleSpinnerName[]) {
  return names[Math.floor(Math.random() * names.length)] ?? names[0]!;
}

interface SpinnerProps {
  variant?: "think" | "tool";
  color?: string;
}

export function Spinner({ variant = "tool", color }: SpinnerProps) {
  const { color: themeColor } = useTheme();
  const spin = useMemo(() => {
    const name = pickSpinner(variant === "tool" ? TOOL : THINK);
    const raw = spinners[name];
    return {
      ...raw,
      frames: raw.frames.map((f) => [...f][0] ?? "⠀"),
    };
  }, [variant]);

  const [frame, setFrame] = useState(0);

  useEffect(() => {
    setFrame(0);
  }, [spin]);

  useEffect(() => {
    const id = setInterval(
      () => setFrame((f) => (f + 1) % spin.frames.length),
      spin.interval,
    );
    return () => clearInterval(id);
  }, [spin]);

  return (
    <Text color={(color ?? themeColor.toolRunning) as `#${string}`}>
      {spin.frames[frame]}
    </Text>
  );
}
