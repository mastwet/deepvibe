import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as paths from "./paths.js";
import { discoverSkillPaths } from "../context/skills.js";
import { listSkills } from "./list.js";
import { generateSkillTemplate } from "./template.js";
import {
  createSkill,
  deleteSkill,
  readSkill,
  skillFilePath,
} from "./store.js";

describe("skill store", () => {
  let tempHome: string;

  beforeEach(async () => {
    tempHome = await mkdtemp(join(tmpdir(), "dv-skill-home-"));
    vi.spyOn(paths, "globalSkillsRoot").mockReturnValue(
      join(tempHome, "skills"),
    );
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(tempHome, { recursive: true, force: true });
  });

  it("creates SKILL.md under global skills root", async () => {
    const created = await createSkill("demo-skill");
    expect(created.name).toBe("demo-skill");
    expect(created.skillMdPath).toBe(skillFilePath("demo-skill"));
    expect(created.content).toContain("name: demo-skill");

    const again = await readSkill("demo-skill");
    expect(again?.content).toContain("demo-skill");
  });

  it("refuses duplicate create without --force", async () => {
    await createSkill("dup");
    await expect(createSkill("dup")).rejects.toThrow(/already exists/);
  });

  it("deletes skill directory", async () => {
    await createSkill("gone");
    expect(await deleteSkill("gone")).toBe(true);
    expect(await readSkill("gone")).toBeNull();
  });

  it("project skills are listed and discovered", async () => {
    const project = await mkdtemp(join(tmpdir(), "dv-skill-proj-"));
    const skillDir = join(project, "skills", "foo");
    await mkdir(skillDir, { recursive: true });
    await writeFile(
      join(skillDir, "SKILL.md"),
      generateSkillTemplate("foo"),
      "utf8",
    );

    const listed = await listSkills(project);
    expect(listed.some((s) => s.name === "foo")).toBe(true);

    const roots = await discoverSkillPaths(project);
    expect(roots).toContain(join(project, "skills"));

    await rm(project, { recursive: true, force: true });
  });
});
