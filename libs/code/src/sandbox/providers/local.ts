import { FilesystemBackend } from "deepagents";
import type { SandboxConfig, SandboxHandle } from "../types.js";

export async function createLocalBackend(
  cwd: string,
  _config?: SandboxConfig,
): Promise<SandboxHandle> {
  return {
    provider: "local",
    label: `local:${cwd}`,
    backend: new FilesystemBackend({
      rootDir: cwd,
      virtualMode: true,
    }),
    close: async () => {},
  };
}
