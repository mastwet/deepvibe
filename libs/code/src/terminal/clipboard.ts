import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { detectTerminalPlatform } from "./platform.js";

/** Copy text to the system clipboard (best-effort). */
export function copyToClipboard(text: string): boolean {
  if (!text) return false;

  const platform = detectTerminalPlatform();

  if (platform === "windows") {
    const result = spawnSync(
      "powershell",
      [
        "-NoProfile",
        "-Command",
        "Set-Clipboard -Value $env:DEEPVIBE_CLIP",
      ],
      {
        env: { ...process.env, DEEPVIBE_CLIP: text },
        stdio: "ignore",
      },
    );
    return result.status === 0;
  }

  if (platform === "macos") {
    const result = spawnSync("pbcopy", [], {
      input: text,
      stdio: ["pipe", "ignore", "ignore"],
    });
    return result.status === 0;
  }

  for (const cmd of [
    ["wl-copy"],
    ["xclip", "-selection", "clipboard"],
    ["xsel", "--clipboard", "--input"],
  ] as const) {
    const result = spawnSync(cmd[0], cmd.slice(1), {
      input: text,
      stdio: ["pipe", "ignore", "ignore"],
    });
    if (result.status === 0) return true;
  }

  if (process.stdout.isTTY) {
    const encoded = Buffer.from(text, "utf8").toString("base64");
    process.stdout.write(`\x1b]52;c;${encoded}\x07`);
    return true;
  }

  try {
    const path = join(tmpdir(), `deepvibe-clip-${process.pid}.txt`);
    writeFileSync(path, text, "utf8");
    return true;
  } catch {
    return false;
  }
}
