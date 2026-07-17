import { Calculator } from "../../components/Calculator";
import { Layout } from "../../components/common/layout";
import { useFetch } from "../../hooks/useFetch";
import { getHealth } from "../../services/api";

export function CalculatorContainer() {
  const health = useFetch(getHealth, { immediate: true });

  return (
    <Layout>
      {health.status === "loading" && (
        <p className="service-status" role="status">
          Connecting to calculator…
        </p>
      )}

      {health.status === "error" && (
        <section className="service-status" role="alert">
          <h1>Calculator is offline</h1>
          <p>{health.error}</p>
          <button type="button" onClick={health.retry}>
            Try again
          </button>
        </section>
      )}

      {health.status === "success" && (
        <Calculator>
          <Calculator.Screen />
          <Calculator.Keypad />
        </Calculator>
      )}
    </Layout>
  );
}
