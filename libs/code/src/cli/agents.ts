import { access, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { cwd } from "node:process";

const TEMPLATE = `# AGENTS.md

Project instructions for deepvibe.

## Goals

- Describe what this repository does.
- List coding conventions the agent should follow.

## Commands

- Build: \`pnpm build\`
- Test: \`pnpm test\`

## Boundaries

- Do not commit secrets or \`.env\` files.
- Prefer minimal, focused diffs.
`;

export async function runAgentsInit(
  targetDir = cwd(),
  force = false,
): Promise<void> {
  const path = join(targetDir, "AGENTS.md");
  if (!force) {
    try {
      await access(path);
      console.log(`skip (exists): ${path}`);
      return;
    } catch {
      /* create */
    }
  }
  await writeFile(path, TEMPLATE, "utf8");
  console.log(`wrote: ${path}`);
}
