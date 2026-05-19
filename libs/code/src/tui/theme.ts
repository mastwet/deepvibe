export interface ThemeColors {
  primary: string;
  accent: string;
  border: string;
  text: string;
  muted: string;
  label: string;
  ok: string;
  error: string;
  warn: string;
  prompt: string;
  statusBg: string;
  statusFg: string;
  statusGood: string;
  statusWarn: string;
  statusBad: string;
  selectionBg: string;
  diffAdded: string;
  diffRemoved: string;
  user: string;
  assistant: string;
  tool: string;
  toolRunning: string;
  approval: string;
  composer: string;
}

export interface Theme {
  color: ThemeColors;
}

function parseHex(h: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(h);
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export function mix(a: string, b: string, t: number): string {
  const pa = parseHex(a);
  const pb = parseHex(b);
  if (!pa || !pb) return a;
  const lerp = (i: 0 | 1 | 2) => Math.round(pa[i] + (pb[i] - pa[i]) * t);
  return (
    "#" +
    ((1 << 24) | (lerp(0) << 16) | (lerp(1) << 8) | lerp(2)).toString(16).slice(1)
  );
}

/** Cyan-green brand palette for deepvibe TUI */
export const DEEPVIBE_THEME: Theme = {
  color: {
    primary: "#2DD4BF",
    accent: "#14B8A6",
    border: "#0D9488",
    text: "#ECFEFF",
    muted: mix("#2DD4BF", "#134E4A", 0.55),
    label: "#5EEAD4",
    ok: "#34D399",
    error: "#F87171",
    warn: "#FBBF24",
    prompt: "#CCFBF1",
    statusBg: "#042F2E",
    statusFg: "#99F6E4",
    statusGood: "#34D399",
    statusWarn: "#FBBF24",
    statusBad: "#FB7185",
    selectionBg: "#115E59",
    diffAdded: "rgb(52, 211, 153)",
    diffRemoved: "rgb(248, 113, 113)",
    user: "#2DD4BF",
    assistant: "#ECFEFF",
    tool: "#FBBF24",
    toolRunning: "#5EEAD4",
    approval: "#C084FC",
    composer: "#ECFEFF",
  },
};

export type ThemeColor = keyof ThemeColors;

/** @deprecated Use DEEPVIBE_THEME.color via Fg or theme context */
export const theme = {
  border: DEEPVIBE_THEME.color.border,
  user: DEEPVIBE_THEME.color.user,
  assistant: DEEPVIBE_THEME.color.assistant,
  tool: DEEPVIBE_THEME.color.tool,
  toolRunning: DEEPVIBE_THEME.color.toolRunning,
  toolDone: DEEPVIBE_THEME.color.ok,
  toolFailed: DEEPVIBE_THEME.color.error,
  status: DEEPVIBE_THEME.color.muted,
  statusActive: DEEPVIBE_THEME.color.statusGood,
  statusError: DEEPVIBE_THEME.color.error,
  approval: DEEPVIBE_THEME.color.approval,
  composer: DEEPVIBE_THEME.color.composer,
  muted: DEEPVIBE_THEME.color.muted,
  accent: DEEPVIBE_THEME.color.accent,
} as const;
