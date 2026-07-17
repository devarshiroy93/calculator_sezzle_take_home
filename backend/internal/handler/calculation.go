package handler

import (
	"errors"

	"calculator-backend/internal/types"
)

// calculate dispatches a validated request to the appropriate calculator
// operation without taking on HTTP parsing or response responsibilities.
func (h *CalculatorHandler) calculate(request types.CalculateRequest) (float64, error) {
	switch request.Operation {
	case "add":
		return h.calculator.Add(request.Operands...), nil
	case "subtract":
		return h.calculator.Subtract(request.Operands[0], request.Operands[1]), nil
	case "multiply":
		return h.calculator.Multiply(request.Operands...), nil
	case "divide":
		return h.calculator.Divide(request.Operands[0], request.Operands[1])
	case "exponentiate":
		return h.calculator.Exponentiate(request.Operands[0], request.Operands[1]), nil
	case "square_root":
		return h.calculator.SquareRoot(request.Operands[0])
	case "percentage":
		return h.calculator.Percentage(request.Operands[0], request.Operands[1]), nil
	default:
		// Keep this guard even though validateRequest rejects unknown operations;
		// calculate remains safe if it is called independently in the future.
		return 0, errors.New("unknown operation")
	}
}
