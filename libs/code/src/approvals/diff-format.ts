export interface DiffLine {
  kind: "add" | "remove" | "context" | "header" | "meta";
  text: string;
}

export interface DiffPreviewResult {
  summary: string;
  lines: DiffLine[];
  raw: string;
}

const MAX_LINES = 48;
const CONTEXT_LINES = 3;

function splitLines(text: string): string[] {
  return text.replace(/\r\n/g, "\n").split("\n");
}

/** Simple line diff (Myers-lite via LCS table). */
function diffLines(oldLines: string[], newLines: string[]): DiffLine[] {
  const m = oldLines.length;
  const n = newLines.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i]![j] =
        oldLines[i] === newLines[j]
          ? (dp[i + 1]![j + 1] ?? 0) + 1
          : Math.max(dp[i + 1]![j] ?? 0, dp[i]![j + 1] ?? 0);
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      out.push({ kind: "context", text: oldLines[i]! });
      i++;
      j++;
    } else if ((dp[i + 1]![j] ?? 0) >= (dp[i]![j + 1] ?? 0)) {
      out.push({ kind: "remove", text: oldLines[i]! });
      i++;
    } else {
      out.push({ kind: "add", text: newLines[j]! });
      j++;
    }
  }
  while (i < m) {
    out.push({ kind: "remove", text: oldLines[i]! });
    i++;
  }
  while (j < n) {
    out.push({ kind: "add", text: newLines[j]! });
    j++;
  }
  return out;
}

function truncateDiffLines(lines: DiffLine[]): DiffLine[] {
  if (lines.length <= MAX_LINES) return lines;

  const changeIdx = lines
    .map((l, idx) => (l.kind === "add" || l.kind === "remove" ? idx : -1))
    .filter((idx) => idx >= 0);
  if (changeIdx.length === 0) return lines.slice(0, MAX_LINES);

  const first = changeIdx[0]!;
  const last = changeIdx[changeIdx.length - 1]!;
  const start = Math.max(0, first - CONTEXT_LINES);
  const end = Math.min(lines.length, last + CONTEXT_LINES + 1);
  const slice = lines.slice(start, end);

  const result: DiffLine[] = [];
  if (start > 0) {
    result.push({ kind: "meta", text: `… ${start} unchanged lines …` });
  }
  result.push(...slice);
  if (end < lines.length) {
    result.push({
      kind: "meta",
      text: `… ${lines.length - end} more lines …`,
    });
  }
  return result;
}

function unifiedFromDiff(
  path: string,
  lines: DiffLine[],
): { lines: DiffLine[]; raw: string } {
  const header: DiffLine[] = [
    { kind: "header", text: `--- a/${path}` },
    { kind: "header", text: `+++ b/${path}` },
  ];
  const body = truncateDiffLines(lines);
  const raw = [...header, ...body]
    .map((l) => {
      if (l.kind === "add") return `+${l.text}`;
      if (l.kind === "remove") return `-${l.text}`;
      if (l.kind === "context") return ` ${l.text}`;
      return l.text;
    })
    .join("\n");
  return { lines: [...header, ...body], raw };
}

export function buildRichDiffPreview(
  toolName: string,
  args: unknown,
): DiffPreviewResult | undefined {
  const record =
    args && typeof args === "object"
      ? (args as Record<string, unknown>)
      : {};

  if (toolName === "write_file") {
    const path = String(record.path ?? record.file_path ?? "file");
    const content = String(record.content ?? "");
    const newLines = splitLines(content);
    const diff = diffLines([], newLines);
    const { lines, raw } = unifiedFromDiff(path, diff);
    return {
      summary: `New file ${path} (${newLines.length} lines)`,
      lines,
      raw,
    };
  }

  if (toolName === "edit_file") {
    const path = String(record.path ?? record.file_path ?? "file");
    const oldStr = String(record.old_string ?? record.old_str ?? "");
    const newStr = String(record.new_string ?? record.new_str ?? "");
    const diff = diffLines(splitLines(oldStr), splitLines(newStr));
    const adds = diff.filter((l) => l.kind === "add").length;
    const removes = diff.filter((l) => l.kind === "remove").length;
    const { lines, raw } = unifiedFromDiff(path, diff);
    return {
      summary: `Edit ${path} (+${adds}/-${removes} lines)`,
      lines,
      raw,
    };
  }

  if (toolName === "execute") {
    const command = String(record.command ?? record.cmd ?? "?");
    const cwd = record.cwd ? String(record.cwd) : undefined;
    const lines: DiffLine[] = [
      { kind: "meta", text: cwd ? `cwd: ${cwd}` : "shell command" },
      { kind: "add", text: command },
    ];
    return {
      summary: `Run: ${command.slice(0, 80)}${command.length > 80 ? "…" : ""}`,
      lines,
      raw: lines.map((l) => (l.kind === "add" ? `$ ${l.text}` : l.text)).join("\n"),
    };
  }

  return undefined;
}
