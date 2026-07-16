package handler

import (
	"encoding/json"
	"io"
	"log"
	"math"
	"net/http"

	"calculator-backend/internal/calculator"
	"calculator-backend/internal/types"
)

const maxRequestBodyBytes = 4 * 1024

type CalculatorHandler struct {
	calculator *calculator.Calculator
}

func NewCalculatorHandler(calculatorService *calculator.Calculator) *CalculatorHandler {
	return &CalculatorHandler{calculator: calculatorService}
}

func (h *CalculatorHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	// Calculator requests are small. Limiting the body prevents a client from
	// consuming excessive memory or CPU with an unexpectedly large payload.
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	var request types.CalculateRequest
	if err := decoder.Decode(&request); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	// A second decode must reach EOF; otherwise the body contains trailing data
	// or multiple JSON values and is not a single valid API request.
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		writeError(w, http.StatusBadRequest, "request body must contain a single JSON object")
		return
	}
	if len(request.Operands) == 0 {
		writeError(w, http.StatusBadRequest, "missing operands: at least one number is required")
		return
	}

	var (
		result float64
		err    error
	)

	switch request.Operation {
	case "add":
		if len(request.Operands) < 2 {
			writeError(w, http.StatusBadRequest, "add requires at least two operands")
			return
		}
		result = h.calculator.Add(request.Operands...)
	case "subtract":
		if len(request.Operands) != 2 {
			writeError(w, http.StatusBadRequest, "subtract requires exactly two operands")
			return
		}
		result = h.calculator.Subtract(request.Operands[0], request.Operands[1])
	case "multiply":
		if len(request.Operands) < 2 {
			writeError(w, http.StatusBadRequest, "multiply requires at least two operands")
			return
		}
		result = h.calculator.Multiply(request.Operands...)
	case "divide":
		if len(request.Operands) != 2 {
			writeError(w, http.StatusBadRequest, "divide requires exactly two operands")
			return
		}
		result, err = h.calculator.Divide(request.Operands[0], request.Operands[1])
	default:
		writeError(w, http.StatusBadRequest, "unknown operation")
		return
	}

	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	// JSON numbers cannot represent NaN or positive/negative infinity. Reject
	// an overflowed calculation before encoding so clients receive a complete,
	// actionable JSON error instead of a successful status with a broken body.
	if math.IsNaN(result) || math.IsInf(result, 0) {
		writeError(w, http.StatusBadRequest, "calculation result is outside the supported numeric range")
		return
	}

	writeJSON(w, http.StatusOK, types.CalculateResponse{
		Success: true,
		Result:  &result,
	})
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, types.CalculateResponse{
		Success: false,
		Error:   &message,
	})
}

func writeJSON(w http.ResponseWriter, status int, response types.CalculateResponse) {
	// Marshal before committing the status code. If encoding unexpectedly
	// fails, the server can still return a complete JSON 500 response instead
	// of a misleading success status with an empty or partial body.
	payload, err := json.Marshal(response)
	if err != nil {
		status = http.StatusInternalServerError
		payload = []byte(`{"success":false,"error":"failed to encode response"}`)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if _, err := w.Write(append(payload, '\n')); err != nil {
		// The response is already committed, so the only safe action remaining is
		// to record the transport failure for server operators.
		log.Printf("failed to write JSON response: %v", err)
	}
}
