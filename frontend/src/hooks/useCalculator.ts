import { useCallback, useMemo, useReducer } from "react";
import { getExpression } from "../components/Calculator/calculatorOperations";
import {
  calculatorReducer,
  initialCalculatorState,
} from "../components/Calculator/calculatorReducer";
import type {
  BinaryOperation,
  CalculatorContextValue,
} from "../components/Calculator/calculatorTypes";
import { calculate } from "../services/api";
import type { NonEmptyOperands, Operation } from "../types/api";
import { useFetch } from "./useFetch";

export function useCalculator(): CalculatorContextValue {
  const [state, dispatch] = useReducer(
    calculatorReducer,
    initialCalculatorState,
  );
  const onRetry = useCallback(() => {
    dispatch({ type: "failed", error: "Something went wrong. Retrying…" });
  }, []);
  const request = useFetch(calculate, {
    attemptTimeoutMs: 2_000,
    retryForMs: 5_000,
    initialRetryDelayMs: 250,
    onRetry,
  });

  const runApiOperation = useCallback(
    async (operation: Operation, operands: NonEmptyOperands) => {
      const execution = await request.execute({
        operation,
        operands,
      });

      return execution.success
        ? execution.data
        : { success: false as const, error: execution.error };
    },
    [request.execute],
  );

  const runOperation = useCallback(
    async (left: number, operation: BinaryOperation, right: number) => {
      const apiOperation: Operation =
        operation === "power" ? "exponentiate" : operation;
      return runApiOperation(apiOperation, [left, right]);
    },
    [runApiOperation],
  );

  const chooseOperation = useCallback(
    async (nextOperation: BinaryOperation) => {
      dispatch({ type: "errorCleared" });

      if (state.operation && state.waitingForOperand) {
        dispatch({ type: "operationReplaced", operation: nextOperation });
        return;
      }

      if (state.operation && state.accumulator !== null) {
        const result = await runOperation(
          state.accumulator,
          state.operation,
          Number(state.currentInput),
        );

        if (!result.success) {
          dispatch({ type: "failed", error: result.error });
          return;
        }

        dispatch({
          type: "chainSucceeded",
          operation: nextOperation,
          operand: state.currentInput,
          result: result.result,
        });
        return;
      }

      dispatch({ type: "operationPrimed", operation: nextOperation });
    },
    [runOperation, state],
  );

  const evaluate = useCallback(async () => {
    if (
      state.accumulator === null ||
      state.operation === null ||
      state.waitingForOperand
    ) {
      return;
    }

    const result = await runOperation(
      state.accumulator,
      state.operation,
      Number(state.currentInput),
    );

    if (result.success) {
      dispatch({ type: "evaluationSucceeded", result: result.result });
    } else {
      dispatch({ type: "failed", error: result.error });
    }
  }, [runOperation, state]);

  const applySquareRoot = useCallback(async () => {
    dispatch({ type: "errorCleared" });
    const result = await runApiOperation("square_root", [
      Number(state.currentInput),
    ]);

    dispatch(
      result.success
        ? { type: "inputReplaced", input: String(result.result) }
        : { type: "failed", error: result.error },
    );
  }, [runApiOperation, state.currentInput]);

  const applyPercentage = useCallback(async () => {
    dispatch({ type: "errorCleared" });
    const result = await runApiOperation("percentage", [
      Number(state.currentInput),
      1,
    ]);

    dispatch(
      result.success
        ? { type: "inputReplaced", input: String(result.result) }
        : { type: "failed", error: result.error },
    );
  }, [runApiOperation, state.currentInput]);

  const expression = getExpression(state);

  return useMemo(
    () => ({
      expression,
      preview: state.preview,
      error: state.error,
      isCalculating: request.status === "loading",
      appendDigit: (digit: string) =>
        dispatch({ type: "digitPressed", digit }),
      appendDecimal: () => dispatch({ type: "decimalPressed" }),
      chooseOperation,
      applySquareRoot,
      applyPercentage,
      clear: () => dispatch({ type: "cleared" }),
      backspace: () => dispatch({ type: "backspacePressed" }),
      evaluate,
    }),
    [
      applySquareRoot,
      applyPercentage,
      chooseOperation,
      evaluate,
      expression,
      request.status,
      state.error,
      state.preview,
    ],
  );
}
