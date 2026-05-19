# Migrating to deepvibe

This guide covers moves from:

- **Python [deepagents-code](https://github.com/langchain-ai/deepagents)** (`dcode` CLI)
- **JavaScript `@deepagents/code`** (pre-rename npm package, `~/.deepagents-js/`)

deepvibe is the JavaScript/TypeScript terminal product: package **`@deepvibe/code`**, CLI **`deepvibe`**, config **`~/.deepvibe/`**.

## Config directory

| | Python deepagents-code | Legacy JS | deepvibe (current) |
| --- | --- | --- | --- |
| **User config** | `~/.deepagents/` (typical) | `~/.deepagents-js/` | `~/.deepvibe/` |
| **Preferred config file** | product-specific | `config.json` | `config.toml` |
| **Sessions** | under user config | `sessions/`, `sessions.db` | same layout under `~/.deepvibe/` |
| **MCP** | `mcp.json` | `mcp.json` | `mcp.json` |

deepvibe **reads legacy `~/.deepagents-js/`** when `~/.deepvibe/` has no config yet. New installs should use:

```bash
deepvibe init
```

That writes `~/.deepvibe/config.toml` and `mcp.json` without removing legacy files.

### Manual migration

1. Copy or merge settings from `~/.deepagents-js/config.json` into `~/.deepvibe/config.toml` (see [config.md](../libs/code/docs/config.md)).
2. Copy `mcp.json`, `sessions/`, `sessions.db`, and `agents/` if you want to keep history.
3. Run `deepvibe doctor` to confirm the active config path.

## Command mapping (`dcode` → `deepvibe`)

| Python `dcode` / deepagents-code | deepvibe (JS) | Notes |
| --- | --- | --- |
| `dcode` | `deepvibe` | Default TUI is **demo** (no keys); use `--agent` for live model |
| `dcode --agent` | `deepvibe --agent` | Requires provider API key |
| `dcode init` | `deepvibe init` | Scaffolds `~/.deepvibe/` |
| `dcode doctor` | `deepvibe doctor` | Env, MCP, sandbox packages |
| Headless / CI mode | `deepvibe --headless "…"` | See [headless.md](../libs/code/docs/headless.md) |
| Resume session | `deepvibe --resume [id]` | Also `deepvibe sessions resume [id]` |
| List sessions | `deepvibe sessions list` | Alias: `deepvibe threads list` |
| Skills | `deepvibe skills list\|create\|info\|delete` | [skills.md](../libs/code/docs/skills.md) |
| Agent profiles | `deepvibe agents list\|create\|…` | Under `~/.deepvibe/agents/<name>/` |
| Project memory | `AGENTS.md` | `deepvibe agents init` in repo root |
| MCP OAuth | `deepvibe mcp auth <server>` | HTTP servers in `mcp.json` |
| Sandbox flag | `deepvibe --sandbox <provider>` | `local`, `modal`, `deno`, `daytona`, … |
| Web search tool | `web_search` + `TAVILY_API_KEY` | Same env var pattern as Python product |
| Config file | TOML or JSON | TOML preferred: `config.toml` |

## npm package rename

| Legacy | Current |
| --- | --- |
| `@deepagents/code` | `@deepvibe/code` |
| binary (if installed globally) | `deepvibe` |

`deepvibe update` and `doctor` check both package names on npm for version information.

```bash
pnpm remove -g @deepagents/code
pnpm add -g @deepvibe/code
```

## Environment variables

Most env vars are unchanged:

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Anthropic models |
| `OPENAI_API_KEY` | OpenAI models |
| `TAVILY_API_KEY` | `web_search` |
| `DEEPAGENTS_SANDBOX` | Default sandbox provider (still honored) |
| `MODAL_TOKEN_ID` / `MODAL_TOKEN_SECRET` | Modal sandbox |
| `DENO_DEPLOY_TOKEN` | Deno sandbox |
| `DAYTONA_API_KEY` | Daytona sandbox |

Model override env vars from deepagents may still apply; prefer `defaultModel` in config or `--model anthropic:…`.

## Feature parity notes

| Area | Migration tip |
| --- | --- |
| **TUI** | JS build uses Ink; keyboard shortcuts differ slightly on Windows (Ctrl+Enter for newline). |
| **Sessions** | SQLite + JSONL transcripts; export with `deepvibe sessions export <id>`. |
| **Approvals** | Tool-level `--allow` vs shell-level `--shell-allow-list` — see [config.md](../libs/code/docs/config.md). |
| **Summarization** | Long threads compress via deepagents middleware; optional `sessions compact --llm`. |

## Verify after migration

```bash
deepvibe doctor
deepvibe --demo
deepvibe --agent    # with API key set
```

## See also

- [install.md](./install.md)
- [releases/1.0.0.md](./releases/1.0.0.md)
