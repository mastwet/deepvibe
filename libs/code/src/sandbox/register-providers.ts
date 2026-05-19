import { registerSandboxProvider } from "./registry.js";
import { createLocalBackend } from "./providers/local.js";
import { createModalBackend } from "./providers/modal.js";
import { createDenoBackend } from "./providers/deno.js";
import { createDaytonaBackend } from "./providers/daytona.js";
import {
  createAgentcoreBackend,
  createLangsmithBackend,
  createRunloopBackend,
} from "./providers/stubs.js";

let registered = false;

/** Idempotent registration of all sandbox backend factories. */
export function ensureSandboxProvidersRegistered(): void {
  if (registered) return;
  registered = true;

  registerSandboxProvider("local", createLocalBackend);
  registerSandboxProvider("modal", (_cwd, config) =>
    createModalBackend(config),
  );
  registerSandboxProvider("deno", (_cwd, config) => createDenoBackend(config));
  registerSandboxProvider("daytona", (_cwd, config) =>
    createDaytonaBackend(config),
  );
  registerSandboxProvider("langsmith", createLangsmithBackend);
  registerSandboxProvider("runloop", createRunloopBackend);
  registerSandboxProvider("agentcore", createAgentcoreBackend);
}
