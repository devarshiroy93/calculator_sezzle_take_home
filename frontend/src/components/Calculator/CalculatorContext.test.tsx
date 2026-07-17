import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createCalculatorValue } from "../../test/calculatorValue";
import { CalculatorProvider, useCalculatorContext } from "./CalculatorContext";

const calculator = createCalculatorValue({ expression: "42" });
vi.mock("../../hooks/useCalculator", () => ({
  useCalculator: () => calculator,
}));

function Consumer() {
  return <span>{useCalculatorContext().expression}</span>;
}

describe("CalculatorContext", () => {
  it("provides the calculator value", () => {
    render(<CalculatorProvider><Consumer /></CalculatorProvider>);
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("guards consumers outside the provider", () => {
    expect(() => render(<Consumer />)).toThrow(
      "Calculator compound components must be rendered inside Calculator",
    );
  });
});
