import { describe, expect, it, vi, afterEach } from "vitest";
import { EventBus, type RuntimeController } from "../runtime/controller.js";
import type { UIEvent, UserCommand } from "../runtime/events.js";
import { runHeadless } from "./run.js";
import { EXIT_CODE_TIMEOUT } from "./options.js";
import {
  parseHeadlessArgv,
  resolveHeadlessPrompt,
  validateHeadlessPrompt,
} from "./options.js";

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

function createMockRuntime(
  script: (emit: (e: UIEvent) => void, send: (c: UserCommand) => void) => Promise<void>,
): RuntimeController {
  const bus = new EventBus();
  return {
    onEvent(listener) {
      return bus.subscribe(listener);
    },
    async start() {
      bus.emit({
        type: "session.started",
        sessionId: "test",
        cwd: "/tmp",
      });
      bus.emit({ type: "runtime.status", status: "idle" });
    },
    async stop() {
      bus.emit({ type: "runtime.status", status: "interrupted" });
    },
    send(command) {
      if (command.type === "user.interrupt") {
        bus.emit({ type: "runtime.status", status: "interrupted" });
        return;
      }
      if (command.type === "user.submit") {
        void script((e) => bus.emit(e), (c) => this.send(c));
      }
    },
  };
}

describe("parseHeadlessArgv", () => {
  it("parses headless flags and prompt", () => {
    const args = [
      "--headless",
      "say",
      "hi",
      "--quiet",
      "--max-turns",
      "2",
      "--timeout",
      "30",
    ];
    const parsed = parseHeadlessArgv(args, 0);
    expect(parsed.quiet).toBe(true);
    expect(parsed.maxTurns).toBe(2);
    expect(parsed.timeoutSeconds).toBe(30);
    expect(parsed.promptParts.join(" ")).toBe("say hi");
  });

  it("parses MCP CLI flags", () => {
    const parsed = parseHeadlessArgv(
      ["--headless", "hi", "--mcp-config", "/tmp/mcp.json", "--no-mcp"],
      0,
    );
    expect(parsed.mcpConfigPath).toBe("/tmp/mcp.json");
    expect(parsed.noMcp).toBe(true);
  });

  it("rejects stdin plus positional prompt", () => {
    expect(() =>
      validateHeadlessPrompt(true, ["hello"]),
    ).toThrow(/Cannot use --stdin/);
  });
});

describe("resolveHeadlessPrompt", () => {
  it("uses positional prompt", async () => {
    const prompt = await resolveHeadlessPrompt(false, ["say", "hi"]);
    expect(prompt).toBe("say hi");
  });
});

describe("runHeadless", () => {
  const stdoutSpy = vi.spyOn(process.stdout, "write");

  afterEach(() => {
    stdoutSpy.mockClear();
  });

  it("quiet mode writes only final assistant text, not tool noise", async () => {
    const runtime = createMockRuntime(async (emit) => {
      emit({ type: "runtime.status", status: "running" });
      emit({
        type: "tool.started",
        toolCallId: "t1",
        name: "grep",
        args: {},
      });
      emit({
        type: "assistant.delta",
        messageId: "m1",
        delta: "hel",
      });
      emit({
        type: "assistant.delta",
        messageId: "m1",
        delta: "lo",
      });
      emit({ type: "assistant.completed", messageId: "m1" });
      emit({ type: "runtime.status", status: "completed" });
    });

    const { exitCode } = await runHeadless({
      prompt: "say hi",
      quiet: true,
      runtime,
    });

    expect(exitCode).toBe(0);
    const written = stdoutSpy.mock.calls.map((c) => String(c[0])).join("");
    expect(written).toBe("hello");
    expect(written).not.toContain("grep");
  });

  it("exits 124 on timeout", async () => {
    const runtime = createMockRuntime(async (emit) => {
      emit({ type: "runtime.status", status: "running" });
      await sleep(200);
      emit({ type: "runtime.status", status: "completed" });
    });

    const { exitCode } = await runHeadless({
      prompt: "slow task",
      timeoutSeconds: 0.05,
      quiet: true,
      runtime,
    });

    expect(exitCode).toBe(EXIT_CODE_TIMEOUT);
  });

  it("json mode suppresses stdout streaming", async () => {
    const runtime = createMockRuntime(async (emit) => {
      emit({ type: "runtime.status", status: "running" });
      emit({ type: "assistant.delta", messageId: "m1", delta: "hi" });
      emit({ type: "assistant.completed", messageId: "m1", content: "hi" });
      emit({ type: "runtime.status", status: "completed" });
    });

    const { exitCode } = await runHeadless({
      prompt: "say hi",
      json: true,
      runtime,
    });

    expect(exitCode).toBe(0);
    expect(stdoutSpy).not.toHaveBeenCalled();
  });

  it("max-turns interrupts after N assistant completions", async () => {
    const runtime = createMockRuntime(async (emit) => {
      emit({ type: "runtime.status", status: "running" });
      emit({
        type: "assistant.delta",
        messageId: "m1",
        delta: "one",
      });
      emit({ type: "assistant.completed", messageId: "m1" });
      await sleep(20);
    });

    const { exitCode, events } = await runHeadless({
      prompt: "multi",
      maxTurns: 1,
      quiet: true,
      runtime,
    });

    expect(exitCode).toBe(1);
    expect(
      events.filter((e) => e.type === "assistant.completed"),
    ).toHaveLength(1);
  });
});
