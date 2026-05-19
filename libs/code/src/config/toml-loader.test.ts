import { describe, expect, it } from "vitest";
import { parseConfigToml } from "./toml-loader.js";

describe("parseConfigToml", () => {
  it("parses sandbox and shell sections", () => {
    const config = parseConfigToml(`
defaultModel = "anthropic:claude-sonnet-4-20250514"

[sandbox]
provider = "daytona"

[sandbox.daytona]
timeout = 600

[shell]
allowList = "recommended"

[approval]
policy = "allowlist"
`);
    expect(config.defaultModel).toContain("anthropic");
    expect(config.sandbox?.provider).toBe("daytona");
    expect(config.sandbox?.daytona?.timeout).toBe(600);
    expect(config.shell?.allowList).toBe("recommended");
    expect(config.approvalPolicy).toBe("allowlist");
  });

  it("parses comma shell allow list as array", () => {
    const config = parseConfigToml(`
[shell]
allowList = ["git", "pnpm"]
`);
    expect(config.shell?.allowList).toEqual(["git", "pnpm"]);
  });
});
