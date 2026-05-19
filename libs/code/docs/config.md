# Configuration

deepvibe reads user config from `~/.deepvibe/` (legacy: `~/.deepagents-js/`).

## File priority

1. `config.toml` (preferred for new installs)
2. `config.json`

TOML wins when both exist in the same directory.

## Example `config.toml`

`deepvibe init` copies [`config.example.toml`](./config.example.toml) to `~/.deepvibe/config.toml`. Minimal excerpt:

```toml
defaultModel = "openai:gpt-5.4"
approvalPolicy = "interactive"
sessionStorage = "sqlite"
mcpConfigPath = "~/.deepvibe/mcp.json"

[sandbox]
provider = "local"

[shell]
allowList = "recommended"

[approval]
policy = "interactive"
```

See the full example file for providers, summarization, and sandbox provider blocks.

## Model providers

Models use `provider:model` refs (e.g. `deepseek:deepseek-chat`, `dashscope:qwen-plus`). Pick one in the TUI with `/model`.

| Provider | Env key | Default base URL (override in config) |
|----------|---------|--------------------------------------|
| `anthropic` | `ANTHROPIC_API_KEY` | — |
| `openai` | `OPENAI_API_KEY` | — |
| `deepseek` | `DEEPSEEK_API_KEY` | `https://api.deepseek.com/v1` |
| `dashscope` | `DASHSCOPE_API_KEY` | DashScope compatible mode |
| `zhipu` | `ZHIPU_API_KEY` | 智谱 Open API |
| `moonshot` | `MOONSHOT_API_KEY` | Kimi API |
| `baidu` | `QIANFAN_API_KEY` | 千帆 OpenAI-compatible |
| `doubao` | `ARK_API_KEY` | 火山方舟 |
| `minimax` | `MINIMAX_API_KEY` | MiniMax Open API |
| `hunyuan` | `HUNYUAN_API_KEY` | 腾讯混元 |

Set `apiKey` under `[providers.<name>]` in `config.toml`, or use the env var.

### API endpoint (OpenAI & Anthropic)

| Provider | Config keys | Environment |
|----------|-------------|-------------|
| `openai` | `baseURL` or `endpoint` under `[providers.openai]` | `OPENAI_BASE_URL` |
| `anthropic` | `baseURL` or `endpoint` under `[providers.anthropic]` | `ANTHROPIC_BASE_URL` |

Use these for official API proxies, Azure OpenAI, or private gateways. Domestic providers also support optional `baseURL` (see table above).

In the TUI: `/model` then press **E** to edit OpenAI / Anthropic endpoints (saved to `config.toml`).

Optional per-provider model env vars: `DEEPSEEK_MODEL`, `DASHSCOPE_MODEL`, `ZHIPU_MODEL`, etc. (bare name or `provider:model`).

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
