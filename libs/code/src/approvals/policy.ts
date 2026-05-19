/** Tools that require interactive approval by default. */
export const DEFAULT_APPROVAL_TOOLS = new Set([
  "write_file",
  "edit_file",
  "execute",
  "task",
  "web_search",
  "fetch_url",
]);

export type ApprovalPolicyMode = "interactive" | "allowlist" | "deny";

export interface ApprovalPolicy {
  mode: ApprovalPolicyMode;
  /** Tool names always allowed without prompt (allowlist mode). */
  allowTools: Set<string>;
}

export function createApprovalPolicy(options: {
  mode?: ApprovalPolicyMode;
  allowTools?: string[];
}): ApprovalPolicy {
  return {
    mode: options.mode ?? "interactive",
    allowTools: new Set(options.allowTools ?? []),
  };
}

export function needsApproval(
  policy: ApprovalPolicy,
  toolName: string,
): boolean {
  if (policy.mode === "deny") return true;
  if (policy.allowTools.has(toolName)) return false;
  if (policy.mode === "allowlist") return !policy.allowTools.has(toolName);
  return DEFAULT_APPROVAL_TOOLS.has(toolName);
}
