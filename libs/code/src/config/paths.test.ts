import { describe, expect, it } from "vitest";
import {
  LEGACY_CONFIG_DIR,
  PREFERRED_CONFIG_DIR,
  resolveConfigDir,
} from "./paths.js";

describe("config paths", () => {
  it("exports preferred and legacy dirs", () => {
    expect(PREFERRED_CONFIG_DIR).toContain(".deepvibe");
    expect(LEGACY_CONFIG_DIR).toContain(".deepagents-js");
  });

  it("resolveConfigDir returns a home path", async () => {
    const dir = await resolveConfigDir();
    expect(dir.length).toBeGreaterThan(0);
  });
});
