<!-- PROMPT 1 -->

Set up a repository in the below structure.dont add any code.
also add a PROMPTS.MD file and store the prompts that I give you.

sezzle-calculator/
├── .gitignore
├── README.md               # Setup instructions, API docs, design decisions
├── docker-compose.yml      # (Optional) Spins up frontend + backend
│
├── backend/                # Go Backend Microservice
│   ├── cmd/
│   │   └── server/
│   │       └── main.go     # App entry point (Router, Server initialization)
│   ├── internal/
│   │   ├── calculator/
│   │   │   ├── calculator.go      # Core business logic (Service, roundToFixed)
│   │   │   └── calculator_test.go # Table-driven unit tests
│   │   └── handler/
│   │       └── handler.go         # REST API handlers, routing, JSON parsing
│   ├── go.mod
│   ├── go.sum
│   └── Dockerfile          # Multi-stage build for Go app
│
└── frontend/               # React Frontend (TypeScript)
    ├── public/
    ├── src/
    │   ├── components/     # Calculator UI, Button, Display, History
    │   ├── services/
    │   │   └── api.ts      # API client (Axios/Fetch wrapping backend calls)
    │   ├── hooks/
    │   │   └── useCalculator.ts  # State management / calculator logic hook
    │   ├── App.tsx
    │   ├── index.tsx
    │   └── main.tsx
    ├── package.json
    ├── tsconfig.json
    └── Dockerfile          # Nginx/Node build for React app

This will be just the folder structure set up.

<!-- PROMPT 2 -->

As a senior Go software engineer, generate the backend/internal/calculator/calculator.go file.

Strictly adhere to the following requirements:

Package Name: Use package calculator.

Data Types: Use float64 for all mathematical operands and return values.

Struct and Factory Pattern: Create an empty Calculator struct. Implement an idiomatic factory function NewCalculator() *Calculator that returns a pointer to the instantiated struct.

Precision Control: Implement an unexported (private) helper function roundToFixed(val float64, precision int) float64 that caps floating-point binary drift to a maximum of 10 decimal places. Use the math package.

Core Methods: Implement the following exported pointer-receiver methods bound to the Calculator struct:

Add(a, b float64) float64

Subtract(a, b float64) float64

Multiply(a, b float64) float64

Divide(a, b float64) (float64, error)

Business Logic Rules:

Every arithmetic method must run its final result through roundToFixed with a precision limit of 10 before returning.

The Divide method must explicitly check if the denominator (b) is exactly 0.0. If it is, return 0.0 along with a descriptive error: errors.New("division by zero is undefined"). Otherwise, return the calculated result and nil for the error.

Ensure the code is thoroughly commented, follows standard Go formatting guidelines, and imports only standard library packages. Do not include placeholders.Also update the prompts.md file

<!-- PROMPT 3 -->

As a senior Go software engineer, generate the backend/internal/calculator/calculator_test.go file to test the Calculator service using Test-Driven Development (TDD) principles.

Strictly adhere to the following requirements:

Package Name: Use package calculator.

Pattern: Use Go's idiomatic table-driven testing pattern using anonymous structs.

Isolation: Use subtests with t.Run to ensure each test case runs cleanly and independently.

Test Coverage: Create distinct test functions for each operation:

TestAdd

TestSubtract

TestMultiply

TestDivide

Test Cases to Include:

Positive numbers, negative numbers, and zeroes for all operations.

For Add, Subtract, and Multiply, include cases that specifically verify the 10-decimal precision limit and ensure floating-point binary drift is stripped away cleanly.

For Divide, include standard division cases, fractional results, and an explicit case verifying that dividing by 0.0 correctly returns the "division by zero is undefined" error.

Ensure the code uses only the standard testing package, contains clear case names, and follows standard Go formatting guidelines. Do not include placeholders.

<!-- PROMPT 4 -->

As a senior Go software engineer, generate the backend/internal/types/api.go file. This file will serve as the decoupled, centralized source of truth for the system's external API data models.

Strictly adhere to the following requirements:

Package Name: Use package types.

Data Modeling Rules: Use explicit pointer types (*float64 and *string) for properties in the response payload that can be absent. This ensures that when a value is nil, Go marshals it into an explicit JSON null rather than falling back to implicit zero-value defaults (like 0.0 or "").

Struct Definitions:

CalculateRequest: Contains Operation (string), Operand1 (float64), and Operand2 (float64). Include corresponding JSON tags: operation, operand1, and operand2.

CalculateResponse: Contains Result (*float64) and Error (*string). Include corresponding JSON tags: result and error.

Ensure the code contains zero placeholder comments, utilizes correct standard Go formatting, and includes no external package dependencies.

<!-- PROMPT 5 -->

Generate backend/internal/handler/handler.go using Go's net/http standard library only.

Requirements:

Implement http.Handler with ServeHTTP(w, r) on a CalculatorHandler struct that accepts a calculator service pointer via NewCalculatorHandler constructor.

Force POST requests only (405 on mismatch); return application/json headers for all responses.

Decode types.CalculateRequest from body. Switch on operation: add, subtract, multiply, divide. Return 400 for unknown operations or service calculation errors (e.g., div by zero).

Use the types.CalculateResponse struct for responses. For success (200 OK), set Success: true and point Result to the value. For errors, set Success: false and point Error to the error string. Rely on the pointer omitempty tags to drop empty fields.

<!-- PROMPT 6 -->

1. Changes in backend/internal/types/api.go
Update CalculateRequest: Replace Operand1 and Operand2 fields with a single Operands []float64 slice mapped to the JSON tag "operands".

Keep CalculateResponse unchanged.

2. Changes in backend/internal/handler/handler.go
Update ServeHTTP: Decode the new Operands slice from the request body.

Add guard clauses to validate array length before calling the service:

If len(Operands) == 0, return 400 Bad Request with "missing operands: at least one number is required".

For "add" and "multiply", ensure len(Operands) >= 2 (otherwise return 400); unpack the slice using Go's variadic ... syntax when calling the service methods.

For "subtract" and "divide", enforce len(Operands) == 2 strictly (otherwise return 400); pass the indices [0] and [1] explicitly.

Strictly preserve all existing standard library routing, pointer allocations, omitempty logic, and error handling behaviors. Do not introduce any external dependencies.

<!-- PROMPT 7 -->

1. File: backend/.env
Define a single environment variable: PORT=8080

2. Changes in backend/cmd/server/main.go
Read the PORT environment variable using Go's standard library (os.Getenv).

Fall back to a default value of "8080" if the variable is empty or not set.

Update the http.ListenAndServe address string to dynamically use this port configuration (e.g., ":" + port).

Print a clear startup log to the console specifying which port the server is listening on.

<!-- PROMPT 8 -->

Variadic behavior is not covered in the test cases

Add these cases in calculator_test.go file

add and multiply now supports multiple operands
tests only cover two operands
add cases for more than two  operands

<!-- PROMPT 9 -->

Implement a single, comprehensive table-driven test TestCalculatorHandler_ServeHTTP covering the following explicit test cases:

Successful Operations: Variadic add (multiple operands), variadic multiply (multiple operands), binary subtract, and binary divide.

Defensive Structural Boundaries: len(operands) == 0 (missing), insufficient operands (add/multiply with 1 value), excessive operands (subtract/divide with 3 values).

Domain & Runtime Failures: Division by zero, unrecognized operations, and mathematical arithmetic overflow.

JSON Transport Mechanics: Malformed JSON strings, unknown JSON fields, multiple or trailing JSON values, and request bodies exceeding a strict 4 KB threshold (http.MaxBytesReader).

HTTP Protocol Enforcement: Incorrect methods (GET/PUT) verifying the presence of the Allow: POST response header.

Assertions to validate inside the execution loop:

Status code correctness (200, 400, or 405).

Universal presence of the Content-Type: application/json header.

Response body payload mapping (proper field extraction for success, result, and error pointer targets, validating that omitempty cleanly drops unassigned keys).

add this to prompts.md

<!-- PROMPT 10 -->

Ok Lets implement below

 Exponentiation, Square Root, Percentage API and tests

<!-- PROMPT 11 -->

As a senior backend go engineer add these

A testable router/server-construction function.
A health endpoint test.
Zero-operand Add and Multiply tests.

<!-- PROMPT 12 -->

Refactor backend/internal/handler/handler.go to reduce the size and responsibilities of ServeHTTP without changing existing API behavior.
Required handler flow:
Validate the HTTP method.
Decode and validate the JSON transport structure.
Validate the calculator request.
Dispatch the calculation.
Return the JSON response.
Responsibilities:
Keep HTTP concerns in ServeHTTP: method enforcement, Allow header, body-size limit, JSON decoding, unknown/trailing JSON rejection, status codes, and response writing.
Extract request validation into validateRequest(types.CalculateRequest) error. Validate supported operations and operand counts.
Extract operation dispatch into a CalculatorHandler.calculate(types.CalculateRequest) (float64, error) method. Its switch should call the appropriate calculator service method.
Keep arithmetic rules such as rounding and division-by-zero handling in the calculator service.
Preserve all existing response messages, status codes, finite-result checks, JSON models, omitempty behavior, and standard-library-only implementation.
Update the existing table-driven handler tests as needed and ensure all tests pass.
Add clear comments explaining the responsibility boundaries without over-commenting.

<!-- PROMPT 13 -->

make these changes

Set up another route /health .i will only return a 200 response
add a swagger file at the root to document both the endpoints

<!-- PROMPT 14 -->

Add a comprehensive test suite for the Vite React app in `frontend`.

Use Vitest, React Testing Library, user-event, jest-dom, jsdom, and MSW. Keep tests colocated as `*.test.ts(x)` and add shared setup only when necessary. Test behavior, not implementation details.

File structure:
Create a test file right next to the file that is to be tested.

Cover:

- `calculatorOperations`: digits, decimals, backspace, and expressions.
- `calculatorReducer`: every action and state immutability.
- `api.ts`: health and calculation requests, responses, errors, and abort signals.
- `useFetch`: loading, success, errors, retries with fake timers, cancellation, and rerenders.
- `useCalculator`: input, operators, chaining, equals, errors, square root, percentage, clear, and backspace.
- Calculator components/context: display, keypad events, disabled state, and compound-component guard.
- `CalculatorContainer`: health loading, online, offline, and retry states.
- `App`: basic render smoke test.
- API types: valid and invalid compile-time examples.

Preserve production behavior and avoid unnecessary refactoring.

Run and fix:

- Tests
- Coverage
- Build
- Lint
- `git diff --check`

Report passing test count, coverage, and files created.

<!-- PROMPT 15 -->
Write comprehensive table-driven tests for the middleware package in Go. Test both ResponseRecorder and RequestLogger using the standard testing package and httptest.

Cover the following scenarios:

WriteHeader records the correct status code and forwards it to the underlying ResponseWriter.
Multiple calls to WriteHeader only record and write the first status code.
Write without a prior WriteHeader defaults the status to http.StatusOK.
Write forwards the response body correctly to the underlying ResponseWriter.
RequestLogger invokes the wrapped handler exactly once.
RequestLogger correctly logs the HTTP method, request path, response status code, and a non-zero request duration.
Verify logging by injecting a custom slog.Handler instead of relying on stdout or console output.
Use idiomatic Go table-driven tests wherever appropriate.
Use only the Go standard library (testing, httptest, log/slog, etc.) unless absolutely necessary.
Aim for high test coverage, including edge cases and failure scenarios where applicable.