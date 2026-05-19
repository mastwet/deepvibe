declare module "@hermes/ink" {
  import type { ReactNode, Ref } from "react";

  export type Color = `#${string}` | `rgb(${string})` | string;

  export interface ScrollBoxHandle {
    subscribe: (cb: () => void) => () => void;
    getScrollTop: () => number;
    getPendingDelta: () => number;
    isSticky: () => boolean;
    getViewportHeight: () => number;
    getScrollHeight: () => number;
    getLastManualScrollAt?: () => number;
    setClampBounds?: (min?: number, max?: number) => void;
    scrollTo: (top: number) => void;
  }

  export interface TextProps {
    color?: Color;
    backgroundColor?: Color;
    bold?: boolean;
    dimColor?: boolean;
    dim?: boolean;
    italic?: boolean;
    strikethrough?: boolean;
    underline?: boolean;
    wrap?: string;
    children?: ReactNode;
  }

  export const Text: (props: TextProps) => ReactNode;
  export const Box: (props: Record<string, unknown>) => ReactNode;
  export const ScrollBox: (props: {
    ref?: Ref<ScrollBoxHandle>;
    children?: ReactNode;
    flexGrow?: number;
    flexShrink?: number;
    stickyScroll?: boolean;
    flexDirection?: string;
    paddingX?: number;
    onClick?: (e: { cellIsBlank?: boolean }) => void;
  }) => ReactNode;
  export const AlternateScreen: (props: { children?: ReactNode }) => ReactNode;
  export const NoSelect: (props: Record<string, unknown>) => ReactNode;

  export function useApp(): { exit: () => void };
  export function useStdout(): { stdout?: { columns?: number } };
  export function useInput(
    handler: (input: string, key: Record<string, boolean>) => void,
  ): void;
  export function render(
    node: ReactNode,
    options?: Record<string, unknown>,
  ): Promise<{ waitUntilExit: () => Promise<void> }>;
}
