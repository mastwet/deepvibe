# Skills

deepvibe loads [Agent Skills](https://agentskills.io/specification) from skill directories on disk. Each skill is a folder with a `SKILL.md` file (YAML frontmatter + markdown body).

## Directory layout

| Location | Scope |
|----------|--------|
| `./skills/` | Project |
| `./.deepagents/skills/` | Project (alias) |
| `~/.deepvibe/skills/` | User (global) |
| `~/.deepvibe/agents/<agent>/skills/` | Per-agent user skills |
| `~/.deepagents-js/skills/`, `~/.deepagents/skills/` | Legacy (discovered if present) |

Example user skill:

```text
~/.deepvibe/skills/web-research/
  SKILL.md
```

## SKILL.md template

```markdown
---
name: web-research
description: "Use when the user wants live web research or source gathering."
---

# Web Research

## Instructions

1. Clarify the research question.
2. Search and cite sources.
```

Rules for `name` in frontmatter and CLI:

- 1–64 characters
- Lowercase letters, digits, and single hyphens only
- No leading/trailing hyphen, no `--`

## CLI

```bash
deepvibe skills list
deepvibe skills create my-skill [--force]
deepvibe skills info my-skill
deepvibe skills delete my-skill   # user skills under ~/.deepvibe/skills only
```

## Runtime

- Agent mode loads all existing skill roots via `discoverSkillPaths` (passed to `createDeepAgent` `skills` option).
- `deepvibe --agent --skill <name>` validates the skill and prepends its instructions to the first turn.
- In the TUI, `/skill <name>` injects the skill body into the transcript as a system note.

```bash
deepvibe --agent --skill web-research
deepvibe --headless --skill web-research "Summarize today's news"
```
