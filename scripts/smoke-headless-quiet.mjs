#!/usr/bin/env node
/**
 * Offline headless smoke: runHeadless with a fast mock runtime (--quiet path).
 * Validates headless wiring without API keys or a 2+ minute DemoRuntime turn.
 */
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const codeDist = pathToFileURL(
  join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "libs",
    "code",
    "dist",
    "index.mjs",
  ),
).href;

const { runHeadless, EventBus } = await import(codeDist);

function createFastRuntime() {
  const bus = new EventBus();
  return {
    onEvent(listener) {
      return bus.subscribe(listener);
    },
    async start() {
      bus.emit({
        type: "session.started",
        sessionId: "smoke-headless",
        cwd: process.cwd(),
      });
      bus.emit({ type: "runtime.status", status: "idle" });
    },
    async stop() {
      bus.emit({ type: "runtime.status", status: "interrupted" });
    },
    send(command) {
      if (command.type !== "user.submit") return;
      bus.emit({
        type: "assistant.delta",
        messageId: "m1",
        delta: "pong",
      });
      bus.emit({
        type: "assistant.completed",
        messageId: "m1",
        content: "pong",
      });
      bus.emit({ type: "runtime.status", status: "completed" });
    },
  };
}

const { exitCode } = await runHeadless({
  prompt: "smoke",
  quiet: true,
  runtime: createFastRuntime(),
  timeoutSeconds: 30,
});

if (exitCode !== 0) {
  console.error(`smoke-headless-quiet: expected exit 0, got ${exitCode}`);
  process.exit(exitCode);
}

console.log("smoke-headless-quiet: ok");
