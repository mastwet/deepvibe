import { Box, Text } from "@hermes/ink";
import type { ScrollBoxHandle } from "@hermes/ink";
import { type RefObject, useRef, useState } from "react";
import { useTheme } from "../ThemeContext.js";
import { useScrollbarSnapshot } from "../hooks/useScrollbarSnapshot.js";

interface TranscriptScrollbarProps {
  scrollRef: RefObject<ScrollBoxHandle | null>;
}

export function TranscriptScrollbar({ scrollRef }: TranscriptScrollbarProps) {
  const { color } = useTheme();
  const [hover, setHover] = useState(false);
  const [grab, setGrab] = useState<number | null>(null);
  const grabRef = useRef<number | null>(null);
  const { scrollHeight: total, top: pos, viewportHeight: vp } =
    useScrollbarSnapshot(scrollRef);

  if (!vp) return <Box width={1} />;

  const s = scrollRef.current;
  const scrollable = total > vp;
  const thumb = scrollable ? Math.max(1, Math.round((vp * vp) / total)) : vp;
  const travel = Math.max(1, vp - thumb);
  const thumbTop = scrollable
    ? Math.round((pos / Math.max(1, total - vp)) * travel)
    : 0;
  const thumbColor = (grab !== null
    ? color.primary
    : hover
      ? color.accent
      : color.border) as `#${string}`;
  const trackColor = (hover ? color.border : color.muted) as `#${string}`;

  const jump = (row: number, offset: number) => {
    if (!s || !scrollable) return;
    s.scrollTo(
      Math.round(
        (Math.max(0, Math.min(travel, row - offset)) / travel) *
          Math.max(0, total - vp),
      ),
    );
  };

  return (
    <Box
      flexDirection="column"
      width={1}
      onMouseDown={(e: { localRow?: number }) => {
        const row = Math.max(0, Math.min(vp - 1, e.localRow ?? 0));
        const off =
          row >= thumbTop && row < thumbTop + thumb
            ? row - thumbTop
            : Math.floor(thumb / 2);
        grabRef.current = off;
        setGrab(off);
        jump(row, off);
      }}
      onMouseDrag={(e: { localRow?: number }) =>
        jump(
          Math.max(0, Math.min(vp - 1, e.localRow ?? 0)),
          grabRef.current ?? Math.floor(thumb / 2),
        )
      }
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onMouseUp={() => {
        grabRef.current = null;
        setGrab(null);
      }}
    >
      {!scrollable ? (
        <Text color={trackColor} dimColor>
          {" \n".repeat(Math.max(0, vp - 1))}{" "}
        </Text>
      ) : (
        <>
          {thumbTop > 0 ? (
            <Text color={trackColor} dimColor>
              {`${"│\n".repeat(Math.max(0, thumbTop - 1))}${thumbTop > 0 ? "│" : ""}`}
            </Text>
          ) : null}
          {thumb > 0 ? (
            <Text color={thumbColor}>
              {`${"┃\n".repeat(Math.max(0, thumb - 1))}${thumb > 0 ? "┃" : ""}`}
            </Text>
          ) : null}
          {vp - thumbTop - thumb > 0 ? (
            <Text color={trackColor} dimColor>
              {`${"│\n".repeat(Math.max(0, vp - thumbTop - thumb - 1))}${vp - thumbTop - thumb > 0 ? "│" : ""}`}
            </Text>
          ) : null}
        </>
      )}
    </Box>
  );
}
