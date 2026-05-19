import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { allSkillRoots, type SkillSource } from "./paths.js";
import { parseSkillDescription } from "./parse.js";
import { readSkill } from "./store.js";

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export interface SkillEntry {
  name: string;
  source: SkillSource;
  path: string;
  skillMdPath: string;
  description: string;
}

async function scanSkillRoot(
  root: string,
  source: SkillSource,
): Promise<SkillEntry[]> {
  if (!(await pathExists(root))) return [];

  const entries: SkillEntry[] = [];
  let names: string[];
  try {
    names = await readdir(root);
  } catch {
    return [];
  }

  for (const name of names) {
    const skillMdPath = join(root, name, "SKILL.md");
    if (!(await pathExists(skillMdPath))) continue;
    let description = "";
    try {
      const content = await readFile(skillMdPath, "utf8");
      description = parseSkillDescription(content) ?? "";
    } catch {
      /* keep empty description */
    }
    entries.push({
      name,
      source,
      path: join(root, name),
      skillMdPath,
      description,
    });
  }

  return entries.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * List skills from project directories then `~/.deepvibe/skills`.
 * Project skills override global entries with the same name.
 */
export async function listSkills(projectCwd: string): Promise<SkillEntry[]> {
  const byName = new Map<string, SkillEntry>();

  for (const { root, source } of allSkillRoots(projectCwd)) {
    const found = await scanSkillRoot(root, source);
    for (const skill of found) {
      if (!byName.has(skill.name)) {
        byName.set(skill.name, skill);
      }
    }
  }

  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function findSkill(
  projectCwd: string,
  name: string,
): Promise<SkillEntry | undefined> {
  const skills = await listSkills(projectCwd);
  return skills.find((s) => s.name === name);
}

/** Read SKILL.md for a skill from project or global store. */
export async function loadSkillContent(
  projectCwd: string,
  name: string,
): Promise<StoredSkillLike | null> {
  const found = await findSkill(projectCwd, name);
  if (found) {
    const content = await readFile(found.skillMdPath, "utf8");
    return {
      name: found.name,
      path: found.path,
      skillMdPath: found.skillMdPath,
      content,
      description: found.description || parseSkillDescription(content),
    };
  }

  return readSkill(name);
}

export interface StoredSkillLike {
  name: string;
  path: string;
  skillMdPath: string;
  content: string;
  description?: string;
}

export async function assertSkillExists(
  projectCwd: string,
  name: string,
): Promise<StoredSkillLike> {
  const skill = await loadSkillContent(projectCwd, name);
  if (!skill) {
    throw new Error(`Skill not found: ${name}`);
  }
  return skill;
}
