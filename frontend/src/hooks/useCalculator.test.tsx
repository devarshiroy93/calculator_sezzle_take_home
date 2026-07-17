import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCalculator } from "./useCalculator";

afterEach(() => vi.unstubAllGlobals());

function mockSuccessfulApi() {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as {
      operation: "add" | "subtract" | "multiply" | "divide";
      operands: number[];
    };
    const [left, right] = body.operands;
    const result = {
      add: left + right,
      subtract: left - right,
      multiply: left * right,
      divide: left / right,
    }[body.operation];
    return Response.json({ success: true, result });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("useCalculator", () => {
  it("handles digits, decimals, backspace, percentage, and clear", () => {
    const { result } = renderHook(() => useCalculator());
    act(() => {
      result.current.appendDigit("1");
      result.current.appendDigit("2");
      result.current.appendDecimal();
      result.current.appendDigit("5");
    });
    expect(result.current.expression).toBe("12.5");
    act(() => result.current.backspace());
    expect(result.current.expression).toBe("12.");
    act(() => result.current.applyPercentage());
    expect(result.current.expression).toBe("0.12");
    act(() => result.current.clear());
    expect(result.current.expression).toBe("0");
  });

  it("applies square roots", () => {
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("9"));
    act(() => result.current.applySquareRoot());
    expect(result.current.expression).toBe("3");
  });

  it("rejects square roots of negative results", async () => {
    mockSuccessfulApi();
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("1"));
    await act(async () => result.current.chooseOperation("subtract"));
    act(() => result.current.appendDigit("2"));
    await act(async () => result.current.evaluate());
    act(() => result.current.applySquareRoot());
    expect(result.current.error).toBe(
      "Square root requires a non-negative number",
    );
  });

  it("primes and replaces consecutive operations", async () => {
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("2"));
    await act(async () => result.current.chooseOperation("add"));
    expect(result.current.expression).toBe("2 +");
    await act(async () => result.current.chooseOperation("multiply"));
    expect(result.current.expression).toBe("2 ×");
  });

  it("chains operations and evaluates through the API", async () => {
    const fetchMock = mockSuccessfulApi();
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("2"));
    await act(async () => result.current.chooseOperation("add"));
    act(() => result.current.appendDigit("3"));
    await act(async () => result.current.chooseOperation("multiply"));
    expect(result.current.expression).toBe("2 + 3 ×");
    expect(result.current.preview).toBe("5");
    act(() => result.current.appendDigit("4"));
    await act(async () => result.current.evaluate());
    expect(result.current.expression).toBe("20");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("exposes API validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { success: false, error: "division by zero" },
          { status: 400 },
        ),
      ),
    );
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("8"));
    await act(async () => result.current.chooseOperation("divide"));
    act(() => result.current.appendDigit("0"));
    await act(async () => result.current.evaluate());
    expect(result.current.error).toBe("division by zero");
  });

  it("calculates exponentiation locally", async () => {
    const { result } = renderHook(() => useCalculator());
    act(() => result.current.appendDigit("2"));
    await act(async () => result.current.chooseOperation("power"));
    act(() => result.current.appendDigit("3"));
    await act(async () => result.current.evaluate());
    expect(result.current.expression).toBe("8");
  });
});
