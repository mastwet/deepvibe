import { Box } from "@hermes/ink";
import type { ReactNode } from "react";
import { useTheme } from "../ThemeContext.js";

export function FloatBox({ children }: { children: ReactNode }) {
  const { color } = useTheme();
  return (
    <Box
      alignSelf="flex-start"
      borderColor={color.accent as `#${string}`}
      borderStyle="double"
      flexDirection="column"
      marginBottom={1}
      opaque
      paddingX={1}
    >
      {children}
    </Box>
  );
}
