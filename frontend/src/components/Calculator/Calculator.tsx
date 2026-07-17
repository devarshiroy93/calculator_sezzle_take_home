import type { ReactNode } from "react";
import { CalculatorKeypad } from "./CalculatorKeypad";
import { CalculatorProvider } from "./CalculatorContext";
import { CalculatorScreen } from "./CalculatorScreen";
import styles from "./Calculator.module.css";

function CalculatorRoot({ children }: { children: ReactNode }) {
  return (
    <CalculatorProvider>
      <section className={styles.calculator} aria-label="Calculator">
        {children}
      </section>
    </CalculatorProvider>
  );
}

export const Calculator = Object.assign(CalculatorRoot, {
  Screen: CalculatorScreen,
  Keypad: CalculatorKeypad,
});


