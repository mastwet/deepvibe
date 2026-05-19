import { Box } from "@hermes/ink";
import type { DiffLine } from "../../approvals/diff-format.js";
import { DEEPVIBE_THEME } from "../theme.js";
import { Fg } from "../themed.js";

interface DiffPreviewProps {
  summary?: string;
  lines: DiffLine[];
}

function lineColorKey(kind: DiffLine["kind"]): keyof typeof DEEPVIBE_THEME.color {
  switch (kind) {
    case "add":
      return "ok";
    case "remove":
      return "error";
    case "header":
      return "accent";
    case "meta":
      return "muted";
    default:
      return "tool";
  }
}

function linePrefix(kind: DiffLine["kind"]): string {
  switch (kind) {
    case "add":
      return "+";
    case "remove":
      return "-";
    case "context":
      return " ";
    default:
      return "";
  }
}

export function DiffPreview({ summary, lines }: DiffPreviewProps) {
  return (
    <Box flexDirection="column" marginTop={1}>
      {summary ? <Fg c="muted">{summary}</Fg> : null}
      {lines.map((line, idx) => (
        <Fg key={`${idx}-${line.kind}`} c={lineColorKey(line.kind)} wrap="wrap">
          {linePrefix(line.kind)}
          {line.text}
        </Fg>
      ))}
    </Box>
  );
}
