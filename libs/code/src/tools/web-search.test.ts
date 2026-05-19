import { afterEach, describe, expect, it, vi } from "vitest";
import { webSearch } from "./web-search.js";

describe("webSearch", () => {
  const originalKey = process.env.TAVILY_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.TAVILY_API_KEY;
    } else {
      process.env.TAVILY_API_KEY = originalKey;
    }
    vi.restoreAllMocks();
  });

  it("returns clear error when TAVILY_API_KEY is missing", async () => {
    delete process.env.TAVILY_API_KEY;
    const result = await webSearch({
      query: "vitest testing",
      max_results: 5,
      topic: "general",
      include_raw_content: false,
    });
    expect(result.error).toContain("TAVILY_API_KEY");
    expect(result.query).toBe("vitest testing");
  });

  it("returns structured Tavily results when API key is set", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [
          {
            title: "Example",
            url: "https://example.com",
            content: "An example domain",
            score: 0.9,
          },
        ],
      }),
    });

    const result = await webSearch(
      {
        query: "example domain",
        max_results: 3,
        topic: "general",
        include_raw_content: false,
      },
      { apiKey: "tvly-test", fetchFn: mockFetch as typeof fetch },
    );

    expect(result.error).toBeUndefined();
    expect(result.results).toHaveLength(1);
    expect(result.query).toBe("example domain");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://api.tavily.com/search",
      expect.objectContaining({ method: "POST" }),
    );
    const body = JSON.parse(
      String(mockFetch.mock.calls[0]?.[1]?.body),
    ) as Record<string, unknown>;
    expect(body.api_key).toBe("tvly-test");
    expect(body.query).toBe("example domain");
  });

  it("returns error payload on HTTP failure", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      statusText: "Unauthorized",
      json: async () => ({ error: "Invalid API key" }),
    });

    const result = await webSearch(
      {
        query: "fail",
        max_results: 5,
        topic: "general",
        include_raw_content: false,
      },
      { apiKey: "bad-key", fetchFn: mockFetch as typeof fetch },
    );

    expect(result.error).toContain("Invalid API key");
    expect(result.query).toBe("fail");
  });
});
