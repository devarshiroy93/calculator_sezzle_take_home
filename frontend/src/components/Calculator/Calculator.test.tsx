import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createCalculatorValue } from "../../test/calculatorValue";
import { Calculator } from "./Calculator";

vi.mock("../../hooks/useCalculator", () => ({
  useCalculator: () => createCalculatorValue(),
}));

describe("Calculator", () => {
  it("composes its screen and keypad", () => {
    render(
      <Calculator>
        <Calculator.Screen />
        <Calculator.Keypad />
      </Calculator>,
    );
    expect(screen.getByLabelText("Calculator")).toBeInTheDocument();
    expect(screen.getByLabelText("Calculator keypad")).toBeInTheDocument();
    expect(screen.getByText("0", { selector: "output" })).toBeInTheDocument();
  });
});
