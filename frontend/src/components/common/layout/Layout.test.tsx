import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Layout } from "./Layout";

describe("Layout", () => {
  it("renders content inside the centered application shell", () => {
    render(<Layout><span>content</span></Layout>);
    expect(screen.getByRole("main")).toHaveClass("app-layout");
    expect(screen.getByText("content")).toBeInTheDocument();
  });
});
