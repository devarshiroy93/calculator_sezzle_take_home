import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createCalculatorValue } from "../../test/calculatorValue";
import { Calculator } from "./Calculator";

let calculator = createCalculatorValue();
vi.mock("../../hooks/useCalculator", () => ({
  useCalculator: () => calculator,
}));

describe("CalculatorScreen", () => {
  it("displays expression and preview", () => {
    calculator = createCalculatorValue({ expression: "2 + 3 +", preview: "5" });
    render(<Calculator><Calculator.Screen /></Calculator>);
    expect(screen.getByText("2 + 3 +")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("displays errors instead of values", () => {
    calculator = createCalculatorValue({ error: "failed" });
    render(<Calculator><Calculator.Screen /></Calculator>);
    expect(screen.getByText("failed")).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });
});
