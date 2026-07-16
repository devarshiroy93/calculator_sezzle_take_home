package calculator

import "testing"

func TestAdd(t *testing.T) {
	tests := []struct {
		name     string
		operands []float64
		want     float64
	}{
		{name: "positive numbers", operands: []float64{12.5, 7.25}, want: 19.75},
		{name: "negative numbers", operands: []float64{-12.5, -7.25}, want: -19.75},
		{name: "zeroes", operands: []float64{0.0, 0.0}, want: 0.0},
		{name: "multiple operands", operands: []float64{1.25, 2.5, 3.75, 4.5}, want: 12.0},
		{name: "strip binary drift", operands: []float64{0.1, 0.2}, want: 0.3},
		{name: "round to ten decimal places", operands: []float64{1.12345678906, 0.0}, want: 1.1234567891},
		{name: "preserve large finite result", operands: []float64{1e308, 0.0}, want: 1e308},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			calculator := NewCalculator()
			if got := calculator.Add(test.operands...); got != test.want {
				t.Fatalf("Add(%v) = %v; want %v", test.operands, got, test.want)
			}
		})
	}
}

func TestSubtract(t *testing.T) {
	tests := []struct {
		name       string
		a, b, want float64
	}{
		{name: "positive numbers", a: 12.5, b: 7.25, want: 5.25},
		{name: "negative numbers", a: -12.5, b: -7.25, want: -5.25},
		{name: "zeroes", a: 0.0, b: 0.0, want: 0.0},
		{name: "strip binary drift", a: 0.3, b: 0.1, want: 0.2},
		{name: "round to ten decimal places", a: 1.12345678916, b: 0.0000000001, want: 1.1234567891},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			calculator := NewCalculator()
			if got := calculator.Subtract(test.a, test.b); got != test.want {
				t.Fatalf("Subtract(%v, %v) = %v; want %v", test.a, test.b, got, test.want)
			}
		})
	}
}

func TestMultiply(t *testing.T) {
	tests := []struct {
		name     string
		operands []float64
		want     float64
	}{
		{name: "positive numbers", operands: []float64{4.5, 2.0}, want: 9.0},
		{name: "negative numbers", operands: []float64{-4.5, 2.0}, want: -9.0},
		{name: "multiply by zero", operands: []float64{4.5, 0.0}, want: 0.0},
		{name: "multiple operands", operands: []float64{1.5, 2.0, 3.0, 4.0}, want: 36.0},
		{name: "strip binary drift", operands: []float64{0.1, 0.2}, want: 0.02},
		{name: "round to ten decimal places", operands: []float64{1.23456789016, 1.0}, want: 1.2345678902},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			calculator := NewCalculator()
			if got := calculator.Multiply(test.operands...); got != test.want {
				t.Fatalf("Multiply(%v) = %v; want %v", test.operands, got, test.want)
			}
		})
	}
}

func TestDivide(t *testing.T) {
	tests := []struct {
		name        string
		a, b, want  float64
		wantErr     bool
		wantErrText string
	}{
		{name: "positive numbers", a: 10.0, b: 2.0, want: 5.0},
		{name: "negative numbers", a: -10.0, b: 2.0, want: -5.0},
		{name: "zero numerator", a: 0.0, b: 2.0, want: 0.0},
		{name: "fractional result", a: 1.0, b: 4.0, want: 0.25},
		{name: "repeating fractional result", a: 2.0, b: 3.0, want: 0.6666666667},
		{
			name:        "division by zero",
			a:           10.0,
			b:           0.0,
			want:        0.0,
			wantErr:     true,
			wantErrText: "division by zero is undefined",
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			calculator := NewCalculator()
			got, err := calculator.Divide(test.a, test.b)

			if test.wantErr {
				if err == nil {
					t.Fatalf("Divide(%v, %v) error = nil; want %q", test.a, test.b, test.wantErrText)
				}
				if err.Error() != test.wantErrText {
					t.Fatalf("Divide(%v, %v) error = %q; want %q", test.a, test.b, err.Error(), test.wantErrText)
				}
			} else if err != nil {
				t.Fatalf("Divide(%v, %v) returned unexpected error: %v", test.a, test.b, err)
			}

			if got != test.want {
				t.Fatalf("Divide(%v, %v) = %v; want %v", test.a, test.b, got, test.want)
			}
		})
	}
}
