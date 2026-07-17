import { describe, expect, it } from "vitest";
import { calculatorReducer, initialCalculatorState } from "./calculatorReducer";
import type { CalculatorAction, CalculatorState } from "./calculatorTypes";

function reduce(state: CalculatorState, action: CalculatorAction) {
  const snapshot = structuredClone(state);
  const result = calculatorReducer(state, action);
  expect(state).toEqual(snapshot);
  return result;
}

describe("calculatorReducer", () => {
  it("handles digit and decimal input", () => {
    let state = reduce(initialCalculatorState, { type: "digitPressed", digit: "2" });
    expect(state.currentInput).toBe("2");
    state = reduce(state, { type: "decimalPressed" });
    expect(state.currentInput).toBe("2.");
  });

  it("handles backspace and ignores it while waiting", () => {
    const entered = { ...initialCalculatorState, currentInput: "12" };
    expect(reduce(entered, { type: "backspacePressed" }).currentInput).toBe("1");
    const waiting = { ...entered, waitingForOperand: true };
    expect(reduce(waiting, { type: "backspacePressed" })).toEqual(waiting);
  });

  it("replaces input for unary operations", () => {
    const result = reduce(initialCalculatorState, {
      type: "inputReplaced",
      input: "0.25",
    });
    expect(result.currentInput).toBe("0.25");
  });

  it("primes and replaces operations", () => {
    const input = { ...initialCalculatorState, currentInput: "2" };
    const primed = reduce(input, { type: "operationPrimed", operation: "add" });
    expect(primed).toMatchObject({
      accumulator: 2,
      operation: "add",
      history: ["2", "+"],
      preview: "2",
      waitingForOperand: true,
    });
    const replaced = reduce(primed, {
      type: "operationReplaced",
      operation: "multiply",
    });
    expect(replaced.history).toEqual(["2", "×"]);
  });

  it("stores a successful chained result", () => {
    const state = {
      ...initialCalculatorState,
      history: ["2", "+"],
      operation: "add" as const,
      accumulator: 2,
    };
    const result = reduce(state, {
      type: "chainSucceeded",
      operation: "subtract",
      operand: "3",
      result: 5,
    });
    expect(result).toMatchObject({
      accumulator: 5,
      operation: "subtract",
      history: ["2", "+", "3", "−"],
      preview: "5",
      waitingForOperand: true,
    });
  });

  it("stores a final result and clears transient state", () => {
    const pending = {
      ...initialCalculatorState,
      history: ["2", "+"],
      error: "old",
    };
    expect(
      reduce(pending, { type: "evaluationSucceeded", result: 5 }),
    ).toEqual({ ...initialCalculatorState, currentInput: "5" });
  });

  it("sets, clears, and resets errors", () => {
    const failed = reduce(initialCalculatorState, {
      type: "failed",
      error: "failed",
    });
    expect(failed.error).toBe("failed");
    expect(reduce(failed, { type: "errorCleared" }).error).toBeNull();
    expect(reduce(failed, { type: "cleared" })).toEqual(initialCalculatorState);
  });
});
