import { describe, expect, it } from "vitest";
import { validateAgentName } from "./names.js";

describe("validateAgentName", () => {
  it("accepts safe names", () => {
    expect(() => validateAgentName("agent")).not.toThrow();
    expect(() => validateAgentName("code-review")).not.toThrow();
  });

  it("rejects empty and unsafe names", () => {
    expect(() => validateAgentName("")).toThrow();
    expect(() => validateAgentName("../escape")).toThrow();
  });
});
