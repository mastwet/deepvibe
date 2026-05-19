import { describe, expect, it, vi } from "vitest";
import type { ISessionStore } from "../sessions/store-types.js";
import type { SessionRecord } from "../sessions/types.js";
import {
  applySessionsListOptions,
  filterSessions,
  formatSessionsListText,
  normalizeCwdFilter,
  parseSessionsDeleteArgs,
  parseSessionsListArgs,
  runSessionsListWithStore,
  sortSessions,
} from "./sessions-list.js";

function record(
  partial: Partial<SessionRecord> & Pick<SessionRecord, "sessionId">,
): SessionRecord {
  return {
    version: 1,
    cwd: "/proj",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...partial,
  };
}

const FIXTURES: SessionRecord[] = [
  record({
    sessionId: "a",
    cwd: "/proj",
    agent: "deepvibe",
    gitBranch: "main",
    updatedAt: "2026-01-03T00:00:00.000Z",
    createdAt: "2026-01-01T00:00:00.000Z",
    title: "first",
  }),
  record({
    sessionId: "b",
    cwd: "/other",
    agent: "researcher",
    gitBranch: "dev",
    updatedAt: "2026-01-02T00:00:00.000Z",
    createdAt: "2026-01-02T00:00:00.000Z",
  }),
  record({
    sessionId: "c",
    cwd: "/proj",
    agent: "researcher",
    gitBranch: "main",
    updatedAt: "2026-01-01T00:00:00.000Z",
    createdAt: "2026-01-03T00:00:00.000Z",
  }),
];

describe("parseSessionsListArgs", () => {
  it("parses filters, limit, sort, verbose, and json", () => {
    expect(
      parseSessionsListArgs([
        "--agent",
        "researcher",
        "--branch",
        "main",
        "--cwd",
        "/proj",
        "-n",
        "5",
        "--sort",
        "created",
        "-v",
        "--json",
      ]),
    ).toEqual({
      agent: "researcher",
      branch: "main",
      cwd: normalizeCwdFilter("/proj"),
      limit: 5,
      sort: "created",
      verbose: true,
      json: true,
    });
  });

  it("uses current directory when --cwd has no value", () => {
    const parsed = parseSessionsListArgs(["--cwd"]);
    expect(parsed.cwd).toBe(normalizeCwdFilter(""));
  });
});

describe("filterSessions", () => {
  it("filters by agent, branch, and cwd", () => {
    const cwd = normalizeCwdFilter("/proj")!;
    const filtered = filterSessions(FIXTURES, {
      agent: "researcher",
      branch: "main",
      cwd,
    });
    expect(filtered.map((r) => r.sessionId)).toEqual(["c"]);
  });
});

describe("sortSessions", () => {
  it("sorts by createdAt when sort is created", () => {
    const sorted = sortSessions(FIXTURES, "created");
    expect(sorted.map((r) => r.sessionId)).toEqual(["c", "b", "a"]);
  });
});

describe("applySessionsListOptions", () => {
  it("applies limit after filter and sort", () => {
    const result = applySessionsListOptions(FIXTURES, {
      limit: 2,
      sort: "updated",
      verbose: false,
      json: false,
    });
    expect(result.map((r) => r.sessionId)).toEqual(["a", "b"]);
  });
});

describe("formatSessionsListText", () => {
  it("mentions active filters when empty", () => {
    const text = formatSessionsListText([], {
      agent: "missing",
      limit: 20,
      sort: "updated",
      verbose: false,
      json: false,
    });
    expect(text).toContain("agent 'missing'");
  });

  it("includes branch and agent in verbose lines", () => {
    const text = formatSessionsListText([FIXTURES[0]!], {
      limit: 20,
      sort: "updated",
      verbose: true,
      json: false,
    });
    expect(text).toContain("branch=main");
    expect(text).toContain("agent=deepvibe");
  });
});

describe("parseSessionsDeleteArgs", () => {
  it("detects dry-run and json", () => {
    expect(parseSessionsDeleteArgs(["--dry-run", "--json"])).toEqual({
      dryRun: true,
      json: true,
    });
  });
});

describe("runSessionsListWithStore", () => {
  it("prints JSON when --json is set", async () => {
    const store: ISessionStore = {
      transcriptDir: "/tmp",
      create: vi.fn(),
      get: vi.fn(),
      touch: vi.fn(),
      setTitle: vi.fn(),
      delete: vi.fn(),
      list: vi.fn().mockResolvedValue(FIXTURES),
      latest: vi.fn(),
    };
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    await runSessionsListWithStore(store, {
      limit: 20,
      sort: "updated",
      verbose: false,
      json: true,
    });

    const payload = JSON.parse(String(log.mock.calls[0]?.[0])) as SessionRecord[];
    expect(payload).toHaveLength(3);
    expect(payload[0]?.sessionId).toBe("a");
    log.mockRestore();
  });
});
