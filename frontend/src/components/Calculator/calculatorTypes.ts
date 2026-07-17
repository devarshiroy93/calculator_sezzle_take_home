import type { Operation } from "../../types/api";

type ApiBinaryOperation = Extract<
  Operation,
  "add" | "subtract" | "multiply" | "divide"
>;

export type BinaryOperation = ApiBinaryOperation | "power";

export type CalculatorState = {
  currentInput: string;
  history: string[];
  accumulator: number | null;
  operation: BinaryOperation | null;
  waitingForOperand: boolean;
  preview: string | null;
  error: string | null;
};

export type CalculatorAction =
  | { type: "digitPressed"; digit: string }
  | { type: "decimalPressed" }
  | { type: "backspacePressed" }
  | { type: "inputReplaced"; input: string }
  | { type: "operationPrimed"; operation: BinaryOperation }
  | { type: "operationReplaced"; operation: BinaryOperation }
  | {
      type: "chainSucceeded";
      operation: BinaryOperation;
      operand: string;
      result: number;
    }
  | { type: "evaluationSucceeded"; result: number }
  | { type: "failed"; error: string }
  | { type: "errorCleared" }
  | { type: "cleared" };

export type CalculatorContextValue = {
  expression: string;
  preview: string | null;
  error: string | null;
  isCalculating: boolean;
  appendDigit: (digit: string) => void;
  appendDecimal: () => void;
  chooseOperation: (operation: BinaryOperation) => Promise<void>;
  applySquareRoot: () => Promise<void>;
  applyPercentage: () => Promise<void>;
  clear: () => void;
  backspace: () => void;
  evaluate: () => Promise<void>;
};
