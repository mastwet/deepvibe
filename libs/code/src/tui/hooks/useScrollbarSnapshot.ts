import type { ScrollBoxHandle } from "@hermes/ink";
import type { RefObject } from "react";
import { useCallback, useSyncExternalStore } from "react";

export interface ScrollbarSnapshot {
  scrollHeight: number;
  top: number;
  viewportHeight: number;
}

const EMPTY: ScrollbarSnapshot = {
  scrollHeight: 0,
  top: 0,
  viewportHeight: 0,
};

function getScrollbarSnapshot(s?: ScrollBoxHandle | null): ScrollbarSnapshot {
  if (!s) return EMPTY;
  const viewportHeight = Math.max(0, s.getViewportHeight());
  const scrollHeight = Math.max(viewportHeight, s.getScrollHeight());
  const maxTop = Math.max(0, scrollHeight - viewportHeight);
  return {
    scrollHeight,
    top: Math.max(0, Math.min(maxTop, s.getScrollTop())),
    viewportHeight,
  };
}

export function useScrollbarSnapshot(
  scrollRef: RefObject<ScrollBoxHandle | null>,
) {
  const subscribe = useCallback(
    (cb: () => void) => scrollRef.current?.subscribe(cb) ?? (() => {}),
    [scrollRef],
  );
  return useSyncExternalStore(subscribe, () =>
    getScrollbarSnapshot(scrollRef.current),
  );
}
