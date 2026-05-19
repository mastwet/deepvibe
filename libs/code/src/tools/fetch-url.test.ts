import { describe, expect, it, vi } from "vitest";
import { fetchUrl, validateFetchUrl, UrlValidationError } from "./fetch-url.js";

describe("validateFetchUrl", () => {
  it("rejects non-http schemes", () => {
    expect(() => validateFetchUrl("file:///etc/passwd")).toThrow(UrlValidationError);
  });

  it("rejects localhost", () => {
    expect(() => validateFetchUrl("http://localhost/path")).toThrow(UrlValidationError);
  });
});

describe("fetchUrl", () => {
  it("fetches https://example.com and returns markdown content", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      url: "https://example.com/",
      headers: {
        get: (name: string) =>
          name.toLowerCase() === "content-type" ? "text/html" : null,
      },
      text: async () =>
        "<html><body><h1>Example Domain</h1><p>Illustrative text.</p></body></html>",
    });

    const result = await fetchUrl(
      { url: "https://example.com", timeout: 30 },
      { fetchFn: mockFetch as typeof fetch },
    );

    expect(result.error).toBeUndefined();
    expect(result.url).toBe("https://example.com/");
    expect(result.status_code).toBe(200);
    expect(String(result.markdown_content)).toContain("Example Domain");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.com",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("returns validation error for blocked hosts", async () => {
    const result = await fetchUrl({ url: "http://127.0.0.1/admin", timeout: 30 });
    expect(result.error).toContain("Fetch URL error");
    expect(result.category).toBe("validation");
  });

  it("truncates very large responses", async () => {
    const huge = "x".repeat(150_000);
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      url: "https://example.com/big",
      headers: { get: () => "text/plain" },
      text: async () => huge,
    });

    const result = await fetchUrl(
      { url: "https://example.com/big", timeout: 30 },
      { fetchFn: mockFetch as typeof fetch },
    );

    expect(String(result.markdown_content)).toContain("[truncated at");
    expect(Number(result.content_length)).toBeLessThanOrEqual(100_050);
  });
});
