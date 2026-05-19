/**
 * LangSmith tracing support for deepvibe.
 *
 * Reads standard LangChain tracing env vars and, when present, returns a
 * LangChain callback that ships traces to LangSmith.  When env vars are
 * absent the helpers return `undefined` / `[]` so callers degrade silently.
 *
 * Supported env vars (checked in priority order):
 *   LANGCHAIN_API_KEY        – LangSmith API key
 *   LANGSMITH_API_KEY        – alias (checked second)
 *   LANGCHAIN_TRACING_V2     – must be "true" to enable (defaults true when key set)
 *   LANGCHAIN_PROJECT        – project name (default: "deepvibe")
 *   LANGCHAIN_ENDPOINT       – API base URL (default: https://api.smith.langchain.com)
 */

export interface LangSmithConfig {
  enabled: boolean;
  apiKey: string | undefined;
  projectName: string;
  endpoint: string;
}

export function getLangSmithConfig(): LangSmithConfig {
  const apiKey =
    process.env.LANGCHAIN_API_KEY ?? process.env.LANGSMITH_API_KEY;
  const tracingEnv = process.env.LANGCHAIN_TRACING_V2;
  // If a key is set, tracing is on by default (unless explicitly disabled).
  const enabled =
    Boolean(apiKey) && tracingEnv !== "false";
  const projectName =
    process.env.LANGCHAIN_PROJECT ?? "deepvibe";
  const endpoint =
    process.env.LANGCHAIN_ENDPOINT ?? "https://api.smith.langchain.com";

  return { enabled, apiKey, projectName, endpoint };
}

/**
 * Build LangChain callback handlers for LangSmith tracing.
 * Returns an empty array when tracing is disabled so callers can spread it
 * unconditionally: `callbacks: [...buildLangSmithCallbacks()]`.
 *
 * Uses `@langchain/core`'s `LangChainTracer` which reads LANGCHAIN_API_KEY,
 * LANGCHAIN_PROJECT, and LANGCHAIN_ENDPOINT automatically via its built-in
 * client singleton.  No direct `langsmith` import needed here.
 */
export async function buildLangSmithCallbacks(): Promise<object[]> {
  const cfg = getLangSmithConfig();
  if (!cfg.enabled) return [];

  try {
    const { LangChainTracer } = await import(
      "@langchain/core/tracers/tracer_langchain"
    );
    const tracer = new LangChainTracer({ projectName: cfg.projectName });
    return [tracer];
  } catch {
    // @langchain/core's langsmith peer dep not resolvable — degrade silently.
    return [];
  }
}

/**
 * Build a clickable LangSmith trace URL for a given thread / run ID.
 *
 * The URL format mirrors the LangSmith web app's deep-link convention:
 *   https://<host>/o/<org>/projects/p/<project>/r/<runId>
 *
 * Because we don't have the org slug at runtime without an API call, we use
 * the simpler project-search URL that works without it:
 *   https://<host>/public/<project>/r/<runId>   (not reliable)
 *
 * Instead we build the canonical projects URL and let LangSmith redirect:
 *   https://smith.langchain.com/projects/p/<project>?q=<threadId>
 *
 * This matches the Python `get_langsmith_project_name` convention — simplified
 * to avoid an async API call for the org slug.
 */
export function buildTraceUrl(
  threadId: string,
  projectName?: string,
  endpoint?: string,
): string {
  const cfg = getLangSmithConfig();
  const project = projectName ?? cfg.projectName;
  const base = (endpoint ?? cfg.endpoint)
    .replace(/\/$/, "")
    .replace("api.smith.langchain.com", "smith.langchain.com");

  return `${base}/projects/p/${encodeURIComponent(project)}?q=${encodeURIComponent(threadId)}`;
}
