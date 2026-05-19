import { Text } from "@hermes/ink";
import { useEffect, useState } from "react";
import { STREAM_CURSOR_BLINK_MS } from "../config/timing.js";
import { useTheme } from "../ThemeContext.js";

interface StreamCursorProps {
  streaming?: boolean;
  visible?: boolean;
}

export function StreamCursor({
  streaming = false,
  visible = true,
}: StreamCursorProps) {
  const { color } = useTheme();
  const [on, setOn] = useState(true);

  useEffect(() => {
    if (!visible || !streaming) {
      setOn(true);
      return;
    }
    const id = setInterval(() => setOn((v) => !v), STREAM_CURSOR_BLINK_MS);
    return () => clearInterval(id);
  }, [streaming, visible]);

  if (!visible || !streaming) return null;

  return (
    <Text color={color.accent as `#${string}`}>{on ? "▌" : " "}</Text>
  );
}
