import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../test/server";
import { ApiError, calculate, getHealth } from "./api";

afterEach(() => vi.unstubAllGlobals());

describe("API service", () => {
  it("works with an MSW-backed health endpoint", async () => {
    const nativeFetch = globalThis.fetch;
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
      nativeFetch(new URL(String(input), "http://localhost"), init),
    );
    server.use(
      http.get("http://localhost/health", () => new HttpResponse(null, { status: 200 })),
    );
    await expect(getHealth(new AbortController().signal)).resolves.toBeUndefined();
  });

  it("performs a successful health request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const signal = new AbortController().signal;

    await expect(getHealth(signal)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/health", { signal });
  });

  it("throws ApiError for an unhealthy service", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    );
    const error = await getHealth(new AbortController().signal).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(503);
  });

  it("posts the Swagger calculation request and forwards the signal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ success: true, result: 5 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const signal = new AbortController().signal;

    await expect(
      calculate(signal, { operation: "add", operands: [2, 3] }),
    ).resolves.toEqual({ success: true, result: 5 });
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation: "add", operands: [2, 3] }),
      signal,
    });
  });

  it("returns typed validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { success: false, error: "division by zero" },
          { status: 400 },
        ),
      ),
    );
    await expect(
      calculate(new AbortController().signal, {
        operation: "divide",
        operands: [2, 0],
      }),
    ).resolves.toEqual({ success: false, error: "division by zero" });
  });

  it("throws retryable server errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { success: false, error: "server failure" },
          { status: 500 },
        ),
      ),
    );
    await expect(
      calculate(new AbortController().signal, {
        operation: "multiply",
        operands: [2, 3],
      }),
    ).rejects.toMatchObject({ name: "ApiError", status: 500 });
  });
});
