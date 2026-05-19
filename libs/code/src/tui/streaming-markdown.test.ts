import { describe, expect, it } from "vitest";
import { findStableBoundary } from "./components/StreamingMarkdown.js";

describe("findStableBoundary", () => {
  it("splits at paragraph outside fences", () => {
    const text = "Hello\n\nWorld";
    expect(findStableBoundary(text)).toBe(7);
  });

  it("does not split inside code fence", () => {
    const text = "```\nline\n\nstill inside";
    expect(findStableBoundary(text)).toBe(-1);
  });
});
