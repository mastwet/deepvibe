import { copyFile, mkdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CLI_NAME } from "./constants.js";
import { PREFERRED_CONFIG_DIR } from "../config/paths.js";

const CONFIG_DIR = PREFERRED_CONFIG_DIR;

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function resolvePackageRoot(): Promise<string> {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 6; i++) {
    const pkg = join(dir, "package.json");
    if (await exists(pkg)) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not locate @deepvibe/code package root");
}

export async function runInit(force = false): Promise<void> {
  await mkdir(CONFIG_DIR, { recursive: true });

  const pkgRoot = await resolvePackageRoot();

  const files: Array<{ src: string; dest: string }> = [
    {
      src: join(pkgRoot, "docs", "config.example.json"),
      dest: join(CONFIG_DIR, "config.json"),
    },
    {
      src: join(pkgRoot, "docs", "mcp.example.json"),
      dest: join(CONFIG_DIR, "mcp.json"),
    },
  ];

  for (const { src, dest } of files) {
    if (!force && (await exists(dest))) {
      console.log(`skip (exists): ${dest}`);
      continue;
    }
    await copyFile(src, dest);
    console.log(`wrote: ${dest}`);
  }

  const sessionsDir = join(CONFIG_DIR, "sessions");
  await mkdir(sessionsDir, { recursive: true });
  console.log(`ready: ${CONFIG_DIR}`);
  console.log(
    `Next: set ANTHROPIC_API_KEY and run \`${CLI_NAME} --agent\` or \`${CLI_NAME} --demo\``,
  );
}
