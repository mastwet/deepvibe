import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function detectGitBranch(cwd: string): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["rev-parse", "--abbrev-ref", "HEAD"],
      {
        cwd,
        windowsHide: true,
        timeout: 3000,
        encoding: "utf8",
      },
    );
    const branch = stdout.trim();
    return branch || undefined;
  } catch {
    return undefined;
  }
}
