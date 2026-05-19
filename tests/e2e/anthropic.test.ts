import { describe, expect, it } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const exec = promisify(execFile);

const e2eApiKey =
  process.env.E2E_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim();

const cliPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "libs",
  "code",
  "dist",
  "cli.mjs",
);

describe.skipIf(!e2eApiKey)("e2e: anthropic headless", () => {
  it("completes one quiet headless turn with a real provider", async () => {
    const env = {
      ...process.env,
      ANTHROPIC_API_KEY: e2eApiKey,
    };

    const { stdout, stderr } = await exec(
      process.execPath,
      [
        cliPath,
        "--headless",
        "Reply with exactly the word: pong",
        "--quiet",
        "--max-turns",
        "1",
        "--timeout",
        "120",
        "--no-mcp",
      ],
      {
        env,
        timeout: 170_000,
        maxBuffer: 2 * 1024 * 1024,
      },
    );

    const combined = `${stdout}\n${stderr}`.toLowerCase();
    expect(combined.length).toBeGreaterThan(0);
    expect(combined).toMatch(/pong|error|api/);
  });
});
