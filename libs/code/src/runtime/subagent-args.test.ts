import { describe, expect, it } from "vitest";
import { parseTaskToolArgs } from "./subagent-args.js";

describe("parseTaskToolArgs", () => {
  it("reads snake_case fields", () => {
    const args = parseTaskToolArgs({
      subagent_type: "explore",
      description: "find files",
    });
    expect(args.subagentType).toBe("explore");
    expect(args.description).toBe("find files");
  });
});
