import { Box } from "@hermes/ink";
import { memo, type ReactNode } from "react";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";

interface MarkdownProps {
  text: string;
}

/** Lightweight markdown for terminal — headings, fences, lists, inline code. */
export const Markdown = memo(function Markdown({ text }: MarkdownProps) {
  const { color } = useTheme();
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const fence = line.match(/^(`{3,}|~{3,})(\w*)/);

    if (fence) {
      const fenceChar = fence[1]!;
      const lang = fence[2] ?? "";
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.startsWith(fenceChar)) {
        code.push(lines[i]!);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <Box
          key={blockKey++}
          flexDirection="column"
          borderStyle="single"
          borderColor={color.border as `#${string}`}
          paddingX={1}
          marginY={0}
        >
          {lang ? (
            <Fg c="muted" dim>
              {lang}
            </Fg>
          ) : null}
          {code.map((l, j) => (
            <Fg key={j} literal={color.text as `#${string}`}>
              {l}
            </Fg>
          ))}
        </Box>,
      );
      continue;
    }

    if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      blocks.push(
        <Fg key={blockKey++} bold c={level <= 1 ? "accent" : "label"}>
          {line.replace(/^#+\s*/, "")}
        </Fg>,
      );
      i++;
      continue;
    }

    if (/^[-*]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s/.test(lines[i]!)) {
        items.push(lines[i]!.replace(/^[-*]\s/, ""));
        i++;
      }
      blocks.push(
        <Box key={blockKey++} flexDirection="column" marginLeft={1}>
          {items.map((item, j) => (
            <Fg key={j} c="text">
              • {renderInline(item, color.text)}
            </Fg>
          ))}
        </Box>,
      );
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() !== "" && !/^#{1,3}\s/.test(lines[i]!) && !/^(`{3,}|~{3,})/.test(lines[i]!) && !/^[-*]\s/.test(lines[i]!)) {
      para.push(lines[i]!);
      i++;
    }
    blocks.push(
      <Fg key={blockKey++} c="text" wrap="wrap">
        {renderInline(para.join("\n"), color.text)}
      </Fg>,
    );
  }

  return <Box flexDirection="column">{blocks}</Box>;
});

function renderInline(text: string, defaultColor: string): ReactNode {
  const parts: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(text.slice(last, m.index));
    }
    const token = m[0]!;
    if (token.startsWith("`")) {
      parts.push(
        <Fg key={k++} literal={defaultColor as `#${string}`} bold>
          {token.slice(1, -1)}
        </Fg>,
      );
    } else {
      parts.push(
        <Fg key={k++} bold c="accent">
          {token.slice(2, -2)}
        </Fg>,
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length === 1 && typeof parts[0] === "string" ? parts[0] : parts;
}
