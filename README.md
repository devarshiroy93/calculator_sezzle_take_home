# Sezzle Calculator

A small calculator with a Go API and a React UI.

The API supports addition, subtraction, multiplication, division, exponentiation, square root, and percentage calculations. Results are rounded to at most 10 decimal places.

## Run with Docker

You need Docker with the Docker Compose plugin.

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

The backend listens on port `8080` by default. Set the `PORT` environment variable to use a different port.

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
cd frontend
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

| File | Purpose |
| --- | --- |
| `CalculatorContainer.tsx` | Checks backend health and displays loading, offline, or calculator states. |
| `useCalculator.ts` | Coordinates calculator behavior, chained operations, API requests, and errors. |
| `calculatorReducer.ts` | Handles predictable calculator state transitions. |
| `calculatorOperations.ts` | Contains pure helpers for input formatting and expression display. |
| `CalculatorContext.tsx` | Shares calculator behavior with the screen and keypad. |
| `CalculatorScreen.tsx` | Displays the current expression, result, or error. |
| `CalculatorKeypad.tsx` | Converts button presses into calculator actions. |
| `useFetch.ts` | Handles request state, cancellation, timeouts, and transient retries. |
| `api.ts` | Defines the frontend boundary for health and calculation requests. |

I kept calculator behavior in `useCalculator` and state transitions in a reducer so the visual components remain small. Screen and keypad share this behavior through context. API calculations retry transient failures within a five-second budget, while validation errors are returned immediately.

### Request logging

Request logging is a useful operational enhancement, but it is not strictly required for an application of this scale. The backend includes a lightweight middleware using Go's standard `log/slog` package to record the HTTP method, path, response status, and request duration in the console.

Request and response bodies are deliberately excluded so potentially sensitive values are not written to logs. A larger production service could extend this foundation with request identifiers, centralized log collection, metrics, and distributed tracing.

### Container layout

Both services use multi-stage Docker builds. The UI serves static files with Nginx and proxies `/health` and `/api` to the backend service.
