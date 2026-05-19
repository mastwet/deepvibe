#!/usr/bin/env node
/**
 * Cross-platform release smoke (same steps as smoke-release.sh).
 *
 *   pnpm smoke:release
 *   node scripts/smoke-release.mjs
 */
import { accessSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CLI = join(ROOT, "libs", "code", "dist", "cli.mjs");

function step(name) {
  console.log(`\n== ${name} ==`);
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: "inherit",
    ...opts,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

step("build");
run("pnpm", ["build"], {
  shell: process.platform === "win32",
});

if (!exists(CLI)) {
  console.error(`smoke-release: missing CLI at ${CLI}`);
  process.exit(1);
}

step("doctor");
run(process.execPath, [CLI, "doctor", "--no-update-check"]);

step("demo runtime (offline, no TTY)");
run(process.execPath, [join(ROOT, "scripts", "smoke-demo-runtime.mjs")]);

step("headless quiet (offline mock runtime)");
run(process.execPath, [join(ROOT, "scripts", "smoke-headless-quiet.mjs")]);

step("headless --json (offline mock runtime)");
run(process.execPath, [join(ROOT, "scripts", "smoke-headless-json.mjs")]);

step("sessions list --json");
const list = spawnSync(process.execPath, [CLI, "sessions", "list", "--json"], {
  cwd: ROOT,
  encoding: "utf8",
});
if (list.status !== 0) {
  process.exit(list.status ?? 1);
}
let data;
try {
  data = JSON.parse(list.stdout ?? "[]");
} catch {
  console.error("sessions list --json: invalid JSON");
  process.exit(1);
}
if (!Array.isArray(data)) {
  console.error("sessions list --json: expected JSON array");
  process.exit(1);
}
console.log(`sessions list --json: ok (${data.length} sessions)`);

console.log("\nsmoke-release: all steps passed");

function exists(path) {
  try {
    accessSync(path);
    return true;
  } catch {
    return false;
  }
}
