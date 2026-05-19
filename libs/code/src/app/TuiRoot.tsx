import { useCallback, useRef, useState } from "react";
import { App } from "./App.js";
import type { SessionActions } from "./useAppState.js";
import type { RuntimeController } from "../runtime/controller.js";
import { createSessionStore } from "../sessions/factory.js";
import { resolveSessionRecord } from "../sessions/resolve.js";
import { createAgentRuntime } from "../cli/create-agent-runtime.js";
import { loadConfig } from "../config/loader.js";
import type { TuiLaunchOptions } from "../cli/run-tui.js";
import { saveRecentAgent } from "../agents/config-prefs.js";

interface RuntimeBundle {
  key: number;
  runtime: RuntimeController;
  cwd: string;
}

interface TuiRootProps extends TuiLaunchOptions {
  initialRuntime: RuntimeController;
  skillLaunchMessage?: string;
}

export function TuiRoot({
  initialRuntime,
  skillLaunchMessage,
  ...options
}: TuiRootProps) {
  const [bundle, setBundle] = useState<RuntimeBundle>(() => ({
    key: 0,
    runtime: initialRuntime,
    cwd: options.cwd,
  }));

  const runtimeRef = useRef(bundle.runtime);
  runtimeRef.current = bundle.runtime;

  const launchOptionsRef = useRef(options);
  launchOptionsRef.current = options;

  const switchSession = useCallback(
    async (sessionId?: string): Promise<string | undefined> => {
      if (!launchOptionsRef.current.useAgent) {
        return "Session switch requires agent mode (deepvibe --agent).";
      }

      const config = await loadConfig();
      const store = await createSessionStore(config);
      const record = await resolveSessionRecord(store, sessionId);
      if (!record) {
        return sessionId
          ? `Session not found: ${sessionId}`
          : "No saved sessions. Start a conversation first.";
      }

      await runtimeRef.current.stop();

      const runtime = await createAgentRuntime({
        cwd: record.cwd || launchOptionsRef.current.cwd,
        sessionId: record.sessionId,
        agentName: record.agent ?? launchOptionsRef.current.agentName,
        model: record.model ?? launchOptionsRef.current.model,
        allowTools: launchOptionsRef.current.allowTools,
        sandboxProvider: launchOptionsRef.current.sandboxProvider,
        skillName: launchOptionsRef.current.skillName,
      });

      setBundle((prev) => ({
        key: prev.key + 1,
        runtime,
        cwd: record.cwd || launchOptionsRef.current.cwd,
      }));
      return undefined;
    },
    [],
  );

  const newSession = useCallback(async (): Promise<string | undefined> => {
    if (!launchOptionsRef.current.useAgent) {
      return "New session requires agent mode (deepvibe --agent).";
    }

    await runtimeRef.current.stop();

    const runtime = await createAgentRuntime({
      cwd: launchOptionsRef.current.cwd,
      agentName: launchOptionsRef.current.agentName,
      model: launchOptionsRef.current.model,
      allowTools: launchOptionsRef.current.allowTools,
      sandboxProvider: launchOptionsRef.current.sandboxProvider,
      skillName: launchOptionsRef.current.skillName,
    });

    setBundle((prev) => ({
      key: prev.key + 1,
      runtime,
      cwd: launchOptionsRef.current.cwd,
    }));
    return undefined;
  }, []);

  const switchAgent = useCallback(
    async (agentName: string): Promise<string | undefined> => {
      if (!launchOptionsRef.current.useAgent) {
        return "Agent profiles require agent mode (deepvibe --agent).";
      }

      await saveRecentAgent(agentName);
      await runtimeRef.current.stop();

      const runtime = await createAgentRuntime({
        cwd: launchOptionsRef.current.cwd,
        agentName,
        model: launchOptionsRef.current.model,
        allowTools: launchOptionsRef.current.allowTools,
        sandboxProvider: launchOptionsRef.current.sandboxProvider,
        skillName: launchOptionsRef.current.skillName,
      });

      launchOptionsRef.current = {
        ...launchOptionsRef.current,
        agentName,
      };

      setBundle((prev) => ({
        key: prev.key + 1,
        runtime,
        cwd: launchOptionsRef.current.cwd,
      }));
      return undefined;
    },
    [],
  );

  const switchModel = useCallback(
    async (modelId: string): Promise<string | undefined> => {
      if (!launchOptionsRef.current.useAgent) {
        return "Model remount requires agent mode (deepvibe --agent).";
      }

      await runtimeRef.current.stop();

      const runtime = await createAgentRuntime({
        cwd: launchOptionsRef.current.cwd,
        agentName: launchOptionsRef.current.agentName,
        model: modelId,
        allowTools: launchOptionsRef.current.allowTools,
        sandboxProvider: launchOptionsRef.current.sandboxProvider,
        shellAllowList: launchOptionsRef.current.shellAllowList,
        skillName: launchOptionsRef.current.skillName,
      });

      launchOptionsRef.current = {
        ...launchOptionsRef.current,
        model: modelId,
      };

      setBundle((prev) => ({
        key: prev.key + 1,
        runtime,
        cwd: launchOptionsRef.current.cwd,
      }));
      return undefined;
    },
    [],
  );

  const sessionActions: SessionActions = {
    canSwitchSessions: options.useAgent,
    switchSession,
    newSession,
    switchAgent,
    switchModel,
  };

  return (
    <App
      key={bundle.key}
      runtime={bundle.runtime}
      cwd={bundle.cwd}
      sessionActions={sessionActions}
      skillLaunchMessage={skillLaunchMessage}
      sandboxProvider={options.sandboxProvider}
    />
  );
}
