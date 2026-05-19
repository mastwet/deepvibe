# Sandboxes

Execution backends isolate file and shell operations from your host machine.

## Providers

| Provider | Status | Package | Credentials |
|----------|--------|---------|-------------|
| `local` | built-in | — | — |
| `modal` | optional | `@langchain/modal` | `MODAL_TOKEN_ID`, `MODAL_TOKEN_SECRET` |
| `deno` | optional | `@langchain/deno` | `DENO_DEPLOY_TOKEN` |
| `daytona` | optional | `@langchain/daytona` | `DAYTONA_API_KEY` |
| `langsmith` | stub | — | planned |
| `runloop` | stub | — | planned |
| `agentcore` | stub | — | planned |

## Usage

```bash
deepvibe --sandbox local
deepvibe --sandbox daytona --agent
DEEPAGENTS_SANDBOX=modal deepvibe --headless "run tests"
```

Config:

```toml
[sandbox]
provider = "daytona"

[sandbox.daytona]
timeout = 1800
language = "typescript"
```

## Install optional packages

```bash
pnpm add @langchain/modal @langchain/deno @langchain/daytona
```

Run `deepvibe doctor` to see which optional packages are installed and credential status.

## Daytona integration test (real network)

When `DAYTONA_API_KEY` is set and `@langchain/daytona` is installed, the integration suite can create a real Daytona sandbox:

```bash
# Windows PowerShell
$env:DAYTONA_API_KEY = "your-key"
pnpm --filter @deepvibe/code test:integration

# Or run only the Daytona test
pnpm --filter @deepvibe/code exec vitest run --config vitest.integration.config.ts src/sandbox/daytona.sandbox.int.test.ts
```

Without credentials, the test is skipped via `describe.skipIf` (CI-safe). Unit tests (`pnpm test`) exclude `*.int.test.ts` so network tests only run under `test:integration`.
