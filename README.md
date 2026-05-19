# deepvibe

Terminal coding agent with a Hermes-inspired TUI, built on [deepagents](https://www.npmjs.com/package/deepagents).

## Quick start

```bash
pnpm install
pnpm build
deepvibe init          # first-time ~/.deepvibe setup (reads legacy ~/.deepagents-js if present)
pnpm demo              # offline demo TUI (default)
pnpm --filter @deepvibe/code exec deepvibe --agent   # real agent (ANTHROPIC_API_KEY)
```

After `pnpm build`, the `deepvibe` binary is available via `pnpm --filter @deepvibe/code exec deepvibe …` or `node libs/code/dist/cli.mjs`.

### Headless (CI / scripting)

```bash
deepvibe --headless "List files in the project" --allow read_file,ls
```

### Sessions & diagnostics

```bash
deepvibe sessions list
deepvibe sessions resume [session-id]   # agent TUI, latest if id omitted
deepvibe --resume                      # shorthand for latest session
deepvibe sessions export <session-id>
deepvibe sessions compact <session-id>
deepvibe doctor
```

Copy example configs to `~/.deepvibe/` (or keep using `~/.deepagents-js/`):

- `libs/code/docs/mcp.example.json` → `mcp.json` (MCP tools; trust prompt on first `--agent` run)
- `libs/code/docs/config.example.json` → `config.json` (sandbox, model, paths)

### Remote sandbox

```bash
# Modal (needs MODAL_TOKEN_ID + MODAL_TOKEN_SECRET)
deepvibe --agent --sandbox modal

# Deno Deploy (needs DENO_DEPLOY_TOKEN)
deepvibe --agent --sandbox deno
```

Optional packages: `@langchain/modal`, `@langchain/deno` (installed via `pnpm install` optional deps).

### LLM session summary

```bash
deepvibe sessions compact <session-id> --llm
deepvibe sessions compact <session-id> --replace   # backup + replace transcript
```

Long agent threads auto-summarize via **deepagents** built-in middleware; the TUI shows `session.summarized` when context is compressed.

```bash
deepvibe agents init              # AGENTS.md in cwd
deepvibe doctor                   # env + npm update check
```

`task` subagents show live nested output on the tool row; token usage includes an estimated USD cost (configurable via `modelPricing` in config).

### Summarization, MCP OAuth, diff preview

Configure agent-thread summarization in `~/.deepagents-js/config.json`:

```json
"summarization": {
  "trigger": { "type": "fraction", "value": 0.85 },
  "keep": { "type": "messages", "value": 25 }
}
```

HTTP MCP servers with OAuth (`libs/code/docs/mcp.example.json`):

```bash
deepvibe mcp auth remote-api
```

Approvals show a colored unified diff for `write_file`, `edit_file`, and `execute`. On Windows use **Ctrl+Enter** for multiline input (Shift+Enter elsewhere).

Config: `~/.deepvibe/config.json` · Sessions: `~/.deepvibe/sessions/` · MCP: `~/.deepvibe/mcp.json`

Agent mode uses **real LangGraph message streaming** (no duplicate `invoke` per turn) and reads HITL interrupts from `graph.getState()`.

## Packages

| Package | CLI | Description |
| --- | --- | --- |
| `@deepvibe/code` | `deepvibe` | TUI, runtime controller, demo & agent modes |

## Docs

- [Event contract](libs/code/docs/event-contract.md)

## Reference

Implementation plan: `refer/deepagentsjs/docs/deepagent-code-js-implementation-plan.md`
