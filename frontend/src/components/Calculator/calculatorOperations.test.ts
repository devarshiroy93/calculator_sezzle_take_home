import { describe, expect, it } from "vitest";
import {
  appendDecimal,
  appendDigit,
  getExpression,
  removeLastDigit,
} from "./calculatorOperations";
import { initialCalculatorState } from "./calculatorReducer";

describe("calculatorOperations", () => {
  it("appends digits and starts a new operand when requested", () => {
    expect(appendDigit("12", "3", false)).toBe("123");
    expect(appendDigit("12", "3", true)).toBe("3");
    expect(appendDigit("0", "7", false)).toBe("7");
  });

  it("adds one decimal point and starts decimal operands with zero", () => {
    expect(appendDecimal("12", false)).toBe("12.");
    expect(appendDecimal("12.5", false)).toBe("12.5");
    expect(appendDecimal("12", true)).toBe("0.");
  });

  it("removes digits and falls back to zero", () => {
    expect(removeLastDigit("123")).toBe("12");
    expect(removeLastDigit("7")).toBe("0");
    expect(removeLastDigit("-2")).toBe("0");
  });

  it("builds expressions for active and pending operands", () => {
    expect(getExpression(initialCalculatorState)).toBe("0");
    expect(
      getExpression({
        ...initialCalculatorState,
        currentInput: "3",
        history: ["2", "+"],
      }),
    ).toBe("2 + 3");
    expect(
      getExpression({
        ...initialCalculatorState,
        currentInput: "2",
        history: ["2", "+"],
        waitingForOperand: true,
      }),
    ).toBe("2 +");
  });
});
