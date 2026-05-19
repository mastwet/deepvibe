import { cwd as processCwd } from "node:process";
import { AgentRuntime } from "../runtime/agent-runtime.js";
import {
  approvalPolicyFromConfig,
  loadConfig,
} from "../config/loader.js";
import type { RuntimeController } from "../runtime/controller.js";
import type { UIEvent } from "../runtime/events.js";
import type { SandboxProvider } from "../sandbox/types.js";
import type { ShellAllowList } from "../config/types.js";
import { resolveShellAllowList } from "../approvals/shell-policy.js";
import { EXIT_CODE_TIMEOUT } from "./options.js";

export { EXIT_CODE_TIMEOUT };

export interface HeadlessOptions {
  prompt: string;
  cwd?: string;
  allowTools?: string[];
  sessionId?: string;
  sessionStoragePath?: string;
  sandboxProvider?: SandboxProvider;
  shellAllowList?: ShellAllowList;
  model?: string;
  agentName?: string;
  quiet?: boolean;
  noStream?: boolean;
  /** Suppress all stdout (caller prints JSON). */
  json?: boolean;
  maxTurns?: number;
  timeoutSeconds?: number;
  skillName?: string;
  mcpConfigPath?: string;
  noMcp?: boolean;
  /** Inject a runtime for unit tests. */
  runtime?: RuntimeController;
}

type TerminalStatusEvent = Extract<UIEvent, { type: "runtime.status" }> & {
  status: "completed" | "failed" | "interrupted";
};

function isTerminalStatus(event: UIEvent): event is TerminalStatusEvent {
  return (
    event.type === "runtime.status" &&
    (event.status === "completed" ||
      event.status === "failed" ||
      event.status === "interrupted")
  );
}

interface OutputSink {
  onEvent(event: UIEvent): void;
  flushFinal(): void;
}

function createOutputSink(options: HeadlessOptions): OutputSink {
  const quiet = options.quiet ?? false;
  const noStream = options.noStream ?? false;
  const json = options.json ?? false;
  let quietBuffer = "";
  let streamBuffer = "";

  return {
    onEvent(event: UIEvent): void {
      if (json) return;
      if (event.type !== "assistant.delta" || !event.delta) return;

      if (quiet) {
        quietBuffer += event.delta;
        return;
      }
      if (noStream) {
        streamBuffer += event.delta;
        return;
      }
      process.stdout.write(event.delta);
    },
    flushFinal(): void {
      if (quiet) {
        if (quietBuffer) process.stdout.write(quietBuffer);
        return;
      }
      if (noStream && streamBuffer) {
        process.stdout.write(streamBuffer);
        streamBuffer = "";
      }
    },
  };
}

export async function runHeadless(
  options: HeadlessOptions,
): Promise<{ exitCode: number; events: UIEvent[] }> {
  const config = await loadConfig();
  const policy = approvalPolicyFromConfig(config, options.allowTools);
  const shellAllowList = resolveShellAllowList(
    config.shell?.allowList,
    options.shellAllowList,
  );
  const events: UIEvent[] = [];
  const output = createOutputSink(options);

  const runtime =
    options.runtime ??
    new AgentRuntime({
      cwd: options.cwd ?? processCwd(),
      sessionId: options.sessionId,
      agentName: options.agentName,
      model: options.model,
      approvalPolicy: policy,
      sessionStoragePath: options.sessionStoragePath,
      streamAssistant: false,
      skipMcpTrust: true,
      sandboxProvider: options.sandboxProvider,
      shellAllowList,
      skillName: options.skillName,
      mcpConfigPath: options.mcpConfigPath,
      noMcp: options.noMcp,
    });

  let turnCount = 0;
  let timedOut = false;
  let settled = false;

  const finish = async (
    resolve: (value: { exitCode: number; events: UIEvent[] }) => void,
    exitCode: number,
    unsub: () => void,
    clearTimeoutFn: () => void,
  ): Promise<void> => {
    if (settled) return;
    settled = true;
    clearTimeoutFn();
    output.flushFinal();
    unsub();
    await runtime.stop();
    resolve({ exitCode, events });
  };

  return new Promise((resolve) => {
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const clearRunTimeout = (): void => {
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle);
        timeoutHandle = undefined;
      }
    };

    const unsub = runtime.onEvent((event) => {
      events.push(event);
      output.onEvent(event);

      if (event.type === "approval.requested") {
        runtime.send({
          type: "approval.resolve",
          approvalId: event.approvalId,
          decision: "approve",
        });
      }

      if (
        options.maxTurns !== undefined &&
        event.type === "assistant.completed"
      ) {
        turnCount += 1;
        if (turnCount >= options.maxTurns) {
          runtime.send({ type: "user.interrupt" });
        }
      }

      if (event.type === "runtime.error" && !options.quiet && !options.json) {
        process.stderr.write(`\nError: ${event.message}\n`);
      }

      if (event.type === "user.question.requested") {
        runtime.send({
          type: "user.question.resolve",
          questionId: event.questionId,
          answer: "",
          cancelled: true,
        });
      }

      if (!isTerminalStatus(event)) return;

      if (timedOut) {
        void finish(resolve, EXIT_CODE_TIMEOUT, unsub, clearRunTimeout);
        return;
      }

      const exitCode =
        event.status === "completed"
          ? 0
          : event.status === "failed"
            ? 1
            : 1;
      void finish(resolve, exitCode, unsub, clearRunTimeout);
    });

    void (async () => {
      await runtime.start();

      if (options.timeoutSeconds !== undefined) {
        timeoutHandle = setTimeout(() => {
          timedOut = true;
          runtime.send({ type: "user.interrupt" });
        }, options.timeoutSeconds * 1000);
      }

      runtime.send({ type: "user.submit", content: options.prompt });
    })();
  });
}
