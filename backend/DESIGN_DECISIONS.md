# Design Decisions

## Concrete Calculator Dependency

> **Note:** `CalculatorHandler` depends directly on the concrete `Calculator` service because the application currently has one small, stateless, deterministic implementation. Handler tests can use the real service without external resources or performance overhead. A narrow service interface can be introduced later if additional implementations, external dependencies, or more complex isolation requirements emerge.
