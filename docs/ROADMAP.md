# deepvibe roadmap

Living plan for **`@deepvibe/code`** (`deepvibe` CLI) vs Python **`deepagents-code`** (`dcode`).  
Last updated from the **full-version audit** (post W4 / in-repo `1.0.0`).

**Package:** `libs/code` · **Binary:** `deepvibe` · **Config:** `~/.deepvibe/`

---

## 1. Executive summary

| Dimension | Status |
|-----------|--------|
| **W1–W4 (v0.2 → v1.0) in-repo** | **Code-complete** — models, web tools, headless, agents, skills, sessions/threads, sandbox registry, TUI+HITL, LangSmith hooks, migration docs, integration tests |
| **README 8 product bullets** | **8/8** documented (remote sandboxes: 3 providers are **stubs**) |
| **TUI checklist (H1–H7)** | **~79%** (target was ≥70% for v1.0) |
| **Full Python `dcode` surface** | **~62%** (core agent ~85–90%; CLI/TUI/ecosystem long tail) |
| **npm publish** | **Unblocked in-repo** — `@hermes/ink` bundled via tsdown; manual `npm publish` still required ([`libs/code/RELEASE.md`](../libs/code/RELEASE.md)) |

**Next focus:** **v1.0.1 post-release closure** (publish + P3 gaps), then **v1.1** execution/model depth, **v1.2** ops/CI, **v2.0** optional server mode (RFC only until approved).

---

## 2. Milestone train (completed)

| Milestone | Version | Status | Notes |
|-----------|---------|--------|-------|
| **W1** Model + web + headless | v0.2 | ✅ Done | [`libs/code/docs/releases/v0.2-w1.md`](../libs/code/docs/releases/v0.2-w1.md) |
| **W2** Agents + skills + threads | v0.3 | ✅ Done | sessions alias, filters, `--json` on list |
| **W3** Sandbox + TOML + integration | v0.4 | ✅ Done | [`libs/code/docs/releases/v0.4-w3.md`](../libs/code/docs/releases/v0.4-w3.md) |
| **W4** Docs + LangSmith + TUI polish | v1.0.0 | ✅ Mostly | [`libs/code/docs/releases/v1.0-w4.md`](../libs/code/docs/releases/v1.0-w4.md); publish manual |

Monorepo root `package.json` may still be `0.1.0` private — **release truth** is `libs/code/package.json` **`1.0.0`**.

---

## 3. Stream status (audit snapshot)

| Stream | Theme | Status | Main gaps |
|--------|-------|--------|-----------|
| **A** | Model | ✅ | Google / Gemini / Ollama not in registry |
| **B** | Web | ✅ | TUI: `ToolRow` vs `ThinkingTree` layout polish |
| **C** | Headless | ✅ | `--json` on `--headless` (v1.0.1) |
| **D** | Agents | ✅ | Rich profile metadata (YAML description) partial |
| **E** | Threads | ✅ | — |
| **F** | Skills | ✅ | — |
| **G** | Sandbox | ⚠️ | **langsmith / runloop / agentcore** stubs only |
| **H** | TUI | ⚠️ | v1.0.1: completion, clipboard, notify, ask_user, StatusBar trace — done; ToolRow layout polish remains |
| **I** | Ship | ⚠️ | npm publish blocked; E2E real API optional/skipped |

Evidence anchors: `libs/code/src/model/resolve.ts`, `tools/builtin-web-tools.ts`, `cli/threads.ts`, `sandbox/providers/stubs.ts`, `observability/langsmith.ts`.

---

## 4. README eight items

| # | Item | Verdict |
|---|------|---------|
| 1 | Interactive TUI | ✅ PASS |
| 2 | Conversation resume | ✅ PASS |
| 3 | Web search | ✅ PASS |
| 4 | Remote sandboxes | ⚠️ PASS* (*stubs for 3 providers*) |
| 5 | Persistent memory | ✅ PASS |
| 6 | Custom skills | ✅ PASS |
| 7 | Headless | ✅ PASS |
| 8 | Human-in-the-loop | ✅ PASS |

---

## 5. v1.0.1 — Post-release closure (in progress → **code-complete**)

**Goal:** Close **distribution** and **documented-but-missing** P3 items without re-opening W1–W4.

| Day | Track | Deliverable | Status |
|-----|-------|-------------|--------|
| 1–2 | **PUBLISH** | Bundle `@hermes/ink` in tsdown; `npm publish` + smoke `npx @deepvibe/code@1.0.1 doctor` | ✅ bundle · ⏳ manual publish |
| 2 | **HEADLESS** | `--json` on `--headless` + tests + smoke | ✅ |
| 3 | **OBS-TUI** | `traceUrl` in `StatusBar.tsx` | ✅ |
| 4 | **TUI** | Composer slash / model / skill Tab completion | ✅ |
| 5 | **AGENT-UX** | `user.question.*` events + `AskUserPrompt` | ✅ |
| 6 | **TUI** | Clipboard (Ctrl+Y); notify on complete/approve | ✅ |
| 7 | **PROCESS** | `smoke-release` + headless JSON smoke | ✅ |

**Gate:** `pnpm test` · `pnpm test:integration` · `pnpm build` · release smoke · one manual `--agent` session.

---

## 6. v1.1 — Depth (4–6 weeks, parallel-friendly)

| ID | Theme | Scope | Rationale |
|----|-------|-------|-----------|
| 1.1a | **Sandbox real** | Implement **one** of: LangSmith sandbox, **or** runloop (replace stub) | README item 4 long tail |
| 1.1b | **Providers** | `google:` (Gemini) via `@langchain/google-genai` | Most requested after OpenAI |
| 1.1c | **Sandbox ops** | `--sandbox-id`, `--sandbox-setup` | Python CLI parity |
| 1.1d | **Agent profiles** | Optional `agent.json` description / model override per profile | D stream partial |
| 1.1e | **TUI** | `ToolRow` in main transcript **or** unify with `ThinkingTree` | B stream partial |
| 1.1f | **E2E** | CI nightly job with `E2E_API_KEY` (skipped on PRs) | Ship stream confidence |

---

## 7. v1.2 — Operations & scripting

| ID | Theme |
|----|-------|
| 1.2a | Global **`--json`** for `agents`, `skills`, `doctor`, `update` |
| 1.2b | **`deepvibe update --install`** (opt-in flag only) |
| 1.2c | **runloop / agentcore** second sandbox (if 1.1a picked LangSmith first) |
| 1.2d | Provider expansion: Ollama / OpenRouter (optional extras) |
| 1.2e | **Notification center** (configurable; not just one-shot banners) |

---

## 8. v2.0 — Strategic (RFC before code)

| Item | Notes |
|------|-------|
| **LangGraph SDK / server mode** | Python client–server; large architectural bet |
| **ACP** (`deepagents-acp`) | Evaluate JS equivalent |
| **Default entry** | Today `--demo` default vs Python often implying live agent — document only unless product changes |

**Non-goals (unchanged):** Hermes gateway, messaging platforms, dashboard, personalities/cron.

---

## 9. Top blockers (from audit)

1. **npm publish** — manual step after local `npm pack` verify
2. ~~Headless `--json`~~ (v1.0.1)
3. ~~Composer completion~~ (v1.0.1)
4. ~~Clipboard~~ (v1.0.1)
5. ~~Run notifications~~ (v1.0.1)
6. ~~`ask_user` UI~~ (v1.0.1)
7. ~~StatusBar LangSmith trace~~ (v1.0.1)
8. **Sandbox stubs** (langsmith / runloop / agentcore)
9. **Broader model providers**
10. **E2E** mostly mocked / skipped

---

## 10. Completion estimates

| Scope | % | Note |
|-------|---|------|
| Phase 3 polish vs original plan | **~82%** | Up from ~65% pre-W4 |
| Full Python `dcode` product | **~62%** | |
| v0.2–v1.0 train (in-repo) | **~95%** | Publish is the main external gap |
| TUI H1–H7 | **~79%** | |

---

## 11. Documentation index

| Doc | Purpose |
|-----|---------|
| [libs/code/README.md](../libs/code/README.md) | User-facing features |
| [libs/code/RELEASE.md](../libs/code/RELEASE.md) | Manual npm publish |
| [migration-from-deepagents-code.md](migration-from-deepagents-code.md) | From Python `dcode` |
| [releases/1.0.0.md](releases/1.0.0.md) | W1–W4 changelog |
| [libs/code/docs/releases/v0.2-w1.md](../libs/code/docs/releases/v0.2-w1.md) | W1 |
| [libs/code/docs/releases/v0.4-w3.md](../libs/code/docs/releases/v0.4-w3.md) | W3 |
| [libs/code/docs/releases/v1.0-w4.md](../libs/code/docs/releases/v1.0-w4.md) | W4 |

---

## 12. How to use this roadmap

- **Ultrawork / parallel workers:** Pick rows from **§5** (v1.0.1) or **§6** (v1.1); one stream per branch; INTEGRATE merges `cli.ts` / `package.json` last.
- **Product priority fork:**
  - **Ship to npm** → §5 PUBLISH first
  - **Internal daily driver** → §5 ask_user + completion + clipboard
  - **Parity with dcode** → §6 sandbox + §7 global JSON

Update this file when a milestone ships; keep release notes in `docs/releases/` and `libs/code/docs/releases/`.
