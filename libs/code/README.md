# @deepvibe/code

Terminal coding agent with a Hermes-inspired TUI, built on [deepagents](https://www.npmjs.com/package/deepagents). CLI binary: **`deepvibe`**.

## Quick install

**From npm** (after `@deepvibe/code` is published):

```bash
pnpm add -g @deepvibe/code
# or: npm install -g @deepvibe/code

deepvibe init
deepvibe --demo
```

**From this monorepo** (development):

```bash
pnpm install
pnpm build
pnpm --filter @deepvibe/code exec deepvibe init
pnpm demo                    # same as: deepvibe --demo
```

See [docs/install.md](../../docs/install.md) for `npx`, Windows, and API keys.

## ~15 minute first run

| Step | Command | Notes |
| --- | --- | --- |
| 1 | `node --version` | Node **20+** required |
| 2 | `deepvibe init` | Creates `~/.deepvibe/config.toml`, `mcp.json`, `agents/agent/` |
| 3 | *(optional)* Set `OPENAI_API_KEY` | Required for default `--agent` / `--headless` (`openai:gpt-5.4`) |
| 4 | `deepvibe --demo` | Offline TUI — no API keys |
| 5 | `deepvibe --agent` | Real agent with approvals and tools |

Monorepo without a global install:

```bash
pnpm build
node libs/code/dist/cli.mjs init
node libs/code/dist/cli.mjs --demo
# With OPENAI_API_KEY set:
node libs/code/dist/cli.mjs --agent
```

## Features

| Feature | What you get |
| --- | --- |
| **Interactive TUI** | Streaming transcript, tool rows, status bar, slash commands; `deepvibe --demo` works offline |
| **Conversation resume** | `deepvibe --resume`, `deepvibe sessions resume [id]`, SQLite/JSONL sessions under `~/.deepvibe/` |
| **Web search** | Built-in `web_search` (Tavily + `TAVILY_API_KEY`) and `fetch_url`; approval-gated by default |
| **Remote sandboxes** | `--sandbox local\|modal\|deno\|daytona` and `[sandbox]` in config; optional `@langchain/*` packages |
| **Persistent memory** | `AGENTS.md` in project, `~/.deepvibe/`, or per-agent `~/.deepvibe/agents/<name>/`; `deepvibe agents init` |
| **Custom skills** | Agent Skills layout in `./skills/` or `~/.deepvibe/skills/`; `deepvibe skills create <name>`, `--skill` at launch |
| **Headless** | `deepvibe --headless "prompt"` for CI/scripts with `--quiet`, `--stdin`, `--timeout`, `--allow` |
| **Human-in-the-loop** | Interactive approvals for writes, shell, web, and MCP; diff preview; `--allow` / `approvalPolicy` |

## Common commands

```bash
deepvibe --demo                          # default TUI (no keys)
deepvibe --agent                       # agent TUI
deepvibe --resume [session-id]         # resume latest or by id
deepvibe --headless "List files" -q --allow read_file,ls
deepvibe sessions list
deepvibe doctor
deepvibe skills list
deepvibe mcp auth <server>
```

## Configuration

| Path | Purpose |
| --- | --- |
| `~/.deepvibe/config.toml` | Preferred config (see `docs/config.example.toml`) |
| `~/.deepvibe/config.json` | JSON alternative |
| `~/.deepvibe/mcp.json` | MCP servers |
| `~/.deepvibe/sessions.db` | Session metadata (sqlite mode) |
| `~/.deepagents-js/` | Legacy config dir (still read if present) |

`deepvibe init` copies `docs/config.example.toml` and `docs/mcp.example.json`. Details: [docs/config.md](docs/config.md).

## More documentation

| Doc | Topic |
| --- | --- |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones, audit status, v1.0.1+ plan |
| [docs/config.md](docs/config.md) | TOML schema, shell vs tool allow lists |
| [docs/headless.md](docs/headless.md) | CI / scripting mode |
| [docs/sandbox.md](docs/sandbox.md) | Modal, Deno, Daytona |
| [docs/skills.md](docs/skills.md) | SKILL.md layout and CLI |
| [docs/event-contract.md](docs/event-contract.md) | TUI ↔ runtime events |
| [../../docs/install.md](../../docs/install.md) | Global install, Windows |
| [../../docs/migration-from-deepagents-code.md](../../docs/migration-from-deepagents-code.md) | From Python `dcode` / `@deepagents/code` |
| [../../docs/releases/1.0.0.md](../../docs/releases/1.0.0.md) | v1.0.0 changelog (W1–W4) |

## Requirements

- Node.js ≥ 20
- For `--agent`: `OPENAI_API_KEY` by default (`openai:gpt-5.4`); other providers via `deepvibe doctor`
- For `web_search`: `TAVILY_API_KEY`

## License

MIT
