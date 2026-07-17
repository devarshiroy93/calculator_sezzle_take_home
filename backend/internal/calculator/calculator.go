// Package calculator provides basic arithmetic operations with controlled
// floating-point precision.
package calculator

import (
	"errors"
	"math"
)

const maximumPrecision = 10

// Calculator performs basic arithmetic operations.
// It has no internal state, so one instance can be reused across calls.
type Calculator struct{}

// NewCalculator creates a Calculator and returns a pointer to it.
func NewCalculator() *Calculator {
	return &Calculator{}
}

// roundToFixed rounds val to the requested number of decimal places. Precision
// is constrained to the supported range of zero through ten decimal places.
func roundToFixed(val float64, precision int) float64 {
	if precision < 0 {
		precision = 0
	}
	if precision > maximumPrecision {
		precision = maximumPrecision
	}

	factor := math.Pow10(precision)

	// Scaling a large, finite value can overflow to infinity even though the
	// original calculation was representable. At this magnitude, float64 has
	// no fractional precision left to round, so returning val preserves the
	// valid result without introducing an artificial infinity.
	if !math.IsNaN(val) && !math.IsInf(val, 0) && math.Abs(val) > math.MaxFloat64/factor {
		return val
	}

	return math.Round(val*factor) / factor
}

// Add returns the sum of the operands, rounded to at most ten decimal places.
func (c *Calculator) Add(operands ...float64) float64 {
	if len(operands) == 0 {
		return 0.0
	}

	var result float64
	for _, operand := range operands {
		result += operand
	}

	return roundToFixed(result, maximumPrecision)
}

// Subtract returns b subtracted from a, rounded to at most ten decimal places.
func (c *Calculator) Subtract(a, b float64) float64 {
	return roundToFixed(a-b, maximumPrecision)
}

// Multiply returns the product of the operands, rounded to at most ten decimal places.
func (c *Calculator) Multiply(operands ...float64) float64 {
	if len(operands) == 0 {
		return 0.0
	}

	result := operands[0]
	for _, operand := range operands[1:] {
		result *= operand
	}

	return roundToFixed(result, maximumPrecision)
}

// Divide returns a divided by b, rounded to at most ten decimal places. Division
// by exactly zero is rejected because its mathematical result is undefined.
func (c *Calculator) Divide(a, b float64) (float64, error) {
	if b == 0.0 {
		return 0.0, errors.New("division by zero is undefined")
	}

	return roundToFixed(a/b, maximumPrecision), nil
}

// Exponentiate raises base to exponent and rounds the result to at most ten
// decimal places. Non-finite results are rejected by the HTTP boundary.
func (c *Calculator) Exponentiate(base, exponent float64) float64 {
	return roundToFixed(math.Pow(base, exponent), maximumPrecision)
}

// SquareRoot returns the square root of value, rounded to at most ten decimal
// places. A negative value has no real square root and is rejected.
func (c *Calculator) SquareRoot(value float64) (float64, error) {
	if value < 0 {
		return 0.0, errors.New("square root of a negative number is undefined")
	}

	return roundToFixed(math.Sqrt(value), maximumPrecision), nil
}

// Percentage returns percent percent of value, rounded to at most ten decimal
// places. For example, Percentage(200, 10) returns 20.
func (c *Calculator) Percentage(value, percent float64) float64 {
	return roundToFixed(value*percent/100, maximumPrecision)
}
