import { randomUUID } from "node:crypto";
import { cwd as processCwd } from "node:process";
import { Command } from "@langchain/langgraph";
import type { SqliteSaver } from "@langchain/langgraph-checkpoint-sqlite";
import { HumanMessage } from "langchain";
import { createCodeAgent, type CodeAgent } from "../agent/create-code-agent.js";
import { resolveChatModel, resolveModelId } from "../model/resolve.js";
import type { ApprovalDecision, UIEvent, UserCommand } from "./events.js";
import { EventBus, type RuntimeController } from "./controller.js";
import { ApprovalEngine } from "../approvals/engine.js";
import {
  QuestionEngine,
  parseAskUserArgs,
} from "../user-questions/engine.js";
import {
  describeToolCall,
  riskLevelForTool,
} from "../approvals/descriptions.js";
import { buildRichDiffPreview } from "../approvals/diff-preview.js";
import {
  createApprovalPolicy,
  DEFAULT_APPROVAL_TOOLS,
} from "../approvals/policy.js";
import type { ApprovalPolicy } from "../approvals/policy.js";
import { DEFAULT_SESSIONS_DIR } from "../sessions/store.js";
import { createSessionStore } from "../sessions/factory.js";
import type { ISessionStore } from "../sessions/store-types.js";
import { createSqliteCheckpointer } from "./checkpointer.js";
import { defaultCheckpointDatabasePath } from "../config/paths.js";
import { TranscriptStore } from "../sessions/transcript.js";
import { discoverMemoryPaths } from "../context/discover.js";
import { discoverSkillPaths } from "../context/skills.js";
import { loadMcpConfig, fingerprintMcpConfig } from "../config/mcp.js";
import {
  loadMcpTrust,
  trustFingerprint,
} from "../config/mcp-trust.js";
import { loadConfig } from "../config/loader.js";
import { streamAgentTurn, extractHitlRequest } from "./agent-turn.js";
import { McpTrustGate } from "./mcp-trust-gate.js";
import { loadMcpTools } from "../tools/mcp-client.js";
import { BUILTIN_WEB_TOOLS } from "../tools/builtin-web-tools.js";
import type { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { createSandboxBackend } from "../sandbox/factory.js";
import type { SandboxHandle, SandboxProvider } from "../sandbox/types.js";
import type { ShellAllowList } from "../config/types.js";
import {
  isShellCommandAllowed,
  shellPolicyRejectReason,
} from "../approvals/shell-policy.js";
import { detectGitBranch } from "../terminal/git.js";
import { DEFAULT_AGENT_NAME } from "../agents/constants.js";
import { mergeAgentSystemPrompt } from "../agents/prompt.js";
import { resolveAgentName } from "../agents/resolve.js";
import { ensureAgentDir } from "../agents/store.js";
import {
  getLangSmithConfig,
  buildLangSmithCallbacks,
  buildTraceUrl,
} from "../observability/langsmith.js";

/** Default agent profile stored on session metadata (`SessionRecord.agent`). */
export const DEFAULT_SESSION_AGENT = DEFAULT_AGENT_NAME;

export interface AgentRuntimeOptions {
  cwd?: string;
  sessionId?: string;
  /** User agent profile name (`~/.deepvibe/agents/<name>/`). */
  agentName?: string;
  model?: string;
  approvalPolicy?: ApprovalPolicy;
  sessionStoragePath?: string;
  checkpointDatabasePath?: string;
  streamAssistant?: boolean;
  skipMcpTrust?: boolean;
  sandboxProvider?: SandboxProvider;
  shellAllowList?: ShellAllowList;
  /** Validates the skill exists; skill dirs are loaded via `discoverSkillPaths`. */
  skillName?: string;
  /** Overrides config `mcpConfigPath` when set (unless `noMcp`). */
  mcpConfigPath?: string;
  /** Skip MCP trust gate and tool loading (`--no-mcp`). */
  noMcp?: boolean;
}

function buildInterruptOn(
  policy: ApprovalPolicy,
  extraToolNames: string[] = [],
): Record<string, boolean> {
  const interruptOn: Record<string, boolean> = {};
  const allTools = [...DEFAULT_APPROVAL_TOOLS, ...extraToolNames];

  for (const tool of allTools) {
    interruptOn[tool] =
      policy.mode === "interactive"
        ? !policy.allowTools.has(tool)
        : policy.mode === "allowlist"
          ? !policy.allowTools.has(tool)
          : true;
  }
  interruptOn["ask_user"] = true;
  return interruptOn;
}

export class AgentRuntime implements RuntimeController {
  private readonly bus = new EventBus();
  private readonly workingDir: string;
  private readonly approvalEngine: ApprovalEngine;
  private readonly questionEngine = new QuestionEngine();
  private readonly mcpTrustGate = new McpTrustGate();
  private sessions!: ISessionStore;
  private sessionsDir: string;
  private readonly sessionsReady: Promise<void>;
  private checkpointer?: SqliteSaver;
  private readonly checkpointerReady: Promise<void>;
  private readonly skipMcpTrust: boolean;
  private transcript?: TranscriptStore;
  private threadId: string;
  private sessionId: string;
  private agentProfileName: string | undefined;
  private agent: CodeAgent | undefined;
  private mcpClient: MultiServerMCPClient | undefined;
  private sandbox?: SandboxHandle;
  private running = false;
  private interrupted = false;
  private runGeneration = 0;
  private langsmithCallbacks: object[] = [];
  private langsmithEnabled = false;

  constructor(private readonly options: AgentRuntimeOptions = {}) {
    this.workingDir = options.cwd ?? processCwd();
    this.sessionsDir =
      options.sessionStoragePath ?? DEFAULT_SESSIONS_DIR;
    this.approvalEngine = new ApprovalEngine(
      options.approvalPolicy ?? createApprovalPolicy({ mode: "interactive" }),
    );
    this.sessionsReady = this.initSessions();
    this.checkpointerReady = this.initCheckpointer();
    this.threadId = options.sessionId ?? randomUUID();
    this.sessionId = options.sessionId ?? randomUUID();
    this.skipMcpTrust = options.skipMcpTrust ?? false;
  }

  private async initSessions(): Promise<void> {
    const config = await loadConfig();
    this.sessions = await createSessionStore(config);
    this.sessionsDir = this.sessions.transcriptDir;
  }

  private async initCheckpointer(): Promise<void> {
    const config = await loadConfig();
    const path =
      this.options.checkpointDatabasePath ??
      config.checkpointDatabasePath ??
      (await defaultCheckpointDatabasePath());
    this.checkpointer = await createSqliteCheckpointer(path);
  }

  onEvent(listener: (event: UIEvent) => void): () => void {
    return this.bus.subscribe(listener);
  }

  private async emitPersist(event: UIEvent): Promise<void> {
    this.bus.emit(event);
    await this.transcript?.append(event);
  }

  private resolvedMcpPath(appConfigMcpPath: string | undefined): string | undefined {
    if (this.options.noMcp) return undefined;
    return this.options.mcpConfigPath ?? appConfigMcpPath;
  }

  private async ensureMcpTrust(
    mcpPath: string | undefined,
  ): Promise<void> {
    if (this.skipMcpTrust || this.options.noMcp) return;

    const mcp = await loadMcpConfig(mcpPath);
    if (!mcp || Object.keys(mcp.mcpServers).length === 0) return;

    const fingerprint = fingerprintMcpConfig(mcp);
    const trusted = await loadMcpTrust();
    if (trusted.has(fingerprint)) return;

    const trustId = randomUUID();
    await this.emitPersist({
      type: "mcp.trust.requested",
      trustId,
      fingerprint,
      serverNames: Object.keys(mcp.mcpServers),
      configPath: mcpPath,
    });

    const ok = await this.mcpTrustGate.request(trustId);
    await this.emitPersist({
      type: "mcp.trust.resolved",
      trustId,
      trusted: ok,
    });

    if (ok) {
      await trustFingerprint(fingerprint);
    } else {
      throw new Error("MCP configuration not trusted");
    }
  }

  private async ensureAgent(): Promise<CodeAgent> {
    if (this.agent) return this.agent;

    await this.sessionsReady;
    await this.checkpointerReady;

    const appConfig = await loadConfig();
    const mcpPath = this.resolvedMcpPath(appConfig.mcpConfigPath);
    await this.ensureMcpTrust(mcpPath);

    const profileName = await this.activeAgentProfileName();
    await ensureAgentDir(profileName);

    if (this.options.skillName) {
      const { assertSkillExists } = await import("../skills/list.js");
      await assertSkillExists(this.workingDir, this.options.skillName);
    }

    const memory = await discoverMemoryPaths(this.workingDir, profileName);
    const skills = await discoverSkillPaths(this.workingDir, profileName);
    const mcp = this.options.noMcp ? null : await loadMcpConfig(mcpPath);
    const policy = this.approvalEngine.getPolicy();

    const memoryHint =
      memory.length > 0
        ? `\nLoaded project memory from: ${memory.join(", ")}`
        : "";
    const skillsHint =
      skills.length > 0 ? `\nSkill paths: ${skills.join(", ")}` : "";
    let mcpTools: Awaited<ReturnType<typeof loadMcpTools>> = null;
    if (mcp) {
      try {
        mcpTools = await loadMcpTools(mcp);
        this.mcpClient = mcpTools?.client;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await this.emitPersist({
          type: "runtime.error",
          message: `MCP load failed: ${message}`,
          recoverable: true,
        });
      }
    }

    const mcpHint = mcp
      ? `\nMCP fingerprint: ${fingerprintMcpConfig(mcp)}`
      : "";
    const mcpToolsHint = mcpTools
      ? `\nMCP tools (${mcpTools.toolNames.length}): ${mcpTools.toolNames.slice(0, 8).join(", ")}${mcpTools.toolNames.length > 8 ? "…" : ""}`
      : "";

    if (mcpTools) {
      await this.emitPersist({
        type: "runtime.status",
        status: "idle",
        detail: `MCP: ${mcpTools.toolNames.length} tools`,
      });
    }

    this.sandbox = await createSandboxBackend(
      this.workingDir,
      appConfig.sandbox,
      this.options.sandboxProvider,
    );

    const sandboxHint = `\nExecution backend: ${this.sandbox.label}`;

    const modelId = resolveModelId(this.options.model, appConfig);

    // Initialize LangSmith tracing (degrades silently when key absent).
    this.langsmithCallbacks = await buildLangSmithCallbacks();
    this.langsmithEnabled = this.langsmithCallbacks.length > 0;

    const basePrompt = `You are deepvibe, a coding assistant working in ${this.workingDir}. Be concise. Read files before editing. Verify your work.${memoryHint}${skillsHint}${mcpHint}${mcpToolsHint}${sandboxHint}`;
    const systemPrompt = await mergeAgentSystemPrompt(basePrompt, profileName);

    this.agent = createCodeAgent({
      appConfig,
      resolvedModelId: modelId,
      model: resolveChatModel(this.options.model, appConfig),
      systemPrompt,
      backend: this.sandbox.backend as never,
      checkpointer: this.checkpointer!,
      interruptOn: buildInterruptOn(policy, mcpTools?.toolNames ?? []),
      memory: memory.length > 0 ? memory : undefined,
      skills: skills.length > 0 ? skills : undefined,
      tools: [...BUILTIN_WEB_TOOLS, ...(mcpTools?.tools ?? [])],
    });
    return this.agent;
  }

  private async activeAgentProfileName(): Promise<string> {
    if (this.agentProfileName) return this.agentProfileName;
    this.agentProfileName = await resolveAgentName({
      cliAgent: this.options.agentName,
    });
    return this.agentProfileName;
  }

  getActiveAgentName(): string | undefined {
    return this.agentProfileName;
  }

  async start(): Promise<void> {
    await this.sessionsReady;
    const appConfig = await loadConfig();
    const defaultModelId = resolveModelId(this.options.model, appConfig);

    const existing = this.options.sessionId
      ? await this.sessions.get(this.options.sessionId)
      : await this.sessions.latest();

    this.agentProfileName = await resolveAgentName({
      cliAgent: this.options.agentName,
      sessionAgent: existing?.agent,
      preferSessionAgent: Boolean(existing),
    });
    const profileName = this.agentProfileName;

    if (existing) {
      this.sessionId = existing.sessionId;
      this.threadId = existing.sessionId;
      this.transcript = new TranscriptStore(
        this.sessionId,
        this.sessionsDir,
      );
      await this.emitPersist({
        type: "session.resumed",
        sessionId: this.sessionId,
        cwd: existing.cwd,
        model: existing.model ?? this.options.model,
        agent: this.agentProfileName ?? profileName,
      });
      await this.replayTranscript();
    } else {
      const gitBranch = await detectGitBranch(this.workingDir);
      const created = await this.sessions.create(this.workingDir, {
        model: defaultModelId,
        agent: profileName,
        gitBranch,
      });
      this.sessionId = created.sessionId;
      this.threadId = created.sessionId;
      this.transcript = new TranscriptStore(
        this.sessionId,
        this.sessionsDir,
      );
      await this.emitPersist({
        type: "session.started",
        sessionId: this.sessionId,
        cwd: this.workingDir,
        model: defaultModelId,
        agent: profileName,
      });
    }

    await this.ensureAgent();
    await this.emitPersist({ type: "runtime.status", status: "idle" });
  }

  private async replayTranscript(): Promise<void> {
    if (!this.transcript) return;
    const events = await this.transcript.readAll();
    for (const event of events) {
      if (
        event.type === "session.started" ||
        event.type === "session.resumed"
      ) {
        continue;
      }
      this.bus.emit(event);
    }
  }

  async stop(): Promise<void> {
    this.interrupted = true;
    this.running = false;
    await this.mcpClient?.close();
    this.mcpClient = undefined;
    await this.sandbox?.close();
    this.sandbox = undefined;
    await this.emitPersist({ type: "runtime.status", status: "interrupted" });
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
        this.handleApprovalResolve(command.approvalId, command.decision);
        break;
      case "user.question.resolve":
        this.handleQuestionResolve(
          command.questionId,
          command.answer,
          command.cancelled,
        );
        break;
      case "mcp.trust.resolve":
        this.mcpTrustGate.resolve(command.trustId, command.trusted);
        break;
      case "session.quit":
        void this.stop();
        break;
    }
  }

  private handleApprovalResolve(
    approvalId: string,
    decision: ApprovalDecision,
  ): void {
    this.approvalEngine.resolve(approvalId, decision);
    void this.emitPersist({
      type: "approval.resolved",
      approvalId,
      decision,
    });
  }

  private handleQuestionResolve(
    questionId: string,
    answer: string,
    cancelled?: boolean,
  ): void {
    this.questionEngine.resolve(questionId, answer, cancelled ?? false);
    void this.emitPersist({
      type: "user.question.resolved",
      questionId,
      answer,
      cancelled,
    });
  }

  private async handleInterrupt(): Promise<void> {
    if (!this.running) return;
    this.interrupted = true;
    this.runGeneration += 1;
    this.running = false;
    await this.emitPersist({ type: "runtime.status", status: "interrupted" });
  }

  private shouldStop(generation: number): boolean {
    return generation !== this.runGeneration || this.interrupted;
  }

  private async handleSubmit(content: string): Promise<void> {
    const trimmed = content.trim();
    if (!trimmed || this.running) return;

    await this.sessionsReady;

    this.interrupted = false;
    this.running = true;
    const generation = ++this.runGeneration;

    try {
      await this.emitPersist({ type: "runtime.status", status: "loading" });
      const agent = await this.ensureAgent();
      const config = {
        configurable: { thread_id: this.threadId },
        ...(this.langsmithCallbacks.length > 0
          ? { callbacks: this.langsmithCallbacks }
          : {}),
      };

      await this.emitPersist({
        type: "user.message",
        messageId: randomUUID(),
        content: trimmed,
      });
      void this.sessions.setTitle(this.sessionId, trimmed);
      await this.emitPersist({ type: "runtime.status", status: "running" });

      let input: { messages: HumanMessage[] } | Command = {
        messages: [new HumanMessage(trimmed)],
      };

      const appConfig = await loadConfig();
      const modelId = resolveModelId(this.options.model, appConfig);

      while (true) {
        if (this.shouldStop(generation)) return;

        await streamAgentTurn(
          agent,
          input,
          config,
          () => this.shouldStop(generation),
          (event) => this.emitPersist(event),
          {
            modelId,
            modelPricing: appConfig.modelPricing,
          },
        );

        if (this.shouldStop(generation)) return;

        const interrupt = await extractHitlRequest(agent, config);
        if (!interrupt?.actionRequests?.length) break;

        const decisions: Array<{ type: "approve" | "reject" }> = [];
        const shellAllowList =
          this.options.shellAllowList ?? "recommended";
        for (const action of interrupt.actionRequests) {
          const approvalId = randomUUID();
          const toolCallId = randomUUID();
          const richDiff = buildRichDiffPreview(action.name, action.args);

          if (action.name === "ask_user") {
            const { question, options } = parseAskUserArgs(action.args);
            const questionId = randomUUID();
            await this.emitPersist({
              type: "tool.started",
              toolCallId,
              name: action.name,
              args: action.args,
              description: question,
            });
            await this.emitPersist({
              type: "user.question.requested",
              questionId,
              toolCallId,
              question,
              options,
            });
            const { answer, cancelled } = await this.questionEngine.request({
              questionId,
              toolCallId,
              question,
              options,
            });
            await this.emitPersist({
              type: "user.question.resolved",
              questionId,
              answer,
              cancelled,
            });
            if (cancelled) {
              decisions.push({ type: "reject" });
              await this.emitPersist({
                type: "tool.failed",
                toolCallId,
                error: "Question cancelled",
              });
            } else {
              decisions.push({ type: "approve" });
              await this.emitPersist({
                type: "tool.completed",
                toolCallId,
                output: answer,
              });
            }
            continue;
          }

          if (action.name === "execute") {
            const record =
              action.args && typeof action.args === "object"
                ? (action.args as Record<string, unknown>)
                : {};
            const command = String(record.command ?? record.cmd ?? "");
            if (
              command &&
              !isShellCommandAllowed(command, shellAllowList)
            ) {
              await this.emitPersist({
                type: "tool.started",
                toolCallId,
                name: action.name,
                args: action.args,
                description: describeToolCall(action.name, action.args),
              });
              await this.emitPersist({
                type: "tool.failed",
                toolCallId,
                error: shellPolicyRejectReason(command, shellAllowList),
              });
              decisions.push({ type: "reject" });
              continue;
            }
          }

          await this.emitPersist({
            type: "tool.started",
            toolCallId,
            name: action.name,
            args: action.args,
            description:
              action.description ??
              describeToolCall(action.name, action.args),
          });
          await this.emitPersist({
            type: "approval.requested",
            approvalId,
            toolCallId,
            toolName: action.name,
            args: action.args,
            description:
              action.description ??
              describeToolCall(action.name, action.args),
            riskLevel: riskLevelForTool(action.name),
            diffPreview: richDiff?.raw,
            diffSummary: richDiff?.summary,
            diffLines: richDiff?.lines,
            cwd: this.workingDir,
          });

          const decision = await this.approvalEngine.request({
            approvalId,
            toolCallId,
            toolName: action.name,
            args: action.args,
          });

          await this.emitPersist({
            type: "approval.resolved",
            approvalId,
            decision,
          });

          if (decision === "reject") {
            decisions.push({ type: "reject" });
            await this.emitPersist({
              type: "tool.failed",
              toolCallId,
              error: "Rejected by user",
            });
          } else {
            decisions.push({ type: "approve" });
            await this.emitPersist({
              type: "tool.completed",
              toolCallId,
              output: "Approved",
            });
          }
        }

        input = new Command({ resume: { decisions } });
      }

      await this.sessions.touch(this.sessionId);
      const lsCfg = getLangSmithConfig();
      const traceUrl = lsCfg.enabled
        ? buildTraceUrl(this.threadId)
        : undefined;
      await this.emitPersist({
        type: "runtime.status",
        status: "completed",
        ...(traceUrl ? { traceUrl } : {}),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.emitPersist({
        type: "runtime.error",
        message,
        recoverable: true,
      });
    } finally {
      this.running = false;
    }
  }
}
