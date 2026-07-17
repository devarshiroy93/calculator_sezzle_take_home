import { vi } from "vitest";
import type { CalculatorContextValue } from "../components/Calculator/calculatorTypes";

export function createCalculatorValue(
  overrides: Partial<CalculatorContextValue> = {},
): CalculatorContextValue {
  return {
    expression: "0",
    preview: null,
    error: null,
    isCalculating: false,
    appendDigit: vi.fn(),
    appendDecimal: vi.fn(),
    chooseOperation: vi.fn().mockResolvedValue(undefined),
    applySquareRoot: vi.fn().mockResolvedValue(undefined),
    applyPercentage: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn(),
    backspace: vi.fn(),
    evaluate: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
