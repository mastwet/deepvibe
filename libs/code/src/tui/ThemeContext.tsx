import { createContext, useContext, type ReactNode } from "react";
import { DEEPVIBE_THEME, type Theme } from "./theme.js";

const ThemeContext = createContext<Theme>(DEEPVIBE_THEME);

export function ThemeProvider({
  theme = DEEPVIBE_THEME,
  children,
}: {
  theme?: Theme;
  children: ReactNode;
}) {
  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
