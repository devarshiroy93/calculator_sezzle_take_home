import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useFetch } from "./useFetch";

afterEach(() => vi.useRealTimers());

describe("useFetch", () => {
  it("starts idle and supports manual execution", async () => {
    const request = vi.fn().mockResolvedValue("done");
    const { result } = renderHook(() => useFetch(request));
    expect(result.current.status).toBe("idle");

    await act(async () => {
      await result.current.execute();
    });
    expect(request).toHaveBeenCalledOnce();
    expect(result.current).toMatchObject({ status: "success", data: "done" });
  });

  it("executes immediately and exposes loading before success", async () => {
    let resolveRequest!: (value: string) => void;
    const request = vi.fn(
      () => new Promise<string>((resolve) => { resolveRequest = resolve; }),
    );
    const { result } = renderHook(() => useFetch(request, { immediate: true }));
    await waitFor(() => expect(result.current.status).toBe("loading"));
    await act(async () => resolveRequest("healthy"));
    expect(result.current).toMatchObject({ status: "success", data: "healthy" });
  });

  it("normalizes network and unknown errors", async () => {
    const network = renderHook(() =>
      useFetch(vi.fn().mockRejectedValue(new TypeError("fetch failed"))),
    );
    await act(async () => { await network.result.current.execute(); });
    expect(network.result.current).toMatchObject({
      status: "error",
      error: "Unable to connect to the calculator service",
    });
    network.unmount();

    const unknown = renderHook(() => useFetch(vi.fn().mockRejectedValue(42)));
    await act(async () => { await unknown.result.current.execute(); });
    expect(unknown.result.current).toMatchObject({
      status: "error",
      error: "An unexpected network error occurred",
    });
  });

  it("retries with exponential backoff and previous arguments", async () => {
    vi.useFakeTimers();
    const request = vi.fn().mockRejectedValue(new Error("offline"));
    const onRetry = vi.fn();
    const { result } = renderHook(() =>
      useFetch<string, [string]>(request, {
        retryForMs: 5_000,
        initialRetryDelayMs: 250,
        onRetry,
      }),
    );

    let execution!: Promise<unknown>;
    act(() => { execution = result.current.execute("operand"); });
    await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    await act(async () => { await execution; });
    expect(request.mock.calls.every((call) => call[1] === "operand")).toBe(true);
    expect(request.mock.calls.length).toBeGreaterThan(2);
    expect(onRetry).toHaveBeenCalled();
    expect(result.current.status).toBe("error");

    request.mockResolvedValueOnce("recovered");
    act(() => result.current.retry());
    await act(async () => { await vi.runAllTimersAsync(); });
    expect(request).toHaveBeenLastCalledWith(expect.any(AbortSignal), "operand");
  });

  it("aborts an attempt that exceeds its request timeout", async () => {
    vi.useFakeTimers();
    let requestSignal!: AbortSignal;
    const request = vi.fn((signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise<string>(() => undefined);
    });
    const { result } = renderHook(() =>
      useFetch(request, { attemptTimeoutMs: 1_000 }),
    );

    let execution!: ReturnType<typeof result.current.execute>;
    act(() => {
      execution = result.current.execute();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
      await execution;
    });

    expect(requestSignal.aborted).toBe(true);
    expect(result.current).toMatchObject({
      status: "error",
      error: "Request timed out",
    });
  });

  it("aborts on unmount but not on ordinary rerenders", async () => {
    const signals: AbortSignal[] = [];
    const request = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<string>(() => undefined);
    });
    const { result, rerender, unmount } = renderHook(
      ({ callback }) => useFetch(request, { onRetry: callback }),
      { initialProps: { callback: () => undefined } },
    );
    act(() => { void result.current.execute(); });
    rerender({ callback: () => undefined });
    expect(signals[0].aborted).toBe(false);
    unmount();
    expect(signals[0].aborted).toBe(true);
  });
});
