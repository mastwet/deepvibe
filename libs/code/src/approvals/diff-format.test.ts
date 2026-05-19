import { describe, expect, it } from "vitest";
import { buildRichDiffPreview } from "./diff-format.js";

describe("buildRichDiffPreview", () => {
  it("builds unified diff for edit_file", () => {
    const preview = buildRichDiffPreview("edit_file", {
      path: "x.ts",
      old_string: "a\nb",
      new_string: "a\nc",
    });
    expect(preview?.summary).toContain("Edit x.ts");
    expect(preview?.lines.some((l) => l.kind === "remove" && l.text === "b")).toBe(
      true,
    );
    expect(preview?.lines.some((l) => l.kind === "add" && l.text === "c")).toBe(
      true,
    );
  });

  it("previews execute commands", () => {
    const preview = buildRichDiffPreview("execute", {
      command: "pnpm test",
    });
    expect(preview?.summary).toContain("pnpm test");
  });
});
