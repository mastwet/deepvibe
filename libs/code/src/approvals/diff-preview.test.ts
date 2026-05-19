import { describe, expect, it } from "vitest";
import { buildDiffPreview } from "./diff-preview.js";

describe("buildDiffPreview", () => {
  it("formats write_file as unified diff", () => {
    const preview = buildDiffPreview("write_file", {
      path: "a.txt",
      content: "line1\nline2",
    });
    expect(preview).toContain("+++ b/a.txt");
    expect(preview).toContain("+line1");
  });

  it("formats edit_file", () => {
    const preview = buildDiffPreview("edit_file", {
      path: "b.ts",
      old_string: "foo",
      new_string: "bar",
    });
    expect(preview).toContain("-foo");
    expect(preview).toContain("+bar");
  });
});
