# Headless mode (CI / scripts)

Run the agent without the TUI. Output is suitable for piping and automation.

## Examples

```bash
# Final answer only (no streaming, no tool noise on stdout)
deepvibe --headless "say hi" --quiet

# Prompt from stdin
echo "summarize README" | deepvibe --headless --stdin -q

# Time limit (exit 124 on timeout, same as GNU timeout)
deepvibe --headless "long task" --timeout 120

# Machine-readable output (events + final assistant text)
deepvibe --headless "summarize README" --json

# Cap agent iterations (coarse: counts assistant completions)
deepvibe --headless "explore repo" --max-turns 3 -q

# Allow tools without prompts
deepvibe --headless "run tests" --allow bash,read_file -q
```

## Exit codes

| Code | Meaning |
|------|---------|
| 0 | Run completed |
| 1 | Failed, interrupted, or CLI error |
| 124 | `--timeout` elapsed |

## Flags

| Flag | Description |
|------|-------------|
| `-q`, `--quiet` | Only final assistant text on stdout |
| `--no-stream` | Buffer each assistant message, then write once |
| `--max-turns N` | Stop after N assistant completions |
| `--timeout SECONDS` | Abort with exit 124 |
| `--stdin` | Read prompt from stdin |
| `--model ID` | Model override (requires API key) |

Requires `OPENAI_API_KEY` (default `openai:gpt-5.4`) unless using a mocked runtime in tests.
