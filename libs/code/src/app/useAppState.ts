import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { randomUUID } from "node:crypto";
import type { RuntimeController } from "../runtime/controller.js";
import type { UIEvent, UserCommand } from "../runtime/events.js";
import {
  initialUIState,
  reduceUIState,
  setCommandPaletteOpen,
  setModel,
  setModelPickerOpen,
  setAgentPickerOpen,
  setActiveAgent,
  setSessionPickerOpen,
  toggleToolExpanded,
  type UIState,
} from "../runtime/reducer.js";
import { detectGitBranch } from "../terminal/git.js";
import {
  formatSessionsList,
  formatSessionInfo,
  parseSlashCommand,
} from "../tui/slash-commands.js";
import { loadSkillContent, listSkills } from "../skills/list.js";
import { formatSkillActivationMessage } from "../skills/parse.js";
import { notifyTerminal } from "../terminal/notify.js";

export interface SessionActions {
  canSwitchSessions: boolean;
  switchSession?: (sessionId?: string) => Promise<string | undefined>;
  newSession?: () => Promise<string | undefined>;
  switchAgent?: (agentName: string) => Promise<string | undefined>;
  /** Remount runtime with a different model (agent mode only). */
  switchModel?: (modelId: string) => Promise<string | undefined>;
}

type LocalAction =
  | { type: "event"; event: UIEvent }
  | { type: "composer.set"; value: string }
  | { type: "tool.toggle"; toolCallId: string }
  | { type: "palette.toggle"; open?: boolean }
  | { type: "session-picker.toggle"; open?: boolean }
  | { type: "model-picker.toggle"; open?: boolean }
  | { type: "agent-picker.toggle"; open?: boolean }
  | { type: "mcp-viewer.toggle"; open?: boolean }
  | { type: "model.set"; model: string }
  | { type: "agent.set"; agent: string }
  | { type: "tool.select"; toolCallId?: string }
  | { type: "git.branch"; branch: string }
  | { type: "system.message"; content: string }
  | { type: "clear.transcript" };

type AppLocalState = UIState & {
  composer: string;
  selectedToolId?: string;
  showMcpViewer: boolean;
};

function localReducer(state: AppLocalState, action: LocalAction): AppLocalState {
  switch (action.type) {
    case "event":
      return { ...state, ...reduceUIState(state, action.event) };
    case "composer.set":
      return { ...state, composer: action.value };
    case "tool.toggle":
      return {
        ...state,
        ...toggleToolExpanded(state, action.toolCallId),
        selectedToolId: action.toolCallId,
      };
    case "palette.toggle":
      return {
        ...state,
        ...setCommandPaletteOpen(state, action.open ?? !state.showCommandPalette),
      };
    case "session-picker.toggle":
      return {
        ...state,
        ...setSessionPickerOpen(
          state,
          action.open ?? !state.showSessionPicker,
        ),
      };
    case "model-picker.toggle":
      return {
        ...state,
        ...setModelPickerOpen(state, action.open ?? !state.showModelPicker),
      };
    case "agent-picker.toggle":
      return {
        ...state,
        ...setAgentPickerOpen(state, action.open ?? !state.showAgentPicker),
      };
    case "mcp-viewer.toggle": {
      const open = action.open ?? !state.showMcpViewer;
      return {
        ...state,
        showMcpViewer: open,
        ...(open
          ? {
              showCommandPalette: false,
              showSessionPicker: false,
              showModelPicker: false,
              showAgentPicker: false,
            }
          : {}),
      };
    }
    case "model.set":
      return { ...state, ...setModel(state, action.model) };
    case "agent.set":
      return { ...state, ...setActiveAgent(state, action.agent) };
    case "tool.select":
      return { ...state, selectedToolId: action.toolCallId };
    case "git.branch":
      return { ...state, gitBranch: action.branch };
    case "system.message":
      return {
        ...state,
        messages: [
          ...state.messages,
          {
            id: randomUUID(),
            role: "assistant",
            content: action.content,
            streaming: false,
          },
        ],
      };
    case "clear.transcript":
      return {
        ...state,
        messages: [],
        toolCalls: {},
        selectedToolId: undefined,
        runtimeError: undefined,
        pendingApproval: undefined,
      };
    default:
      return state;
  }
}

export interface AppStateOptions {
  /** First user turn when started with `--skill` (agent mode). */
  skillLaunchMessage?: string;
  /** Called when /theme or Ctrl+T is triggered (owned by App.tsx). */
  onToggleTheme?: () => void;
}

function isAuthError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("api key") ||
    lower.includes("apikey") ||
    lower.includes("unauthorized") ||
    lower.includes("authentication") ||
    lower.includes("401")
  );
}

export function useAppState(
  runtime: RuntimeController,
  cwd: string,
  sessionActions?: SessionActions,
  options: AppStateOptions = {},
) {
  const [state, dispatch] = useReducer(localReducer, undefined, () => ({
    ...initialUIState(cwd),
    composer: "",
    gitBranch: undefined as string | undefined,
    selectedToolId: undefined,
    showMcpViewer: false,
  }));

  const [skillNames, setSkillNames] = useState<string[]>([]);

  useEffect(() => {
    void listSkills(cwd).then((skills) => {
      setSkillNames(skills.map((s) => s.name));
    });
  }, [cwd]);

  useEffect(() => {
    void detectGitBranch(cwd).then((branch) => {
      if (branch) dispatch({ type: "git.branch", branch });
    });
  }, [cwd]);

  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;

  const send = useCallback((command: UserCommand) => {
    runtimeRef.current.send(command);
  }, []);

  const skillLaunchSent = useRef(false);

  useEffect(() => {
    const unsub = runtime.onEvent((event) => {
      dispatch({ type: "event", event });

      if (event.type === "runtime.status" && event.status === "completed") {
        notifyTerminal("deepvibe", "Run completed");
      }
      if (event.type === "approval.resolved" && event.decision === "approve") {
        notifyTerminal("deepvibe", "Tool approved");
      }

      if (event.type === "runtime.error" && isAuthError(event.message)) {
        dispatch({
          type: "system.message",
          content:
            "⚠ API key missing or invalid. Set the provider env key (e.g. DEEPSEEK_API_KEY, DASHSCOPE_API_KEY) or add apiKey under [providers.<name>] in ~/.deepvibe/config.toml. Run `deepvibe doctor` for status.",
        });
      }
    });
    void runtime.start();
    return () => {
      unsub();
      void runtime.stop();
    };
  }, [runtime]);

  useEffect(() => {
    const message = options.skillLaunchMessage;
    if (!message || skillLaunchSent.current) return;

    const unsub = runtime.onEvent((event) => {
      if (event.type !== "runtime.status" || event.status !== "idle") return;
      if (skillLaunchSent.current) return;
      skillLaunchSent.current = true;
      runtime.send({ type: "user.submit", content: message });
      unsub();
    });

    return unsub;
  }, [runtime, options.skillLaunchMessage]);

  const pushSystem = useCallback((content: string) => {
    dispatch({ type: "system.message", content });
  }, []);

  const submit = useCallback((): "quit" | void => {
    const text = state.composer.trim();
    if (!text) return;

    if (state.pendingUserQuestion) {
      const id = state.pendingUserQuestion.questionId;
      send({
        type: "user.question.resolve",
        questionId: id,
        answer: text,
      });
      dispatch({ type: "composer.set", value: "" });
      return;
    }

    if (text === "/session") {
      pushSystem(
        formatSessionInfo(
          state.sessionId,
          state.cwd,
          state.model,
          state.runtimeStatus,
          state.runtimeDetail,
          state.traceUrl,
        ),
      );
      dispatch({ type: "composer.set", value: "" });
      return;
    }

    const slash = parseSlashCommand(text);
    const running =
      state.runtimeStatus === "running" || state.runtimeStatus === "loading";

    switch (slash.type) {
      case "quit":
        send({ type: "session.quit" });
        return "quit";
      case "palette":
        dispatch({ type: "palette.toggle", open: true });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "session-picker":
        dispatch({ type: "session-picker.toggle", open: true });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "model-picker":
        dispatch({ type: "model-picker.toggle", open: true });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "agent-picker":
        dispatch({ type: "agent-picker.toggle", open: true });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "mcp-viewer":
        dispatch({ type: "mcp-viewer.toggle", open: true });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "interrupt":
        send({ type: "user.interrupt" });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "clear-composer":
        dispatch({ type: "composer.set", value: "" });
        return;
      case "clear-transcript":
        dispatch({ type: "clear.transcript" });
        dispatch({ type: "composer.set", value: "" });
        return;
      case "system":
        dispatch({ type: "composer.set", value: "" });
        if (slash.content === "__list_sessions__") {
          void formatSessionsList().then(pushSystem);
        } else {
          pushSystem(slash.content);
        }
        return;
      case "switch-session": {
        dispatch({ type: "composer.set", value: "" });
        if (!sessionActions?.canSwitchSessions) {
          pushSystem(
            "Session switch requires agent mode. Restart with: deepvibe --agent",
          );
          return;
        }
        if (running) {
          pushSystem("Interrupt the current run first (/interrupt).");
          return;
        }
        void sessionActions.switchSession?.(slash.sessionId).then((err) => {
          if (err) pushSystem(err);
        });
        return;
      }
      case "new-session": {
        dispatch({ type: "composer.set", value: "" });
        if (!sessionActions?.canSwitchSessions) {
          pushSystem(
            "New session requires agent mode. Restart with: deepvibe --agent",
          );
          return;
        }
        if (running) {
          pushSystem("Interrupt the current run first (/interrupt).");
          return;
        }
        void sessionActions.newSession?.().then((err) => {
          if (err) pushSystem(err);
        });
        return;
      }
      case "toggle-theme":
        dispatch({ type: "composer.set", value: "" });
        options.onToggleTheme?.();
        return;
      case "skill": {
        dispatch({ type: "composer.set", value: "" });
        void loadSkillContent(cwd, slash.name).then((skill) => {
          if (!skill) {
            pushSystem(
              `Skill not found: ${slash.name}. Run \`deepvibe skills list\`.`,
            );
            return;
          }
          pushSystem(
            formatSkillActivationMessage(skill.name, skill.content),
          );
        });
        return;
      }
      case "pass-through":
        break;
    }

    send({ type: "user.submit", content: text });
    dispatch({ type: "composer.set", value: "" });
  }, [
    send,
    state.composer,
    state.sessionId,
    state.cwd,
    state.model,
    state.runtimeStatus,
    state.runtimeDetail,
    state.pendingUserQuestion,
    pushSystem,
    sessionActions,
    cwd,
    options.onToggleTheme,
  ]);

  const appendComposer = useCallback((chunk: string) => {
    dispatch({ type: "composer.set", value: state.composer + chunk });
  }, [state.composer]);

  const setComposer = useCallback((value: string) => {
    dispatch({ type: "composer.set", value });
  }, []);

  const resolveApproval = useCallback(
    (decision: "approve" | "reject" | "always") => {
      const id = state.pendingApproval?.approvalId;
      if (!id) return;
      send({ type: "approval.resolve", approvalId: id, decision });
    },
    [send, state.pendingApproval],
  );

  const cancelUserQuestion = useCallback(() => {
    const id = state.pendingUserQuestion?.questionId;
    if (!id) return;
    send({
      type: "user.question.resolve",
      questionId: id,
      answer: "",
      cancelled: true,
    });
    dispatch({ type: "composer.set", value: "" });
  }, [send, state.pendingUserQuestion]);

  const interrupt = useCallback(() => {
    send({ type: "user.interrupt" });
  }, [send]);

  const isRunning =
    state.runtimeStatus === "running" || state.runtimeStatus === "loading";

  const resolveMcpTrust = useCallback((trusted: boolean) => {
    const id = state.pendingMcpTrust?.trustId;
    if (!id) return;
    send({ type: "mcp.trust.resolve", trustId: id, trusted });
  }, [send, state.pendingMcpTrust]);

  const composerDisabled =
    (isRunning && !state.pendingUserQuestion) ||
    Boolean(state.pendingApproval) ||
    Boolean(state.pendingMcpTrust) ||
    state.showSessionPicker ||
    state.showModelPicker ||
    state.showAgentPicker ||
    state.showMcpViewer;

  const closeSessionPicker = useCallback(() => {
    dispatch({ type: "session-picker.toggle", open: false });
  }, []);

  const closeModelPicker = useCallback(() => {
    dispatch({ type: "model-picker.toggle", open: false });
  }, []);

  const closeAgentPicker = useCallback(() => {
    dispatch({ type: "agent-picker.toggle", open: false });
  }, []);

  const closeMcpViewer = useCallback(() => {
    dispatch({ type: "mcp-viewer.toggle", open: false });
  }, []);

  const selectModel = useCallback(
    (modelId: string) => {
      dispatch({ type: "model.set", model: modelId });
      if (sessionActions?.switchModel) {
        if (isRunning) {
          pushSystem("Interrupt the current run first (/interrupt).");
          return;
        }
        void sessionActions.switchModel(modelId).then((err) => {
          if (err) pushSystem(err);
          else pushSystem(`Model switched to ${modelId}. New session started.`);
        });
      } else {
        pushSystem(`Model set to ${modelId} (restart agent run to apply).`);
      }
    },
    [pushSystem, sessionActions, isRunning],
  );

  const selectSession = useCallback(
    (sessionId: string) => {
      if (!sessionActions?.canSwitchSessions) {
        pushSystem(
          "Session switch requires agent mode. Restart with: deepvibe --agent",
        );
        return;
      }
      if (isRunning) {
        pushSystem("Interrupt the current run first (/interrupt).");
        return;
      }
      void sessionActions.switchSession?.(sessionId).then((err) => {
        if (err) pushSystem(err);
      });
    },
    [isRunning, pushSystem, sessionActions],
  );

  const selectAgent = useCallback(
    (agentName: string) => {
      dispatch({ type: "agent.set", agent: agentName });
      if (!sessionActions?.canSwitchSessions) {
        pushSystem(
          "Agent profiles apply in agent mode. Restart with: deepvibe --agent",
        );
        return;
      }
      if (isRunning) {
        pushSystem("Interrupt the current run first (/interrupt).");
        return;
      }
      void sessionActions.switchAgent?.(agentName).then((err) => {
        if (err) pushSystem(err);
        else {
          pushSystem(
            `Agent profile set to ${agentName} (new session; AGENTS.md merged on next run).`,
          );
        }
      });
    },
    [isRunning, pushSystem, sessionActions],
  );

  return {
    state,
    skillNames,
    submit,
    appendComposer,
    setComposer,
    resolveApproval,
    cancelUserQuestion,
    resolveMcpTrust,
    interrupt,
    composerDisabled,
    dispatch,
    closeSessionPicker,
    closeModelPicker,
    closeAgentPicker,
    closeMcpViewer,
    selectModel,
    selectSession,
    selectAgent,
    pushSystem,
  };
}
