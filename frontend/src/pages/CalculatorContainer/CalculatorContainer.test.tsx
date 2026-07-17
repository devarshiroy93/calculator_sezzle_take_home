import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CalculatorContainer } from "./CalculatorContainer";

const retry = vi.fn();
let health: Record<string, unknown> = { status: "loading", retry };

vi.mock("../../hooks/useFetch", () => ({
  useFetch: () => health,
}));

describe("CalculatorContainer", () => {
  it("shows the health-check loading state", () => {
    health = { status: "loading", retry };
    render(<CalculatorContainer />);
    expect(screen.getByRole("status")).toHaveTextContent("Connecting to calculator");
  });

  it("shows the calculator when the service is healthy", () => {
    health = { status: "success", data: undefined, retry };
    render(<CalculatorContainer />);
    expect(screen.getByLabelText("Calculator")).toBeInTheDocument();
  });

  it("shows the offline state and retries", async () => {
    const user = userEvent.setup();
    retry.mockClear();
    health = { status: "error", error: "offline", retry };
    render(<CalculatorContainer />);
    expect(screen.getByRole("alert")).toHaveTextContent("Calculator is offline");
    expect(screen.getByRole("alert")).toHaveTextContent("offline");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
