import { cwd } from "node:process";
import { randomUUID } from "node:crypto";
import type { ApprovalDecision, UIEvent } from "./events.js";
import { EventBus, type RuntimeController } from "./controller.js";
import type { UserCommand } from "./events.js";

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export interface DemoRuntimeOptions {
  cwd?: string;
  tickMs?: number;
}

export class DemoRuntime implements RuntimeController {
  private readonly bus = new EventBus();
  private readonly workingDir: string;
  private readonly tickMs: number;
  private sessionId = randomUUID();
  private running = false;
  private interrupted = false;
  private pendingApprovalId?: string;
  private approvalResolver?: (decision: ApprovalDecision) => void;
  private runGeneration = 0;

  constructor(options: DemoRuntimeOptions = {}) {
    this.workingDir = options.cwd ?? cwd();
    this.tickMs = options.tickMs ?? 40;
  }

  onEvent(listener: (event: UIEvent) => void): () => void {
    return this.bus.subscribe(listener);
  }

  private emit(event: UIEvent): void {
    if (this.interrupted && event.type !== "runtime.status") {
      return;
    }
    this.bus.emit(event);
  }

  async start(): Promise<void> {
    this.emit({
      type: "session.started",
      sessionId: this.sessionId,
      cwd: this.workingDir,
      model: "demo-model",
    });
    this.emit({ type: "runtime.status", status: "idle" });
  }

  async stop(): Promise<void> {
    this.interrupted = true;
    this.running = false;
    this.emit({ type: "runtime.status", status: "interrupted" });
  }

  send(command: UserCommand): void {
    switch (command.type) {
      case "user.submit":
        void this.handleSubmit(command.content);
        break;
      case "user.interrupt":
        void this.handleInterrupt();
        break;
      case "approval.resolve":
        this.resolveApproval(command.approvalId, command.decision);
        break;
      case "session.quit":
        void this.stop();
        break;
    }
  }

  private resolveApproval(
    approvalId: string,
    decision: ApprovalDecision,
  ): void {
    if (this.pendingApprovalId !== approvalId) return;
    this.emit({
      type: "approval.resolved",
      approvalId,
      decision,
    });
    this.pendingApprovalId = undefined;
    this.approvalResolver?.(decision);
    this.approvalResolver = undefined;
  }

  private async handleInterrupt(): Promise<void> {
    if (!this.running) return;
    this.interrupted = true;
    this.runGeneration += 1;
    this.running = false;
    this.emit({ type: "runtime.status", status: "interrupted" });
  }

  private async handleSubmit(content: string): Promise<void> {
    const trimmed = content.trim();
    if (!trimmed || this.running) return;

    this.interrupted = false;
    this.running = true;
    const generation = ++this.runGeneration;
    const userId = randomUUID();
    const assistantId = randomUUID();
    const toolId = randomUUID();
    const approvalId = randomUUID();

    this.emit({ type: "runtime.status", status: "loading" });
    await sleep(200);
    if (generation !== this.runGeneration) return;

    this.emit({
      type: "user.message",
      messageId: userId,
      content: trimmed,
    });
    this.emit({ type: "runtime.status", status: "running" });

    const assistantText =
      "I'll inspect the workspace and prepare a small change. This is **demo mode** — no API keys required.";

    for (const char of assistantText) {
      if (generation !== this.runGeneration || this.interrupted) return;
      this.emit({
        type: "assistant.delta",
        messageId: assistantId,
        delta: char,
      });
      await sleep(this.tickMs);
    }

    if (generation !== this.runGeneration || this.interrupted) return;

    this.emit({
      type: "assistant.completed",
      messageId: assistantId,
    });

    this.emit({
      type: "tool.started",
      toolCallId: toolId,
      name: "read_file",
      args: { path: "README.md" },
      description: "Read README.md",
    });

    const toolOutput = "deepvibe — demo runtime\n";
    for (const char of toolOutput) {
      if (generation !== this.runGeneration || this.interrupted) return;
      this.emit({
        type: "tool.delta",
        toolCallId: toolId,
        delta: char,
      });
      await sleep(this.tickMs * 2);
    }

    if (generation !== this.runGeneration || this.interrupted) return;

    this.emit({
      type: "tool.completed",
      toolCallId: toolId,
      output: toolOutput,
    });

    this.pendingApprovalId = approvalId;
    this.emit({
      type: "approval.requested",
      approvalId,
      toolCallId: toolId,
      toolName: "write_file",
      args: { path: "notes.txt", content: "demo" },
      description: "Write notes.txt with demo content",
      riskLevel: "medium",
      diffPreview: "+ demo\n",
      cwd: this.workingDir,
    });

    const decision = await this.waitForApproval(approvalId, generation);
    if (generation !== this.runGeneration || this.interrupted) return;

    if (decision === "reject") {
      this.emit({
        type: "runtime.status",
        status: "completed",
        detail: "Run completed (write rejected)",
      });
      this.running = false;
      return;
    }

    const followUp =
      decision === "always"
        ? "Write approved (always-allow policy recorded for demo)."
        : "Write approved. Demo run finished successfully.";

    const followId = randomUUID();
    for (const char of followUp) {
      if (generation !== this.runGeneration || this.interrupted) return;
      this.emit({
        type: "assistant.delta",
        messageId: followId,
        delta: char,
      });
      await sleep(this.tickMs);
    }

    if (generation !== this.runGeneration || this.interrupted) return;

    this.emit({
      type: "assistant.completed",
      messageId: followId,
    });
    this.emit({ type: "runtime.status", status: "completed" });
    this.running = false;
  }

  private waitForApproval(
    approvalId: string,
    generation: number,
  ): Promise<ApprovalDecision> {
    return new Promise((resolve) => {
      this.approvalResolver = (decision) => {
        if (generation === this.runGeneration) {
          resolve(decision);
        }
      };
      void approvalId;
    });
  }
}
