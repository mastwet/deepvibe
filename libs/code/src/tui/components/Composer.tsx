import { Box } from "@hermes/ink";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";
import { Spinner } from "./Spinner.js";

interface ComposerProps {
  value: string;
  disabled: boolean;
  placeholder?: string;
}

export function Composer({
  value,
  disabled,
  placeholder = "Message the agent… (Enter send, Shift+Enter newline)",
}: ComposerProps) {
  const { color } = useTheme();
  const lines = value.split("\n");
  const display = value.length > 0 ? lines : [placeholder];

  return (
    <Box
      flexDirection="column"
      borderStyle="single"
      borderColor={color.border as `#${string}`}
      paddingX={1}
      minHeight={3}
    >
      <Box>
        {disabled ? (
          <>
            <Spinner variant="think" />
            <Fg c="muted"> Running…</Fg>
          </>
        ) : (
          <Fg c="accent">✎ Compose</Fg>
        )}
      </Box>
      {display.map((line, i) => (
        <Fg
          key={i}
          c={value.length > 0 ? "composer" : "muted"}
          dim={value.length === 0}
          wrap="wrap"
        >
          {line}
        </Fg>
      ))}
    </Box>
  );
}
