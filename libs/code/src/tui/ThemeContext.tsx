import { createContext, useContext, type ReactNode } from "react";
import { DEEPVIBE_THEME, type Theme } from "./theme.js";

interface ThemeContextValue extends Theme {
  themeName: "dark" | "light";
  toggleTheme: () => void;
}

const noop = () => {};

const ThemeContext = createContext<ThemeContextValue>({
  ...DEEPVIBE_THEME,
  themeName: "dark",
  toggleTheme: noop,
});

export function ThemeProvider({
  theme = DEEPVIBE_THEME,
  themeName = "dark",
  toggleTheme = noop,
  children,
}: {
  theme?: Theme;
  themeName?: "dark" | "light";
  toggleTheme?: () => void;
  children: ReactNode;
}) {
  return (
    <ThemeContext.Provider value={{ ...theme, themeName, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
