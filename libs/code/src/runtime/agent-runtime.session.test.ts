import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type { ISessionStore } from "../sessions/store-types.js";
import type { SessionRecord } from "../sessions/types.js";
import { DEFAULT_SESSION_AGENT } from "./agent-runtime.js";

const { detectGitBranchMock, createSessionStoreMock } = vi.hoisted(() => ({
  detectGitBranchMock: vi.fn<() => Promise<string | undefined>>(),
  createSessionStoreMock: vi.fn<() => Promise<ISessionStore>>(),
}));

vi.mock("../terminal/git.js", () => ({
  detectGitBranch: detectGitBranchMock,
}));

vi.mock("../sessions/factory.js", () => ({
  createSessionStore: createSessionStoreMock,
}));

vi.mock("../config/loader.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../config/loader.js")>();
  return {
    ...actual,
    loadConfig: vi.fn(async () => ({})),
  };
});

vi.mock("./checkpointer.js", () => ({
  createSqliteCheckpointer: vi.fn(async () => ({})),
}));

vi.mock("../model/resolve.js", () => ({
  resolveModelId: vi.fn(() => "demo-model"),
  resolveChatModel: vi.fn(() => ({})),
}));

vi.mock("../context/discover.js", () => ({
  discoverMemoryPaths: vi.fn(async () => []),
}));

vi.mock("../context/skills.js", () => ({
  discoverSkillPaths: vi.fn(async () => []),
}));

vi.mock("../config/mcp.js", () => ({
  loadMcpConfig: vi.fn(async () => undefined),
  fingerprintMcpConfig: vi.fn(() => ""),
}));

vi.mock("../config/mcp-trust.js", () => ({
  loadMcpTrust: vi.fn(async () => new Set()),
  trustFingerprint: vi.fn(async () => undefined),
}));

vi.mock("../sandbox/factory.js", () => ({
  createSandboxBackend: vi.fn(async () => ({
    label: "local",
    backend: {},
    close: vi.fn(async () => undefined),
  })),
}));

vi.mock("../tools/mcp-client.js", () => ({
  loadMcpTools: vi.fn(async () => null),
}));

vi.mock("../agent/create-code-agent.js", () => ({
  createCodeAgent: vi.fn(() => ({
    stream: async function* () {},
    getState: vi.fn(async () => ({ values: {}, tasks: [] })),
  })),
}));

describe("AgentRuntime session metadata", () => {
  beforeEach(() => {
    detectGitBranchMock.mockReset();
    createSessionStoreMock.mockReset();
    detectGitBranchMock.mockResolvedValue("feat/w2-schema");
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("writes agent and gitBranch when creating a new session", async () => {
    const records = new Map<string, SessionRecord>();
    const store: ISessionStore = {
      transcriptDir: "/tmp/sessions",
      create: vi.fn(async (cwd, options) => {
        const record: SessionRecord = {
          version: 1,
          sessionId: "new-session",
          cwd,
          model: options?.model,
          agent: options?.agent,
          gitBranch: options?.gitBranch,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        };
        records.set(record.sessionId, record);
        return record;
      }),
      get: vi.fn(async (id) => records.get(id)),
      touch: vi.fn(async () => undefined),
      setTitle: vi.fn(async () => undefined),
      delete: vi.fn(async () => false),
      list: vi.fn(async () => [...records.values()]),
      latest: vi.fn(async () => undefined),
    };

    createSessionStoreMock.mockResolvedValue(store);

    const { AgentRuntime } = await import("./agent-runtime.js");
    const runtime = new AgentRuntime({
      cwd: "/tmp/project",
      model: "anthropic:claude-sonnet-4-20250514",
      skipMcpTrust: true,
    });

    await runtime.start();

    expect(store.create).toHaveBeenCalledWith("/tmp/project", {
      model: "demo-model",
      agent: DEFAULT_SESSION_AGENT,
      gitBranch: "feat/w2-schema",
    });

    await runtime.stop();
  });
});
