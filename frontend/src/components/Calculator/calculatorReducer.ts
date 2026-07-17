import {
  appendDecimal,
  appendDigit,
  operationSymbols,
  removeLastDigit,
} from "./calculatorOperations";
import type { CalculatorAction, CalculatorState } from "./calculatorTypes";

// The calculator starts with a single zero and no pending calculation,
// expression history, preview result, or error.
export const initialCalculatorState: CalculatorState = {
  currentInput: "0",
  history: [],
  accumulator: null,
  operation: null,
  waitingForOperand: false,
  preview: null,
  error: null,
};

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction,
): CalculatorState {
  switch (action.type) {
    // Append a number to the current operand. When an operator was just
    // selected, the number starts a new operand instead of extending the old one.
    case "digitPressed":
      return {
        ...state,
        currentInput: appendDigit(
          state.currentInput,
          action.digit,
          state.waitingForOperand,
        ),
        waitingForOperand: false,
        error: null,
      };

    // Add a decimal point to the current operand, or start the next operand
    // with "0.". The helper prevents duplicate decimal points.
    case "decimalPressed":
      return {
        ...state,
        currentInput: appendDecimal(
          state.currentInput,
          state.waitingForOperand,
        ),
        waitingForOperand: false,
        error: null,
      };

    // Remove the last digit from the active operand. Backspace is ignored
    // while waiting for the user to begin entering the next operand.
    case "backspacePressed":
      if (state.waitingForOperand) return state;
      return {
        ...state,
        currentInput: removeLastDigit(state.currentInput),
        error: null,
      };

    // Replace the active operand with a transformed value. Unary operations
    // such as square root and percentage use this transition.
    case "inputReplaced":
      return {
        ...state,
        currentInput: action.input,
        waitingForOperand: false,
        error: null,
      };

    // Store the first operand and selected operator. No calculation happens
    // yet because the second operand has not been entered.
    case "operationPrimed":
      return {
        ...state,
        accumulator: Number(state.currentInput),
        operation: action.operation,
        history: [state.currentInput, operationSymbols[action.operation]],
        preview: state.currentInput,
        waitingForOperand: true,
        error: null,
      };

    // Replace a pending operator when another operator is pressed before a
    // second operand, preventing invalid sequences such as "2 + ×".
    case "operationReplaced":
      return {
        ...state,
        operation: action.operation,
        history: [
          ...state.history.slice(0, -1),
          operationSymbols[action.operation],
        ],
        error: null,
      };

    // Continue an immediate-execution chain after the backend succeeds. The
    // result becomes the next accumulator while the full history is preserved.
    case "chainSucceeded":
      return {
        ...state,
        accumulator: action.result,
        operation: action.operation,
        history: [
          ...state.history,
          action.operand,
          operationSymbols[action.operation],
        ],
        preview: String(action.result),
        waitingForOperand: true,
        error: null,
      };

    // Finish a calculation after equals is pressed. Reset transient state and
    // keep the backend result as the starting input for the next calculation.
    case "evaluationSucceeded":
      return {
        ...initialCalculatorState,
        currentInput: String(action.result),
      };

    // Preserve the current calculation and expose a request or validation
    // error for the screen to display.
    case "failed":
      return { ...state, error: action.error };

    // Remove only the displayed error when the user starts a new action or a
    // new calculation attempt begins.
    case "errorCleared":
      return { ...state, error: null };

    // Restore the complete calculator to its initial state when C is pressed.
    case "cleared":
      return initialCalculatorState;
  }
}
