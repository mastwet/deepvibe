import { tool } from "@langchain/core/tools";
import { z } from "zod";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";

export const webSearchSchema = z.object({
  query: z.string().describe("The search query (be specific and detailed)"),
  max_results: z
    .number()
    .int()
    .min(1)
    .max(20)
    .optional()
    .default(5)
    .describe("Number of results to return (default: 5)"),
  topic: z
    .enum(["general", "news", "finance"])
    .optional()
    .default("general")
    .describe(
      'Search topic — "general" for most queries, "news" for current events, "finance" for markets',
    ),
  include_raw_content: z
    .boolean()
    .optional()
    .default(false)
    .describe("Include full page content (uses more tokens)"),
});

export type WebSearchInput = z.infer<typeof webSearchSchema>;

export type WebSearchDeps = {
  apiKey?: string;
  fetchFn?: typeof fetch;
};

/**
 * Tavily web search. Returns structured results or a clear error when unconfigured.
 */
export async function webSearch(
  input: WebSearchInput,
  deps: WebSearchDeps = {},
): Promise<Record<string, unknown>> {
  const { query, max_results, topic, include_raw_content } = input;
  const apiKey = deps.apiKey ?? process.env.TAVILY_API_KEY;

  if (!apiKey?.trim()) {
    return {
      error:
        "Tavily API key not configured. Please set TAVILY_API_KEY environment variable.",
      query,
    };
  }

  const fetchFn = deps.fetchFn ?? fetch;

  try {
    const response = await fetchFn(TAVILY_SEARCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results,
        topic,
        include_raw_content,
      }),
    });

    const body = (await response.json()) as Record<string, unknown>;

    if (!response.ok) {
      const detail =
        typeof body.detail === "string"
          ? body.detail
          : typeof body.error === "string"
            ? body.error
            : response.statusText;
      return { error: `Web search error: ${detail}`, query };
    }

    return { ...body, query };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { error: `Web search error: ${message}`, query };
  }
}

export const webSearchTool = tool(
  async (input) => webSearch(input),
  {
    name: "web_search",
    description: `Search the web using Tavily for current information and documentation.

Returns structured results with title, url, content excerpt, and relevance score.
After receiving results, synthesize the information into a natural response for the user.`,
    schema: webSearchSchema,
  },
);
