import { parse } from "smol-toml";
import type { SandboxProvider } from "../sandbox/types.js";
import type { DeepAgentsCodeConfig, ShellAllowList } from "./types.js";

/**
 * Parse TOML config text into the JSON config shape used by the loader.
 */
export function parseConfigToml(raw: string): DeepAgentsCodeConfig {
  const doc = parse(raw) as Record<string, unknown>;
  const out: DeepAgentsCodeConfig = {};

  if (typeof doc.defaultModel === "string") {
    out.defaultModel = doc.defaultModel;
  }
  if (doc.providers && typeof doc.providers === "object") {
    out.providers = doc.providers as DeepAgentsCodeConfig["providers"];
  }
  if (doc.theme === "dark" || doc.theme === "light") {
    out.theme = doc.theme;
  }
  if (
    doc.approvalPolicy === "interactive" ||
    doc.approvalPolicy === "allowlist"
  ) {
    out.approvalPolicy = doc.approvalPolicy;
  }
  if (doc.sessionStorage === "json" || doc.sessionStorage === "sqlite") {
    out.sessionStorage = doc.sessionStorage;
  }
  if (typeof doc.sessionStoragePath === "string") {
    out.sessionStoragePath = doc.sessionStoragePath;
  }
  if (typeof doc.sessionDatabasePath === "string") {
    out.sessionDatabasePath = doc.sessionDatabasePath;
  }
  if (typeof doc.checkpointDatabasePath === "string") {
    out.checkpointDatabasePath = doc.checkpointDatabasePath;
  }
  if (typeof doc.mcpConfigPath === "string") {
    out.mcpConfigPath = doc.mcpConfigPath;
  }

  const sandbox = doc.sandbox;
  if (sandbox && typeof sandbox === "object") {
    const s = sandbox as Record<string, unknown>;
    out.sandbox = {
      ...(typeof s.provider === "string"
        ? { provider: s.provider as SandboxProvider }
        : {}),
      ...(s.modal && typeof s.modal === "object"
        ? {
            modal: s.modal as NonNullable<
              DeepAgentsCodeConfig["sandbox"]
            >["modal"],
          }
        : {}),
      ...(s.deno && typeof s.deno === "object"
        ? {
            deno: s.deno as NonNullable<
              DeepAgentsCodeConfig["sandbox"]
            >["deno"],
          }
        : {}),
      ...(s.daytona && typeof s.daytona === "object"
        ? {
            daytona: s.daytona as NonNullable<
              DeepAgentsCodeConfig["sandbox"]
            >["daytona"],
          }
        : {}),
    };
  }

  const shell = doc.shell;
  if (shell && typeof shell === "object") {
    const sh = shell as Record<string, unknown>;
    if (sh.allowList !== undefined) {
      out.shell = { allowList: normalizeShellAllowList(sh.allowList) };
    }
  }

  const approval = doc.approval;
  if (approval && typeof approval === "object") {
    const a = approval as Record<string, unknown>;
    if (a.policy === "interactive" || a.policy === "allowlist") {
      out.approvalPolicy = a.policy;
    }
  }

  if (doc.agents && typeof doc.agents === "object") {
    out.agents = doc.agents as DeepAgentsCodeConfig["agents"];
  }
  if (doc.summarization && typeof doc.summarization === "object") {
    out.summarization =
      doc.summarization as DeepAgentsCodeConfig["summarization"];
  }
  if (doc.modelPricing && typeof doc.modelPricing === "object") {
    out.modelPricing =
      doc.modelPricing as DeepAgentsCodeConfig["modelPricing"];
  }

  return out;
}

export function normalizeShellAllowList(value: unknown): ShellAllowList {
  if (value === "recommended" || value === "all") return value;
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return "recommended";
}
