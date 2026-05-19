import { execFile } from "node:child_process";
import { platform } from "node:os";

export async function openUrlInBrowser(url: string): Promise<void> {
  const p = platform();
  if (p === "win32") {
    await execFile("cmd", ["/c", "start", "", url], { windowsHide: true });
    return;
  }
  if (p === "darwin") {
    await execFile("open", [url]);
    return;
  }
  await execFile("xdg-open", [url]);
}
