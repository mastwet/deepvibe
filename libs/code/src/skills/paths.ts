import { homedir } from "node:os";
import { join } from "node:path";
import { PREFERRED_CONFIG_DIR } from "../config/paths.js";

export type SkillSource = "project" | "global";

/** User skills root: `~/.deepvibe/skills`. */
export function globalSkillsRoot(): string {
  return join(PREFERRED_CONFIG_DIR, "skills");
}

/** Project skill roots scanned by list/discover (highest precedence first). */
export function projectSkillRoots(projectCwd: string): string[] {
  return [
    join(projectCwd, "skills"),
    join(projectCwd, ".deepagents", "skills"),
  ];
}

/** All skill roots for listing (project before global). */
export function allSkillRoots(projectCwd: string): Array<{
  root: string;
  source: SkillSource;
}> {
  return [
    ...projectSkillRoots(projectCwd).map((root) => ({
      root,
      source: "project" as const,
    })),
    { root: globalSkillsRoot(), source: "global" as const },
  ];
}

/** Legacy/global aliases still discovered at agent runtime. */
export function legacyGlobalSkillRoots(): string[] {
  return [
    join(homedir(), ".deepagents-js", "skills"),
    join(homedir(), ".deepagents", "skills"),
  ];
}
