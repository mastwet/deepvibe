# Configuration

deepvibe reads user config from `~/.deepvibe/` (legacy: `~/.deepagents-js/`).

## File priority

1. `config.toml` (preferred for new installs)
2. `config.json`

TOML wins when both exist in the same directory.

## Example `config.toml`

```toml
defaultModel = "anthropic:claude-sonnet-4-20250514"
approvalPolicy = "interactive"
sessionStorage = "sqlite"

[sandbox]
provider = "local"

[shell]
# recommended | all | or explicit command prefixes
allowList = "recommended"

[approval]
policy = "interactive"
```

## Shell allow list vs `--allow`

| Mechanism | Scope |
|-----------|--------|
| `[shell] allowList` / `--shell-allow-list` | **Shell commands** run via the `execute` tool |
| `approvalPolicy` + `--allow` | **Tool names** (e.g. `write_file`, `execute`) that skip approval prompts |

Use `--shell-allow-list recommended` (default) to block risky shell commands before approval.
Use `--allow execute` only when you also want the execute tool itself auto-approved.

## CLI overrides

```bash
deepvibe --sandbox daytona --shell-allow-list git,pnpm --agent
deepvibe --headless "task" --shell-allow-list all
```
