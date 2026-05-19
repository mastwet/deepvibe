#!/usr/bin/env node
/**
 * Offline headless --json smoke: mock runtime, validate JSON on stdout.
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

const { runHeadless, buildHeadlessJsonOutput, EventBus } = await import(codeDist);

function createFastRuntime() {
  const bus = new EventBus();
  return {
    onEvent(listener) {
      return bus.subscribe(listener);
    },
    async start() {
      bus.emit({
        type: "session.started",
        sessionId: "smoke-json",
        cwd: process.cwd(),
        model: "demo-model",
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
      bus.emit({
        type: "runtime.status",
        status: "completed",
        traceUrl: "https://smith.langchain.com/example",
      });
    },
  };
}

const { exitCode, events } = await runHeadless({
  prompt: "smoke",
  json: true,
  runtime: createFastRuntime(),
});

const payload = buildHeadlessJsonOutput(exitCode, events);
const json = JSON.stringify(payload);

if (exitCode !== 0) {
  console.error(`smoke-headless-json: expected exit 0, got ${exitCode}`);
  process.exit(exitCode);
}
if (payload.finalMessage !== "pong") {
  console.error(`smoke-headless-json: expected finalMessage pong, got ${payload.finalMessage}`);
  process.exit(1);
}
if (!payload.traceUrl) {
  console.error("smoke-headless-json: expected traceUrl in payload");
  process.exit(1);
}

let parsed;
try {
  parsed = JSON.parse(json);
} catch {
  console.error("smoke-headless-json: invalid JSON serialization");
  process.exit(1);
}

if (!Array.isArray(parsed.events)) {
  console.error("smoke-headless-json: missing events array");
  process.exit(1);
}

console.log("smoke-headless-json: ok");
