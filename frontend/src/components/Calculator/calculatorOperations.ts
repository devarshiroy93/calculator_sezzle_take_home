import type { BinaryOperation, CalculatorState } from "./calculatorTypes";

export const operationSymbols: Record<BinaryOperation, string> = {
  add: "+",
  subtract: "−",
  multiply: "×",
  divide: "÷",
  power: "xʸ",
};

export function appendDigit(
  current: string,
  digit: string,
  replaceCurrent: boolean,
) {
  if (replaceCurrent || current === "0") return digit;
  return `${current}${digit}`;
}

export function appendDecimal(current: string, replaceCurrent: boolean) {
  if (replaceCurrent) return "0.";
  return current.includes(".") ? current : `${current}.`;
}

export function removeLastDigit(current: string) {
  const shortened = current.slice(0, -1);
  return shortened !== "" && Number.isFinite(Number(shortened))
    ? shortened
    : "0";
}

export function getExpression(state: CalculatorState) {
  const parts = state.waitingForOperand
    ? state.history
    : [...state.history, state.currentInput];
  return parts.join(" ") || "0";
}
