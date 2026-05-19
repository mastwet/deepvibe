export function generateSkillTemplate(skillName: string): string {
  const title = skillName
    .split("-")
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(" ");
  const description =
    "TODO: Explain what this skill does and when to use it. " +
    "Include specific triggers — scenarios, file types, or phrases " +
    "that should activate this skill.";

  return `---
name: ${skillName}
description: "${description}"
---

# ${title}

## Overview

[TODO: 1-2 sentences explaining what this skill enables]

## Instructions

### Step 1: [First Action]

[Explain what to do first]

### Step 2: [Second Action]

[Explain what to do next]

## Best Practices

- [Best practice 1]
- [Best practice 2]
`;
}
