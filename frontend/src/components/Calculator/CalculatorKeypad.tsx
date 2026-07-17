import { useCalculatorContext } from "./CalculatorContext";
import styles from "./Calculator.module.css";

export function CalculatorKeypad() {
  const calculator = useCalculatorContext();
  const disabled = calculator.isCalculating;

  return (
    <div className={styles.keypad} aria-label="Calculator keypad">
      <button type="button" className={styles.clearWide} onClick={calculator.clear} disabled={disabled}>
        C
      </button>
      <button type="button" onClick={calculator.backspace} disabled={disabled} aria-label="Backspace">
        ⌫
      </button>
      <button type="button" className={styles.operator} onClick={() => void calculator.chooseOperation("divide")} disabled={disabled} aria-label="Divide">
        ÷
      </button>
      <button type="button" onClick={() => void calculator.applyPercentage()} disabled={disabled} aria-label="Percentage">
        %
      </button>
      <button type="button" onClick={() => void calculator.applySquareRoot()} disabled={disabled} aria-label="Square root">
        √
      </button>
      <button type="button" className={styles.scientificWide} onClick={() => void calculator.chooseOperation("power")} disabled={disabled} aria-label="Exponentiation">
        xʸ
      </button>
      {(["7", "8", "9"] as const).map((digit) => (
        <button key={digit} type="button" onClick={() => calculator.appendDigit(digit)} disabled={disabled}>{digit}</button>
      ))}
      <button type="button" className={styles.operator} onClick={() => void calculator.chooseOperation("multiply")} disabled={disabled} aria-label="Multiply">
        ×
      </button>
      {(["4", "5", "6"] as const).map((digit) => (
        <button key={digit} type="button" onClick={() => calculator.appendDigit(digit)} disabled={disabled}>{digit}</button>
      ))}
      <button type="button" className={styles.operator} onClick={() => void calculator.chooseOperation("subtract")} disabled={disabled} aria-label="Subtract">
        −
      </button>
      {(["1", "2", "3"] as const).map((digit) => (
        <button key={digit} type="button" onClick={() => calculator.appendDigit(digit)} disabled={disabled}>{digit}</button>
      ))}
      <button type="button" className={styles.operator} onClick={() => void calculator.chooseOperation("add")} disabled={disabled} aria-label="Add">
        +
      </button>
      <button type="button" className={styles.zero} onClick={() => calculator.appendDigit("0")} disabled={disabled}>
        0
      </button>
      <button type="button" onClick={calculator.appendDecimal} disabled={disabled} aria-label="Decimal point">
        .
      </button>
      <button type="button" className={styles.equals} onClick={() => void calculator.evaluate()} disabled={disabled} aria-label="Equals">
        =
      </button>
    </div>
  );
}
