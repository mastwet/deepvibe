import { readFile } from "node:fs/promises";
import { cwd } from "node:process";
import { CLI_NAME } from "./constants.js";
import { listSkills, findSkill } from "../skills/list.js";
import {
  createSkill,
  deleteSkill,
  skillDirectory,
} from "../skills/store.js";

function printUsage(): never {
  console.error(`Usage:
  ${CLI_NAME} skills list
  ${CLI_NAME} skills create <name> [--force]
  ${CLI_NAME} skills info <name>
  ${CLI_NAME} skills delete <name>`);
  process.exit(1);
}

export async function runSkillsCommand(
  subcommand: string | undefined,
  rest: string[],
): Promise<void> {
  const projectCwd = cwd();

  switch (subcommand) {
    case "list":
    case "ls": {
      const skills = await listSkills(projectCwd);
      if (skills.length === 0) {
        console.log("No skills found.");
        console.log(`Create one: ${CLI_NAME} skills create my-skill`);
        return;
      }
      for (const skill of skills) {
        const desc = skill.description
          ? ` — ${skill.description.slice(0, 72)}${skill.description.length > 72 ? "…" : ""}`
          : "";
        console.log(`${skill.name} [${skill.source}]${desc}`);
        console.log(`  ${skill.path}`);
      }
      return;
    }
    case "create": {
      const name = rest[0];
      if (!name) printUsage();
      const force = rest.includes("--force");
      const created = await createSkill(name, { force });
      console.log(`created: ${created.skillMdPath}`);
      return;
    }
    case "info": {
      const name = rest[0];
      if (!name) printUsage();
      const skill = await findSkill(projectCwd, name);
      if (!skill) {
        console.error(`Skill not found: ${name}`);
        process.exit(1);
      }
      const content = await readFile(skill.skillMdPath, "utf8");
      console.log(`name: ${skill.name}`);
      console.log(`source: ${skill.source}`);
      console.log(`path: ${skill.path}`);
      if (skill.description) {
        console.log(`description: ${skill.description}`);
      }
      console.log(`file: ${skill.skillMdPath}`);
      console.log("\n--- SKILL.md ---\n");
      console.log(content);
      return;
    }
    case "delete": {
      const name = rest[0];
      if (!name) printUsage();
      const projectSkill = await findSkill(projectCwd, name);
      if (projectSkill?.source === "project") {
        console.error(
          `Skill "${name}" is a project skill at ${projectSkill.path}. Remove it manually.`,
        );
        process.exit(1);
      }
      const removed = await deleteSkill(name);
      if (!removed) {
        console.error(`Skill not found in ~/.deepvibe/skills: ${name}`);
        process.exit(1);
      }
      console.log(`deleted: ${name} (${skillDirectory(name)})`);
      return;
    }
    default:
      printUsage();
  }
}
