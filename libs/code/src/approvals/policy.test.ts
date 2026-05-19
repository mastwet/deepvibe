import { describe, expect, it } from "vitest";
import { createApprovalPolicy, needsApproval } from "./policy.js";

describe("approval policy", () => {
  it("interactive mode requires approval for write tools", () => {
    const policy = createApprovalPolicy({ mode: "interactive" });
    expect(needsApproval(policy, "write_file")).toBe(true);
    expect(needsApproval(policy, "read_file")).toBe(false);
  });

  it("allowlist mode only allows listed tools", () => {
    const policy = createApprovalPolicy({
      mode: "allowlist",
      allowTools: ["read_file"],
    });
    expect(needsApproval(policy, "read_file")).toBe(false);
    expect(needsApproval(policy, "write_file")).toBe(true);
  });

  it("interactive mode requires approval for web tools", () => {
    const policy = createApprovalPolicy({ mode: "interactive" });
    expect(needsApproval(policy, "web_search")).toBe(true);
    expect(needsApproval(policy, "fetch_url")).toBe(true);
  });

  it("allowlist can skip approval for web_search", () => {
    const policy = createApprovalPolicy({
      mode: "interactive",
      allowTools: ["web_search"],
    });
    expect(needsApproval(policy, "web_search")).toBe(false);
    expect(needsApproval(policy, "fetch_url")).toBe(true);
  });
});
