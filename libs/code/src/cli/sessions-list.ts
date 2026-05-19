import { resolve, normalize } from "node:path";
import { cwd as processCwd } from "node:process";
import type { ISessionStore } from "../sessions/store-types.js";
import type { SessionRecord } from "../sessions/types.js";

export const DEFAULT_SESSION_LIST_LIMIT = 20;

export type SessionSortField = "created" | "updated";

export interface SessionsListOptions {
  agent?: string;
  /** `undefined` = no filter; normalized absolute path when set. */
  cwd?: string;
  branch?: string;
  limit: number;
  sort: SessionSortField;
  verbose: boolean;
  json: boolean;
}

export interface SessionsDeleteOptions {
  dryRun: boolean;
  json: boolean;
}

/**
 * Normalize `sessions list --cwd` for metadata matching (lexical absolute path).
 * Empty string means the flag was passed without a value → current directory.
 */
export function normalizeCwdFilter(cwd: string | undefined): string | undefined {
  if (cwd === undefined) return undefined;
  if (cwd === "") {
    try {
      return normalize(resolve(processCwd()));
    } catch {
      return undefined;
    }
  }
  return normalize(resolve(cwd));
}

export function parseSessionsListArgs(tokens: string[]): SessionsListOptions {
  const options: SessionsListOptions = {
    limit: DEFAULT_SESSION_LIST_LIMIT,
    sort: "updated",
    verbose: false,
    json: false,
  };

  let i = 0;
  while (i < tokens.length) {
    const arg = tokens[i];
    if (arg === "--json") {
      options.json = true;
      i += 1;
      continue;
    }
    if (arg === "-v" || arg === "--verbose") {
      options.verbose = true;
      i += 1;
      continue;
    }
    if (arg === "--agent") {
      options.agent = tokens[i + 1];
      i += 2;
      continue;
    }
    if (arg === "--branch") {
      options.branch = tokens[i + 1];
      i += 2;
      continue;
    }
    if (arg === "-n" || arg === "--limit") {
      const raw = tokens[i + 1];
      const n = Number(raw);
      if (!Number.isInteger(n) || n < 1) {
        throw new Error(`${arg} requires a positive integer, got: ${raw ?? ""}`);
      }
      options.limit = n;
      i += 2;
      continue;
    }
    if (arg === "--sort") {
      const sort = tokens[i + 1];
      if (sort !== "created" && sort !== "updated") {
        throw new Error(`--sort must be "created" or "updated", got: ${sort ?? ""}`);
      }
      options.sort = sort;
      i += 2;
      continue;
    }
    if (arg === "--cwd") {
      const next = tokens[i + 1];
      if (next !== undefined && !next.startsWith("-")) {
        options.cwd = normalizeCwdFilter(next);
        i += 2;
      } else {
        options.cwd = normalizeCwdFilter("");
        i += 1;
      }
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`Unknown option for sessions list: ${arg}`);
    }
    throw new Error(`Unexpected argument: ${arg}`);
  }

  return options;
}

export function parseSessionsDeleteArgs(tokens: string[]): SessionsDeleteOptions {
  return {
    dryRun: tokens.includes("--dry-run"),
    json: tokens.includes("--json"),
  };
}

export function filterSessions(
  records: SessionRecord[],
  options: Pick<SessionsListOptions, "agent" | "cwd" | "branch">,
): SessionRecord[] {
  return records.filter((record) => {
    if (options.agent !== undefined && record.agent !== options.agent) {
      return false;
    }
    if (options.branch !== undefined && record.gitBranch !== options.branch) {
      return false;
    }
    if (options.cwd !== undefined) {
      const recordCwd = normalize(resolve(record.cwd));
      if (recordCwd !== options.cwd) return false;
    }
    return true;
  });
}

export function sortSessions(
  records: SessionRecord[],
  sort: SessionSortField,
): SessionRecord[] {
  const field = sort === "created" ? "createdAt" : "updatedAt";
  return [...records].sort(
    (a, b) =>
      new Date(b[field]).getTime() - new Date(a[field]).getTime(),
  );
}

export function applySessionsListOptions(
  records: SessionRecord[],
  options: SessionsListOptions,
): SessionRecord[] {
  const filtered = filterSessions(records, options);
  const sorted = sortSessions(filtered, options.sort);
  return sorted.slice(0, options.limit);
}

function formatListLine(record: SessionRecord, verbose: boolean): string {
  if (verbose) {
    const branch = record.gitBranch ?? "-";
    const agent = record.agent ?? "-";
    const title = record.title ? `  "${record.title}"` : "";
    const model = record.model ? `  model=${record.model}` : "";
    return [
      record.sessionId,
      record.updatedAt,
      record.createdAt,
      record.cwd,
      `branch=${branch}`,
      `agent=${agent}`,
      model,
      title,
    ]
      .filter(Boolean)
      .join("  ");
  }
  const title = record.title ? `  "${record.title}"` : "";
  const extras = [
    record.agent ? `agent=${record.agent}` : "",
    record.gitBranch ? `branch=${record.gitBranch}` : "",
    record.model ? `(${record.model})` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `${record.sessionId}  ${record.updatedAt}  ${record.cwd}${extras ? `  ${extras}` : ""}${title}`;
}

export function formatSessionsListText(
  records: SessionRecord[],
  options: SessionsListOptions,
): string {
  if (records.length === 0) {
    const filters: string[] = [];
    if (options.agent) filters.push(`agent '${options.agent}'`);
    if (options.branch) filters.push(`branch '${options.branch}'`);
    if (options.cwd) filters.push(`cwd '${options.cwd}'`);
    if (filters.length > 0) {
      return `No sessions found for ${filters.join(" and ")}.`;
    }
    return "No sessions found.";
  }
  const lines = records.map((r) => formatListLine(r, options.verbose));
  const footer = `\nResume: deepvibe sessions resume [session-id]`;
  return `${lines.join("\n")}${footer}`;
}

export async function runSessionsListWithStore(
  store: ISessionStore,
  options: SessionsListOptions,
): Promise<void> {
  const all = await store.list();
  const records = applySessionsListOptions(all, options);

  if (options.json) {
    console.log(JSON.stringify(records, null, 2));
    return;
  }

  console.log(formatSessionsListText(records, options));
}
