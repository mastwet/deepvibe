import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { validateSkillName } from "./validate.js";
import { generateSkillTemplate } from "./template.js";
import { globalSkillsRoot } from "./paths.js";
import { parseSkillDescription } from "./parse.js";

async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export function skillDirectory(name: string): string {
  return join(globalSkillsRoot(), name);
}

export function skillFilePath(name: string): string {
  return join(skillDirectory(name), "SKILL.md");
}

export interface StoredSkill {
  name: string;
  path: string;
  skillMdPath: string;
  content: string;
  description?: string;
}

export async function createSkill(
  name: string,
  options: { force?: boolean } = {},
): Promise<StoredSkill> {
  const { valid, error } = validateSkillName(name);
  if (!valid) {
    throw new Error(`Invalid skill name: ${error}`);
  }

  const dir = skillDirectory(name);
  const skillMd = skillFilePath(name);

  if (!options.force && (await pathExists(skillMd))) {
    throw new Error(`Skill already exists: ${name} (${skillMd})`);
  }

  await mkdir(dir, { recursive: true });
  const content = generateSkillTemplate(name);
  await writeFile(skillMd, content, "utf8");

  return {
    name,
    path: dir,
    skillMdPath: skillMd,
    content,
    description: parseSkillDescription(content),
  };
}

export async function readSkill(name: string): Promise<StoredSkill | null> {
  const skillMd = skillFilePath(name);
  if (!(await pathExists(skillMd))) return null;
  const content = await readFile(skillMd, "utf8");
  return {
    name,
    path: skillDirectory(name),
    skillMdPath: skillMd,
    content,
    description: parseSkillDescription(content),
  };
}

export async function deleteSkill(name: string): Promise<boolean> {
  const { valid, error } = validateSkillName(name);
  if (!valid) {
    throw new Error(`Invalid skill name: ${error}`);
  }

  const dir = skillDirectory(name);
  if (!(await pathExists(dir))) return false;
  await rm(dir, { recursive: true, force: true });
  return true;
}
