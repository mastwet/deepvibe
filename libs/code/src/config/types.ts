import type { SandboxConfig } from "../sandbox/types.js";
import type { ProvidersConfig } from "../model/types.js";

/** Shell command allow list for `execute` tool (config `[shell]` / CLI). */
export type ShellAllowList = "recommended" | "all" | string[];

/** USD per 1M tokens. */
export interface ModelPricing {
  inputPerMillion: number;
  outputPerMillion: number;
}

export type SessionStorageMode = "json" | "sqlite";

/** Local config schema (Phase 2). Path: ~/.deepvibe/config.json (legacy: ~/.deepagents-js/) */
export interface DeepAgentsCodeConfig {
  /** Provider-prefixed id, e.g. `anthropic:claude-sonnet-4-20250514`. */
  defaultModel?: string;
  /** Per-provider options (API keys still come from env by default). */
  providers?: ProvidersConfig;
  theme?: "dark" | "light";
  approvalPolicy?: "interactive" | "allowlist";
  /** Session metadata: `sqlite` (default for new installs) or legacy `json` files. */
  sessionStorage?: SessionStorageMode;
  /** Directory for JSONL transcripts (and legacy JSON session files). */
  sessionStoragePath?: string;
  /** SQLite session database (default: ~/.deepvibe/sessions.db). */
  sessionDatabasePath?: string;
  /** LangGraph checkpoint SQLite DB (default: ~/.deepvibe/checkpoints.db). */
  checkpointDatabasePath?: string;
  mcpConfigPath?: string;
  sandbox?: SandboxConfig;
  /** Shell command policy for the execute tool. */
  shell?: {
    allowList?: ShellAllowList;
  };
  /**
   * Agent-thread summarization uses deepagents built-in middleware (always on).
   * This block is for documentation and future tuning.
   */
  summarization?: {
    /** Set false to use deepagents default summarization only (no custom trigger/keep). */
    enabled?: boolean;
    trigger?: {
      type: "messages" | "tokens" | "fraction";
      value: number;
    };
    keep?: {
      type: "messages" | "tokens" | "fraction";
      value: number;
    };
  };
  /** Optional per-model pricing overrides for cost estimates in the TUI. */
  modelPricing?: Record<string, ModelPricing>;
  /** User agent profile preferences (`~/.deepvibe/agents/<name>/`). */
  agents?: {
    /** Sticky default from TUI agent picker (Ctrl+S). */
    default?: string;
    /** Most recently selected agent profile. */
    recent?: string;
  };
}
