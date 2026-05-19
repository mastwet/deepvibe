import { tool } from "@langchain/core/tools";
import { z } from "zod";

const DEFAULT_TIMEOUT_SEC = 30;
const MAX_BODY_CHARS = 100_000;
const USER_AGENT = "Mozilla/5.0 (compatible; DeepVibe/1.0)";

export const fetchUrlSchema = z.object({
  url: z.string().url().describe("The URL to fetch (must be http or https)"),
  timeout: z
    .number()
    .int()
    .min(1)
    .max(120)
    .optional()
    .default(DEFAULT_TIMEOUT_SEC)
    .describe("Request timeout in seconds (default: 30)"),
});

export type FetchUrlInput = z.infer<typeof fetchUrlSchema>;

export type FetchUrlDeps = {
  fetchFn?: typeof fetch;
};

export class UrlValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UrlValidationError";
  }
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local")
  ) {
    return true;
  }

  const ipMatch = /^\[?([^\]]+)\]?$/.exec(hostname);
  const host = ipMatch?.[1] ?? hostname;

  if (host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") {
    return true;
  }

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const [, a, b] = ipv4.map(Number);
    if (a === 10) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 127) return true;
  }

  return false;
}

export function validateFetchUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new UrlValidationError(`Invalid URL: ${url}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UrlValidationError(
      `URL scheme not allowed: ${parsed.protocol.replace(":", "")} (must be http or https)`,
    );
  }

  if (!parsed.hostname) {
    throw new UrlValidationError("URL is missing a hostname");
  }

  if (isBlockedHostname(parsed.hostname)) {
    throw new UrlValidationError(
      `URL hostname ${parsed.hostname} resolves to a blocked address (private, loopback, or link-local)`,
    );
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateContent(text: string, maxChars = MAX_BODY_CHARS): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[truncated at ${maxChars} characters]`;
}

/**
 * Fetch a URL and return markdown-oriented text with metadata.
 */
export async function fetchUrl(
  input: FetchUrlInput,
  deps: FetchUrlDeps = {},
): Promise<Record<string, unknown>> {
  const { url } = input;
  const timeout = input.timeout ?? DEFAULT_TIMEOUT_SEC;
  const fetchFn = deps.fetchFn ?? fetch;

  try {
    validateFetchUrl(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      error: `Fetch URL error: ${message}`,
      url,
      category: "validation",
    };
  }

  try {
    const response = await fetchFn(url, {
      method: "GET",
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/json,text/plain,*/*" },
      signal: AbortSignal.timeout(timeout * 1000),
      redirect: "follow",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const raw = await response.text();
    const isHtml = contentType.includes("text/html") || raw.trimStart().startsWith("<");
    const markdown_content = truncateContent(isHtml ? stripHtml(raw) : raw);

    if (!response.ok) {
      return {
        error: `Fetch URL error: HTTP ${response.status}`,
        url: response.url || url,
        status_code: response.status,
        category: "http",
      };
    }

    return {
      url: response.url || url,
      markdown_content,
      status_code: response.status,
      content_length: markdown_content.length,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      error: `Fetch URL error: ${message}`,
      url,
      category: "network",
    };
  }
}

export const fetchUrlTool = tool(async (input) => fetchUrl(input), {
  name: "fetch_url",
  description: `Fetch content from a URL and convert HTML to readable text.

Returns url, markdown_content, status_code, and content_length.
Synthesize the content into a helpful response for the user.`,
  schema: fetchUrlSchema,
});
