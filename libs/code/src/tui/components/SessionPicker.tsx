import { Box, useInput, useStdout } from "@hermes/ink";
import { useEffect, useState } from "react";
import { loadConfig } from "../../config/loader.js";
import { createSessionStore } from "../../sessions/factory.js";
import type { SessionRecord } from "../../sessions/types.js";
import { Fg } from "../themed.js";
import { FloatBox } from "./FloatBox.js";

const VISIBLE = 12;

interface SessionPickerProps {
  onCancel: () => void;
  onSelect: (sessionId: string) => void;
}

export function SessionPicker({ onCancel, onSelect }: SessionPickerProps) {
  const { stdout } = useStdout();
  const cols = stdout?.columns ?? 80;
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [cursor, setCursor] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    void (async () => {
      try {
        const config = await loadConfig();
        const store = await createSessionStore(config);
        const list = await store.list();
        setSessions(list);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useInput((input, key) => {
    if (key.escape || input === "q") {
      onCancel();
      return;
    }
    if (loading || sessions.length === 0) return;

    if (key.upArrow) {
      setCursor((c) => Math.max(0, c - 1));
      return;
    }
    if (key.downArrow) {
      setCursor((c) => Math.min(sessions.length - 1, c + 1));
      return;
    }
    if (key.return) {
      const s = sessions[cursor];
      if (s) onSelect(s.sessionId);
      return;
    }
    const num = Number.parseInt(input, 10);
    if (num >= 1 && num <= Math.min(9, sessions.length)) {
      const s = sessions[num - 1];
      if (s) onSelect(s.sessionId);
    }
  });

  useEffect(() => {
    if (cursor < offset) setOffset(cursor);
    else if (cursor >= offset + VISIBLE) setOffset(cursor - VISIBLE + 1);
  }, [cursor, offset]);

  const width = Math.min(100, Math.max(50, cols - 4));
  const window = sessions.slice(offset, offset + VISIBLE);

  return (
    <FloatBox>
      <Box flexDirection="column" width={width}>
        <Fg bold c="accent">
          Sessions
        </Fg>
        <Fg c="muted">↑↓ move · Enter select · 1-9 quick · Esc cancel</Fg>
        {loading ? <Fg c="muted">Loading…</Fg> : null}
        {error ? <Fg c="error">{error}</Fg> : null}
        {!loading && sessions.length === 0 ? (
          <Fg c="muted">No saved sessions.</Fg>
        ) : null}
        {window.map((s, i) => {
          const idx = offset + i;
          const active = idx === cursor;
          const shortId = s.sessionId.slice(0, 8);
          return (
            <Fg key={s.sessionId} c={active ? "accent" : "text"} bold={active}>
              {idx < 9 ? `${idx + 1}. ` : "   "}
              {shortId}… {s.updatedAt.slice(0, 19)} {s.cwd}
            </Fg>
          );
        })}
      </Box>
    </FloatBox>
  );
}
