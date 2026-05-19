import React from "react";

import { render } from "@hermes/ink";

import { App } from "../app/App.js";

import { TuiRoot } from "../app/TuiRoot.js";

import { DemoRuntime } from "../runtime/demo-runtime.js";

import { createAgentRuntime } from "./create-agent-runtime.js";

import { assertInteractiveTty } from "../terminal/platform.js";



export interface TuiLaunchOptions {
  cwd: string;
  useAgent: boolean;
  sessionId?: string;
  agentName?: string;
  model?: string;
  allowTools?: string[];
  sandboxProvider?: import("../sandbox/types.js").SandboxProvider;
  shellAllowList?: import("../config/types.js").ShellAllowList;
  skillName?: string;
  /** Prepended as the first user turn when `--skill` is set (agent mode). */
  skillLaunchMessage?: string;
  mcpConfigPath?: string;
  noMcp?: boolean;
}



export async function runTui(options: TuiLaunchOptions): Promise<void> {

  assertInteractiveTty("TUI");



  const element = options.useAgent

    ? React.createElement(TuiRoot, {

        ...options,

        initialRuntime: await createAgentRuntime({
          cwd: options.cwd,
          sessionId: options.sessionId,
          agentName: options.agentName,
          model: options.model,
          allowTools: options.allowTools,
          sandboxProvider: options.sandboxProvider,
          shellAllowList: options.shellAllowList,
          skillName: options.skillName,
          mcpConfigPath: options.mcpConfigPath,
          noMcp: options.noMcp,
        }),
        skillLaunchMessage: options.skillLaunchMessage,

      })

    : React.createElement(App, {

        runtime: new DemoRuntime({ cwd: options.cwd }),

        cwd: options.cwd,

      });



  const instance = await render(element);

  await instance.waitUntilExit();

}

