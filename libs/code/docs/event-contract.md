# TUI Event Contract

DeepAgent Code JS uses a normalized event stream between the **runtime** and **TUI**. The UI never reads LangGraph or provider internals directly.

## Event types

| Type | Purpose |
| --- | --- |
| `session.started` | New session; includes `sessionId`, `cwd`, optional `model` |
| `session.resumed` | Resume existing session |
| `user.message` | User transcript line |
| `assistant.delta` | Streaming assistant token(s) |
| `assistant.completed` | Assistant message finished |
| `tool.started` | Tool invocation began |
| `tool.delta` | Streaming tool output |
| `tool.completed` | Tool finished successfully |
| `tool.failed` | Tool failed |
| `approval.requested` | Runtime blocked for approval |
| `approval.resolved` | User or policy resolved approval |
| `runtime.status` | `idle` \| `loading` \| `running` \| `interrupted` \| `failed` \| `completed` |
| `runtime.error` | Fatal or recoverable error message |
| `runtime.usage` | Token counts for status bar |
| `mcp.trust.requested` | MCP config needs user trust |
| `mcp.trust.resolved` | User trusted or denied MCP config |
| `session.summarized` | deepagents middleware compressed context (offloaded history optional) |
| `subagent.started` | `task` tool spawned a subagent (linked to parent tool row) |
| `subagent.delta` | Streaming text from subagent subgraph |
| `subagent.completed` | Subagent finished successfully |
| `subagent.failed` | Subagent run failed |

All events may include `timestamp` (ms). The runtime controller stamps events if omitted.

## User commands (TUI → runtime)

| Command | Description |
| --- | --- |
| `user.submit` | Send composer text |
| `user.interrupt` | Cancel active run (`Ctrl+C` while running) |
| `approval.resolve` | `approve` \| `reject` \| `always` |
| `session.quit` | Tear down session and exit |
| `mcp.trust.resolve` | Trust or deny MCP config (`trusted: boolean`) |

## State model

`reduceUIState(state, event)` in `src/runtime/reducer.ts` is the single source of UI truth. Local-only UI state (composer buffer, command palette, selected tool row) lives in `useAppState`.

## Runtimes

| Runtime | CLI | Description |
| --- | --- | --- |
| `DemoRuntime` | `deepvibe` / `deepvibe --demo` | Deterministic events, no API keys |
| `AgentRuntime` | `deepvibe --agent` | `createDeepAgent` + HITL approvals + sessions |

Replacing the runtime must not require TUI rewrites if events stay stable.
