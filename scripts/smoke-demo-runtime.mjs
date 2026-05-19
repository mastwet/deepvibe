#!/usr/bin/env node
/**
 * Offline "demo" smoke without an interactive TUI (no TTY required).
 * Exercises DemoRuntime start → submit → completed, matching default demo mode logic.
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
const { DemoRuntime } = await import(codeDist);

const runtime = new DemoRuntime({ tickMs: 1 });
const events = [];
const unsub = runtime.onEvent((e) => events.push(e));

await runtime.start();
runtime.send({ type: "user.submit", content: "smoke" });

const deadline = Date.now() + 120_000;
let exitCode = 1;

while (Date.now() < deadline) {
  const terminal = events.findLast(
    (e) =>
      e.type === "runtime.status" &&
      (e.status === "completed" ||
        e.status === "failed" ||
        e.status === "interrupted"),
  );
  if (terminal) {
    exitCode = terminal.status === "completed" ? 0 : 1;
    break;
  }
  const pending = events.find(
    (e) => e.type === "approval.requested",
  );
  if (pending && pending.type === "approval.requested") {
    runtime.send({
      type: "approval.resolve",
      approvalId: pending.approvalId,
      decision: "approve",
    });
  }
  await new Promise((r) => setTimeout(r, 50));
}

unsub();
await runtime.stop();

if (exitCode !== 0) {
  console.error("smoke-demo-runtime: demo run did not complete");
  process.exit(exitCode);
}

console.log("smoke-demo-runtime: ok");
