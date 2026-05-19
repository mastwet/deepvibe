# Observability

deepvibe ships with built-in LangSmith tracing support that becomes active
when the required environment variables are present.  Without them the agent
runs normally — no errors, no warnings.

## LangSmith tracing

[LangSmith](https://smith.langchain.com) is the LangChain observability
platform.  It shows every LLM call, tool invocation, token count, and
latency for a run — useful for debugging prompts and tool flows.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `LANGCHAIN_API_KEY` | yes (or alias) | LangSmith API key from [smith.langchain.com](https://smith.langchain.com/settings) |
| `LANGSMITH_API_KEY` | alias for above | Accepted when `LANGCHAIN_API_KEY` is not set |
| `LANGCHAIN_TRACING_V2` | optional | Set to `"false"` to disable even when a key is present. Defaults to `"true"` when a key is set |
| `LANGCHAIN_PROJECT` | optional | Project name in LangSmith (default: `deepvibe`) |
| `LANGCHAIN_ENDPOINT` | optional | API base URL (default: `https://api.smith.langchain.com`) |

### Quick start

```bash
export LANGCHAIN_API_KEY=ls__...
export LANGCHAIN_PROJECT=my-project   # optional, defaults to "deepvibe"
deepvibe
```

Run the agent as usual.  Each completed turn emits a trace to LangSmith.

### Trace URL

After each completed turn the TUI status bar shows **`trace ↗`** when
LangSmith is enabled.  The full URL is available via the `/session` command:

```
/session
Session: <uuid>
cwd: /path/to/project
model: openai:gpt-5.4
status: completed
trace: https://smith.langchain.com/projects/p/deepvibe?q=<thread-id>
```

### Doctor check

```bash
deepvibe doctor
```

The `doctor` command shows the current LangSmith tracing status:

```
LangSmith tracing: enabled (project: deepvibe)
# or when no key is set:
LangSmith tracing: disabled (set LANGCHAIN_API_KEY or LANGSMITH_API_KEY to enable)
```

### Silent degradation

- No `langsmith` package installed → tracing silently disabled.
- No API key set → tracing silently disabled.
- Invalid key → LangSmith rejects traces but the agent run is unaffected.

### Architecture

| File | Role |
|---|---|
| `src/observability/langsmith.ts` | Config reader, callback factory, trace URL builder |
| `src/runtime/agent-runtime.ts` | Initialises callbacks in `ensureAgent()`, passes them in stream config, emits `traceUrl` on completion |
| `src/runtime/events.ts` | `runtime.status` event carries optional `traceUrl` |
| `src/runtime/reducer.ts` | `UIState.traceUrl` updated on each `runtime.status` event |
| `src/tui/components/StatusBar.tsx` | Renders `trace ↗` badge when `traceUrl` is set |
| `src/tui/slash-commands.ts` | `/session` output includes `trace:` line |
| `src/cli/commands.ts` | `deepvibe doctor` shows tracing on/off |
