import { describe, expect, it } from "vitest";
import { validateSkillName } from "./validate.js";

describe("validateSkillName", () => {
  it("accepts spec-compliant names", () => {
    for (const name of [
      "web-research",
      "langgraph-docs",
      "skill123",
      "a",
      "code-review",
    ]) {
      const result = validateSkillName(name);
      expect(result.valid, name).toBe(true);
      expect(result.error).toBe("");
    }
  });

  it("rejects invalid names", () => {
    for (const name of [
      "MySkill",
      "my_skill",
      "-skill",
      "skill-",
      "skill--name",
      "",
      "   ",
    ]) {
      const result = validateSkillName(name);
      expect(result.valid, name).toBe(false);
      expect(result.error).not.toBe("");
    }
  });

  it("rejects path traversal", () => {
    for (const name of ["../etc", "foo/bar", "..\\x"]) {
      const result = validateSkillName(name);
      expect(result.valid).toBe(false);
    }
  });

  it("rejects names longer than 64 characters", () => {
    const result = validateSkillName("a".repeat(65));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("64");
  });
});
