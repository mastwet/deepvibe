import { describe, expect, it } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const exec = promisify(execFile);
const cliPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "dist",
  "cli.mjs",
);

describe("CLI smoke", () => {
  it("prints version", async () => {
    const { stdout } = await exec(process.execPath, [cliPath, "--version"]);
    expect(stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it("prints help with deepvibe command name", async () => {
    const { stdout } = await exec(process.execPath, [cliPath, "--help"]);
    expect(stdout).toContain("deepvibe");
    expect(stdout).toContain("sessions resume");
  });
});
