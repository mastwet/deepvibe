import type { ApprovalDecision } from "../runtime/events.js";
import {
  createApprovalPolicy,
  needsApproval,
  type ApprovalPolicy,
} from "./policy.js";

export interface PendingApproval {
  approvalId: string;
  toolCallId: string;
  toolName: string;
  args: unknown;
}

type Resolver = (decision: ApprovalDecision) => void;

export class ApprovalEngine {
  private policy: ApprovalPolicy;
  private alwaysAllowed = new Set<string>();
  private pending?: PendingApproval;
  private resolver?: Resolver;

  constructor(policy?: ApprovalPolicy) {
    this.policy = policy ?? createApprovalPolicy({ mode: "interactive" });
  }

  setPolicy(policy: ApprovalPolicy): void {
    this.policy = policy;
  }

  getPolicy(): ApprovalPolicy {
    return this.policy;
  }

  shouldPrompt(toolName: string): boolean {
    if (this.alwaysAllowed.has(toolName)) return false;
    return needsApproval(this.policy, toolName);
  }

  async request(
    approval: PendingApproval,
  ): Promise<ApprovalDecision> {
    if (!this.shouldPrompt(approval.toolName)) {
      return "approve";
    }

    return new Promise((resolve) => {
      this.pending = approval;
      this.resolver = resolve;
    });
  }

  resolve(approvalId: string, decision: ApprovalDecision): boolean {
    if (!this.pending || this.pending.approvalId !== approvalId) {
      return false;
    }
    if (decision === "always") {
      this.alwaysAllowed.add(this.pending.toolName);
      this.resolver?.("approve");
    } else {
      this.resolver?.(decision);
    }
    this.pending = undefined;
    this.resolver = undefined;
    return true;
  }

  getPending(): PendingApproval | undefined {
    return this.pending;
  }
}
