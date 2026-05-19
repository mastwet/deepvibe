import { describe, expect, it } from "vitest";
import { detectTerminalPlatform, isWindowsTerminal, multilineKeyHint } from "./platform.js";

describe("terminal platform", () => {
  it("detects a platform label", () => {
    expect(["windows", "macos", "linux", "wsl", "unknown"]).toContain(
      detectTerminalPlatform(),
    );
  });

  it("multiline hint differs on windows", () => {
    if (isWindowsTerminal()) {
      expect(multilineKeyHint()).toBe("Ctrl+Enter");
    } else {
      expect(multilineKeyHint()).toBe("Shift+Enter");
    }
  });
});
