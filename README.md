# deepvibe

Monorepo for **deepvibe** — a terminal coding agent with a Hermes-inspired TUI, built on [deepagents](https://www.npmjs.com/package/deepagents).

## Start here

All product documentation, install steps, and the 15-minute quick start live in the CLI package:

**→ [libs/code/README.md](./libs/code/README.md)**

| Topic | Doc |
| --- | --- |
| Install (npm / pnpm / npx / Windows) | [docs/install.md](./docs/install.md) |
| Migrate from `dcode` / `@deepagents/code` | [docs/migration-from-deepagents-code.md](./docs/migration-from-deepagents-code.md) |
| v1.0.0 changelog (W1–W4) | [docs/releases/1.0.0.md](./docs/releases/1.0.0.md) |

## Monorepo quick start

```bash
pnpm install
pnpm build
pnpm --filter @deepvibe/code exec deepvibe init
pnpm demo
```

Agent mode (needs `OPENAI_API_KEY` for default `openai:gpt-5.4`):

```bash
pnpm --filter @deepvibe/code exec deepvibe --agent
```

## Packages

| Package | CLI | Role |
| --- | --- | --- |
| `@deepvibe/code` | `deepvibe` | Product CLI, TUI, sessions, config (`libs/code`) |
| `@hermes/ink` | — | Shared Ink UI primitives |

## Requirements

Node.js ≥ 20 · pnpm 10+ (see `packageManager` in root `package.json`)
