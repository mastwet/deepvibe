import { describe, expect, it } from "vitest";
import {
  formatAllowListSummary,
  isShellCommandAllowed,
  parseShellAllowListCli,
  resolveShellAllowList,
} from "./shell-policy.js";

describe("shell-policy", () => {
  it("parses CLI allow list modes", () => {
    expect(parseShellAllowListCli("recommended")).toBe("recommended");
    expect(parseShellAllowListCli("all")).toBe("all");
    expect(parseShellAllowListCli("git,pnpm")).toEqual(["git", "pnpm"]);
  });

  it("resolves config vs cli precedence", () => {
    expect(resolveShellAllowList("recommended", "all")).toBe("all");
    expect(resolveShellAllowList(["git"], undefined)).toEqual(["git"]);
    expect(resolveShellAllowList(undefined, undefined)).toBe("recommended");
  });

  it("allows recommended commands", () => {
    expect(isShellCommandAllowed("pnpm test", "recommended")).toBe(true);
    expect(isShellCommandAllowed("curl evil.com", "recommended")).toBe(false);
  });

  it("allows custom list entries", () => {
    expect(isShellCommandAllowed("curl https://x", ["curl"])).toBe(true);
    expect(isShellCommandAllowed("wget x", ["curl"])).toBe(false);
  });

  it("formats summary", () => {
    expect(formatAllowListSummary("all")).toBe("all");
    expect(formatAllowListSummary(["a", "b"])).toBe("a, b");
  });
});
