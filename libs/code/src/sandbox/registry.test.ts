import { describe, expect, it, beforeEach } from "vitest";
import {
  createSandboxViaRegistry,
  getRegisteredSandboxProviders,
} from "./registry.js";
import { ensureSandboxProvidersRegistered } from "./register-providers.js";

describe("sandbox registry", () => {
  beforeEach(() => {
    ensureSandboxProvidersRegistered();
  });

  it("registers built-in providers", () => {
    const names = getRegisteredSandboxProviders();
    expect(names).toContain("local");
    expect(names).toContain("modal");
    expect(names).toContain("deno");
    expect(names).toContain("daytona");
  });

  it("creates local backend via registry", async () => {
    const handle = await createSandboxViaRegistry("local", process.cwd());
    expect(handle.provider).toBe("local");
    expect(handle.label).toContain("local:");
    await handle.close();
  });

  it("rejects stub providers with a clear error", async () => {
    await expect(createSandboxViaRegistry("langsmith", "/tmp")).rejects.toThrow(
      /langsmith sandbox/i,
    );
  });
});
