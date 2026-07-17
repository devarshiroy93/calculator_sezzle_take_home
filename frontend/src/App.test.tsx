import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./pages/CalculatorContainer/CalculatorContainer", () => ({
  CalculatorContainer: () => <div>Calculator application</div>,
}));

describe("App", () => {
  it("renders the calculator application", () => {
    render(<App />);
    expect(screen.getByText("Calculator application")).toBeInTheDocument();
  });
});
