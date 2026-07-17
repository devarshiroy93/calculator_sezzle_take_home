package handler

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"

	"calculator-backend/internal/types"
)

const maxRequestBodyBytes = 4 * 1024

// decodeCalculateRequest applies HTTP transport constraints and returns a
// decoded request without taking on operation or operand validation.
func decodeCalculateRequest(w http.ResponseWriter, r *http.Request) (types.CalculateRequest, error) {
	// Calculator requests are small. Limiting the body prevents a client from
	// consuming excessive memory or CPU with an unexpectedly large payload.
	r.Body = http.MaxBytesReader(w, r.Body, maxRequestBodyBytes)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	var request types.CalculateRequest
	if err := decoder.Decode(&request); err != nil {
		return types.CalculateRequest{}, errors.New("invalid request body")
	}

	// A second decode must reach EOF; otherwise the body contains trailing data
	// or multiple JSON values and is not a single valid API request.
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		return types.CalculateRequest{}, errors.New("request body must contain a single JSON object")
	}

	return request, nil
}

// validateRequest enforces the API contract for supported operations and
// their required operand counts. Arithmetic rules remain in the calculator.
func validateRequest(request types.CalculateRequest) error {
	if len(request.Operands) == 0 {
		return errors.New("missing operands: at least one number is required")
	}

	switch request.Operation {
	case "add":
		if len(request.Operands) < 2 {
			return errors.New("add requires at least two operands")
		}
	case "subtract":
		if len(request.Operands) != 2 {
			return errors.New("subtract requires exactly two operands")
		}
	case "multiply":
		if len(request.Operands) < 2 {
			return errors.New("multiply requires at least two operands")
		}
	case "divide":
		if len(request.Operands) != 2 {
			return errors.New("divide requires exactly two operands")
		}
	case "exponentiate":
		if len(request.Operands) != 2 {
			return errors.New("exponentiate requires exactly two operands")
		}
	case "square_root":
		if len(request.Operands) != 1 {
			return errors.New("square_root requires exactly one operand")
		}
	case "percentage":
		if len(request.Operands) != 2 {
			return errors.New("percentage requires exactly two operands")
		}
	default:
		return errors.New("unknown operation")
	}

	return nil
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
