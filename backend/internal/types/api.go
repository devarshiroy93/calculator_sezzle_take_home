package types

type CalculateRequest struct {
	Operation string    `json:"operation"`
	Operands  []float64 `json:"operands"`
}

type CalculateResponse struct {
	Success bool     `json:"success"`
	Result  *float64 `json:"result,omitempty"`
	Error   *string  `json:"error,omitempty"`
}
