import { describe, expect, it, vi, afterEach } from "vitest";
import { EventBus, type RuntimeController } from "../../src/runtime/controller.js";
import type { UIEvent, UserCommand } from "../../src/runtime/events.js";
import { runHeadless } from "../../src/headless/run.js";

function createMockRuntime(
  script: (
    emit: (e: UIEvent) => void,
    send: (c: UserCommand) => void,
  ) => Promise<void>,
): RuntimeController {
  const bus = new EventBus();
  return {
    onEvent(listener) {
      return bus.subscribe(listener);
    },
    async start() {
      bus.emit({
        type: "session.started",
        sessionId: "integration-test",
        cwd: "/tmp",
      });
      bus.emit({ type: "runtime.status", status: "idle" });
    },
    async stop() {
      bus.emit({ type: "runtime.status", status: "interrupted" });
    },
    send(command) {
      if (command.type === "user.submit") {
        void script((e) => bus.emit(e), (c) => this.send(c));
      }
    },
  };
}

describe("integration: headless smoke", () => {
  const stdoutSpy = vi.spyOn(process.stdout, "write");

  afterEach(() => {
    stdoutSpy.mockClear();
  });

  it("completes a mocked headless turn", async () => {
    const runtime = createMockRuntime(async (emit) => {
      emit({
        type: "assistant.delta",
        messageId: "m1",
        delta: "ok",
      });
      emit({
        type: "assistant.completed",
        messageId: "m1",
        content: "ok",
      });
      emit({ type: "runtime.status", status: "completed" });
    });

    const { exitCode } = await runHeadless({
      prompt: "ping",
      runtime,
      quiet: true,
    });
    expect(exitCode).toBe(0);
  });
});
