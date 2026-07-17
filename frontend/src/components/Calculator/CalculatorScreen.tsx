import { useCalculatorContext } from "./CalculatorContext";
import styles from "./Calculator.module.css";

export function CalculatorScreen() {
  const { expression, preview, error } = useCalculatorContext();

  return (
    <div className={styles.screen} aria-live="polite" aria-atomic="true">
      {error ? (
        <span className={styles.error}>{error}</span>
      ) : (
        <>
          <output className={styles.expression}>{expression}</output>
          {preview !== null && (
            <output className={styles.preview}>{preview}</output>
          )}
        </>
      )}
    </div>
  );
}
