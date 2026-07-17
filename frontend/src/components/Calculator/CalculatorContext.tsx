import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useCalculator } from "../../hooks/useCalculator";
import type { CalculatorContextValue } from "./calculatorTypes";

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function useCalculatorContext() {
  const context = useContext(CalculatorContext);

  if (!context) {
    throw new Error(
      "Calculator compound components must be rendered inside Calculator",
    );
  }

  return context;
}

export function CalculatorProvider({ children }: { children: ReactNode }) {
  const calculator = useCalculator();

  return (
    <CalculatorContext.Provider value={calculator}>
      {children}
    </CalculatorContext.Provider>
  );
}
