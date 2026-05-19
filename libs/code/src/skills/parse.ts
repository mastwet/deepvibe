/** Extract `description` from YAML frontmatter in SKILL.md. */
export function parseSkillDescription(content: string): string | undefined {
  if (!content.startsWith("---")) return undefined;
  const end = content.indexOf("\n---", 3);
  if (end === -1) return undefined;
  const frontmatter = content.slice(3, end);
  const quoted = frontmatter.match(
    /^description:\s*["']([^"']+)["']\s*$/m,
  );
  if (quoted?.[1]) return quoted[1].trim();
  const plain = frontmatter.match(/^description:\s*(.+)\s*$/m);
  return plain?.[1]?.trim();
}

export function formatSkillActivationMessage(
  skillName: string,
  skillMd: string,
): string {
  return [
    `[Skill: ${skillName}]`,
    "Follow the skill instructions below when relevant.",
    "",
    skillMd.trim(),
  ].join("\n");
}
