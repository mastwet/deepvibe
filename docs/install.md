# Install deepvibe

The CLI ships as **`@deepvibe/code`** on npm. The command name is **`deepvibe`**.

## Requirements

- **Node.js 20+** (`node --version`)
- A terminal with alternate-screen support (Windows Terminal, iTerm2, etc.)

## Global install

```bash
# pnpm (recommended)
pnpm add -g @deepvibe/code

# npm
npm install -g @deepvibe/code
```

Verify:

```bash
deepvibe --version
deepvibe init
deepvibe --demo
```

> **Note:** `@deepvibe/code` must be published to the npm registry before global install works. For local development, build from the monorepo (see [Monorepo development](#monorepo-development)).

## Run without installing (`npx`)

```bash
# Scoped package (works once published)
npx @deepvibe/code --demo
npx @deepvibe/code init
npx @deepvibe/code --agent

# Equivalent: run the package binary explicitly
npx -p @deepvibe/code deepvibe --demo
```

If an unscoped **`deepvibe`** package is published later, `npx deepvibe --demo` will work the same way.

## First-time setup

```bash
deepvibe init
```

Creates:

| File / directory | Purpose |
| --- | --- |
| `~/.deepvibe/config.toml` | Model, sandbox, approvals (from `config.example.toml`) |
| `~/.deepvibe/mcp.json` | MCP server definitions |
| `~/.deepvibe/agents/agent/` | Default agent profile |
| `~/.deepvibe/sessions/` | Transcript storage |

### API keys (agent mode only)

Demo mode needs no keys. For `--agent` or `--headless`:

```bash
# bash / macOS / Linux
export OPENAI_API_KEY="sk-..."

# Windows PowerShell
$env:OPENAI_API_KEY = "sk-..."
```

Optional:

| Variable | Used for |
| --- | --- |
| `OPENAI_API_KEY` | Default `openai:gpt-5.4` and other `openai:` models |
| `TAVILY_API_KEY` | `web_search` tool |
| `MODAL_TOKEN_ID` / `MODAL_TOKEN_SECRET` | `--sandbox modal` |
| `DENO_DEPLOY_TOKEN` | `--sandbox deno` |
| `DAYTONA_API_KEY` | `--sandbox daytona` |

Check status: `deepvibe doctor`.

## Quick smoke test

```bash
deepvibe --demo          # offline TUI — exit with Ctrl+C or quit command
deepvibe --agent         # real agent (needs OPENAI_API_KEY for default model)
```

## Monorepo development

From the repository root:

```bash
pnpm install
pnpm build
pnpm --filter @deepvibe/code exec deepvibe init
pnpm demo
# Agent mode:
pnpm --filter @deepvibe/code exec deepvibe --agent
```

Or call the built CLI directly:

```bash
node libs/code/dist/cli.mjs --demo
node libs/code/dist/cli.mjs --agent
```

Link globally for day-to-day use:

```bash
cd libs/code
pnpm build
npm link
deepvibe --version
```

## Windows notes

- Use **Windows Terminal** or another modern console for best Ink/TUI rendering.
- **Multiline input** in the TUI: **Ctrl+Enter** (on macOS/Linux use Shift+Enter).
- **Environment variables** in PowerShell: `$env:OPENAI_API_KEY = "..."` (session-scoped) or set User env vars in System Settings for persistence.
- **`better-sqlite3`** is a native dependency; `pnpm install` / `npm install` must succeed (requires Visual Studio Build Tools or `windows-build-tools` if prebuilds are missing).
- Path separators in config are normalized; config dir is `%USERPROFILE%\.deepvibe\` (same as `~/.deepvibe/`).
- Headless timeout exit code **124** matches common `timeout` conventions.

## Updating

```bash
deepvibe update --check
pnpm add -g @deepvibe/code@latest
```

`doctor` also checks npm for updates to `@deepvibe/code` (and legacy `@deepagents/code`).

## Troubleshooting

| Issue | What to try |
| --- | --- |
| `deepvibe` not found | Re-open shell after global install; confirm `npm prefix -g` is on `PATH` |
| Agent exits immediately | `deepvibe doctor` — verify `OPENAI_API_KEY` (or your chosen provider key) |
| MCP trust prompt every run | Run agent once and approve, or edit `~/.deepvibe/mcp-trusted.json` |
| Legacy config | Existing `~/.deepagents-js/` is still read; see [migration-from-deepagents-code.md](./migration-from-deepagents-code.md) |

## Next steps

- Product overview: [libs/code/README.md](../libs/code/README.md)
- Migrate from Python `dcode` or `@deepagents/code`: [migration-from-deepagents-code.md](./migration-from-deepagents-code.md)
