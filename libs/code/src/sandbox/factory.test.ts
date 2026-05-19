import { describe, expect, it, afterEach } from "vitest";
import {
  resolveSandboxProvider,
  sandboxCredentialStatus,
} from "./factory.js";

describe("sandbox factory", () => {
  const prev = process.env.DEEPAGENTS_SANDBOX;

  afterEach(() => {
    if (prev === undefined) delete process.env.DEEPAGENTS_SANDBOX;
    else process.env.DEEPAGENTS_SANDBOX = prev;
  });

  it("resolves provider from config and cli", () => {
    expect(resolveSandboxProvider({ provider: "modal" })).toBe("modal");
    expect(resolveSandboxProvider(undefined, "deno")).toBe("deno");
    expect(resolveSandboxProvider()).toBe("local");
  });

  it("prefers DEEPAGENTS_SANDBOX env", () => {
    process.env.DEEPAGENTS_SANDBOX = "modal";
    expect(resolveSandboxProvider({ provider: "local" })).toBe("modal");
  });

  it("reports credential status", () => {
    expect(sandboxCredentialStatus("local").ok).toBe(true);
    expect(sandboxCredentialStatus("modal").ok).toBe(false);
    expect(sandboxCredentialStatus("daytona").ok).toBe(false);
    expect(sandboxCredentialStatus("langsmith").ok).toBe(false);
  });
});
