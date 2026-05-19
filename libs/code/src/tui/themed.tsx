import { Text } from "@hermes/ink";
import type { ReactNode } from "react";
import { useTheme } from "./ThemeContext.js";
import type { ThemeColor } from "./theme.js";

export interface FgProps {
  bold?: boolean;
  c?: ThemeColor;
  children?: ReactNode;
  dim?: boolean;
  italic?: boolean;
  literal?: string;
  strikethrough?: boolean;
  underline?: boolean;
  wrap?: "end" | "middle" | "truncate" | "wrap" | "wrap-trim";
}

export function Fg({
  bold,
  c,
  children,
  dim,
  italic,
  literal,
  strikethrough,
  underline,
  wrap,
}: FgProps) {
  const { color } = useTheme();
  const resolved = literal ?? (c ? color[c] : undefined);
  return (
    <Text
      color={resolved as `#${string}` | undefined}
      dimColor={dim}
      bold={bold}
      italic={italic}
      strikethrough={strikethrough}
      underline={underline}
      wrap={wrap}
    >
      {children}
    </Text>
  );
}
