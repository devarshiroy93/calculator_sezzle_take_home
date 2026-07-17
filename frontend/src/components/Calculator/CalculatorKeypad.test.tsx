import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createCalculatorValue } from "../../test/calculatorValue";
import { Calculator } from "./Calculator";

let calculator = createCalculatorValue();
vi.mock("../../hooks/useCalculator", () => ({
  useCalculator: () => calculator,
}));

describe("CalculatorKeypad", () => {
  it("routes keypad events to calculator actions", async () => {
    const user = userEvent.setup();
    calculator = createCalculatorValue();
    render(<Calculator><Calculator.Keypad /></Calculator>);

    await user.click(screen.getByRole("button", { name: "7" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "Decimal point" }));
    await user.click(screen.getByRole("button", { name: "Percentage" }));
    await user.click(screen.getByRole("button", { name: "Square root" }));
    await user.click(screen.getByRole("button", { name: "Backspace" }));
    await user.click(screen.getByRole("button", { name: "C" }));
    await user.click(screen.getByRole("button", { name: "Equals" }));

    expect(calculator.appendDigit).toHaveBeenCalledWith("7");
    expect(calculator.chooseOperation).toHaveBeenCalledWith("add");
    expect(calculator.appendDecimal).toHaveBeenCalled();
    expect(calculator.applyPercentage).toHaveBeenCalled();
    expect(calculator.applySquareRoot).toHaveBeenCalled();
    expect(calculator.backspace).toHaveBeenCalled();
    expect(calculator.clear).toHaveBeenCalled();
    expect(calculator.evaluate).toHaveBeenCalled();
  });

  it("disables keys without changing the equals label", () => {
    calculator = createCalculatorValue({ isCalculating: true });
    render(<Calculator><Calculator.Keypad /></Calculator>);
    expect(screen.getByRole("button", { name: "Equals" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Equals" })).toHaveTextContent("=");
    expect(screen.getAllByRole("button").every((button) => button.hasAttribute("disabled"))).toBe(true);
  });
});
