package handler

import (
	"math"
	"net/http"

	"calculator-backend/internal/calculator"
	"calculator-backend/internal/types"
)

type CalculatorHandler struct {
	calculator *calculator.Calculator
}

func NewCalculatorHandler(calculatorService *calculator.Calculator) *CalculatorHandler {
	return &CalculatorHandler{calculator: calculatorService}
}

// ServeHTTP orchestrates the request lifecycle while delegating decoding,
// validation, calculation, and response serialization to focused helpers.
func (h *CalculatorHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, http.StatusMethodNotAllowed, "method not allowed")
		return
	}

	request, err := decodeCalculateRequest(w, r)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if err := validateRequest(request); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	result, err := h.calculate(request)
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
