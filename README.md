# Sezzle Calculator

A small calculator with a Go API and a React UI.

The API supports addition, subtraction, multiplication, division, exponentiation, square root, and percentage calculations. Results are rounded to at most 10 decimal places.

## Run with Docker

You need Docker Desktop with the Docker Compose plugin.

Start both services from the project root:

```bash
docker compose up --build
```

Open the UI at [http://localhost:3000](http://localhost:3000).

The API runs at [http://localhost:8080](http://localhost:8080). Compose waits for the API health check before it starts the UI.

Stop the stack with:

```bash
docker compose down
```

## Run locally

You need Go 1.22 or newer and Node.js 22 or newer.

Start the API:

```bash
cd backend
go run ./cmd/server
```

Start the UI in another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Vite prints the local UI address. It proxies API requests to port `8080` during development.

## Tests

Run the backend tests:

```bash
cd backend
go test ./...
```

Run the backend tests with coverage:

```bash
cd backend
go test -cover ./...
```

Latest local backend coverage:

- `cmd/server`: 33.3%
- `internal/calculator`: 93.3%
- `internal/handler`: 94.0%
- `internal/middleware`: 100.0%

Run the frontend tests:

```bash
cd frontend
npm run test
```

Run the frontend tests with coverage:

```bash
cd frontend
npm run test:coverage
```

Latest local frontend coverage:

- Statements: 92.34%
- Branches: 90.00%
- Functions: 86.20%
- Lines: 93.10%
- Tests: 45 passing across 13 test files

Other frontend checks:

```bash
npm run build
npm run lint
```

## API

The full OpenAPI contract is in [`swagger.yaml`](./swagger.yaml).

### Health check

```http
GET /health
```

A healthy service returns `200 OK` with an empty body.

```bash
curl http://localhost:8080/health
```

### Calculate

```http
POST /api/v1/calculate
Content-Type: application/json
```

Addition and multiplication accept two or more operands. The other operations use fixed operand counts.

Add several numbers:

```bash
curl -X POST http://localhost:8080/api/v1/calculate \
  -H "Content-Type: application/json" \
  -d '{"operation":"add","operands":[1.25,2.5,3.75]}'
```

Successful response:

```json
{
  "success": true,
  "result": 7.5
}
```

Divide two numbers:

```json
{
  "operation": "divide",
  "operands": [10, 4]
}
```

Raise `2` to the power of `8`:

```json
{
  "operation": "exponentiate",
  "operands": [2, 8]
}
```

Find a square root:

```json
{
  "operation": "square_root",
  "operands": [81]
}
```

Find 10 percent of 200:

```json
{
  "operation": "percentage",
  "operands": [200, 10]
}
```

Errors use the same response shape:

```json
{
  "success": false,
  "error": "division by zero is undefined"
}
```

Invalid requests return `400 Bad Request`. Unsupported HTTP methods return `405 Method Not Allowed`.

## Design decisions

### A concrete calculator dependency

`CalculatorHandler` depends on the concrete `Calculator` service. This is deliberate.

The service is small, stateless, and deterministic. Handler tests can use the real implementation without external resources or meaningful overhead. A narrow interface can be added later if the project gains another implementation or an external dependency.

### Clear backend boundaries

The HTTP handler owns transport concerns. It checks methods, limits request size, decodes JSON, and writes responses.

Request validation and operation dispatch live in focused helpers. Arithmetic and rounding stay in the calculator service.

### Controlled numeric precision

The calculator uses `float64`. Final results are rounded to at most 10 decimal places. Non-finite results are rejected before JSON encoding.

### Frontend state and networking

The UI is split into a page container, calculator domain logic, and small visual components.

`CalculatorContainer` checks API health and decides whether to show the calculator or the offline state. `Calculator` provides shared state. `Calculator.Screen` displays the expression and result. `Calculator.Keypad` translates button clicks into calculator actions.

The main flow is:

```text
Keypad event
→ useCalculator
→ API request or reducer action
→ calculator state
→ Screen update
```

#### Why use the calculator hook

`useCalculator` keeps calculator behavior outside the visual components. It coordinates the reducer, API requests, chained operations, loading state, and errors.

This makes the screen and keypad easier to read. They describe the UI instead of mixing rendering with calculation and network logic. The hook can also be tested without depending on CSS or page layout.

#### Why use compound components

The calculator is composed in a readable form:

```tsx
<Calculator>
  <Calculator.Screen />
  <Calculator.Keypad />
</Calculator>
```

The related parts stay grouped under one public component. Screen and keypad remain modular, but they share state through a guarded context instead of receiving a large set of props.

The guard prevents these components from being used outside the calculator provider. This keeps their dependency clear and avoids invalid component arrangements.

The reducer keeps state transitions predictable. Pure operation helpers handle input formatting. Context is only responsible for sharing the hook value with the compound components.

Network behavior lives in reusable hooks. Transient calculation failures retry with exponential backoff for up to five seconds. The backend result remains the source of truth.

### Frontend retry strategy

Calculation requests retry transient network and server failures with exponential backoff for up to five seconds.

The delay starts at 250 milliseconds and increases after each failed attempt. Client validation errors, such as division by zero, are returned immediately and are not retried.

The backend remains the source of truth. Calculator controls stay disabled while a request is running, but their appearance remains stable to avoid visual shifts.

This policy is intentionally small and client-side. In production, retry limits, request timeouts, idempotency, and observability would be coordinated across the client, API gateway, and backend.

### Request logging

Request logging is a useful operational enhancement, but it is not strictly required for an application of this scale. The backend includes a lightweight middleware using Go's standard `log/slog` package to record the HTTP method, path, response status, and request duration in the console.

Request and response bodies are deliberately excluded so potentially sensitive values are not written to logs. A larger production service could extend this foundation with request identifiers, centralized log collection, metrics, and distributed tracing.

### Container layout

Both services use multi-stage Docker builds. The UI serves static files with Nginx and proxies `/health` and `/api` to the backend service.
