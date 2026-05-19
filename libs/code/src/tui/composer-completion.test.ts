import { describe, expect, it } from "vitest";
import { applyComposerTabCompletion } from "./composer-completion.js";

describe("applyComposerTabCompletion", () => {
  it("completes slash commands", () => {
    expect(applyComposerTabCompletion("/hel")).toBe("/help");
    expect(applyComposerTabCompletion("/mod")).toBe("/model");
  });

  it("completes skill names after /skill", () => {
    expect(
      applyComposerTabCompletion("/skill reac", {
        skillNames: ["react", "readme"],
      }),
    ).toBe("/skill react");
  });

  it("completes model ids", () => {
    expect(applyComposerTabCompletion("openai:gpt-5")).toBe(
      "openai:gpt-5.4",
    );
  });
});
