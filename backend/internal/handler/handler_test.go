package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"calculator-backend/internal/calculator"
	"calculator-backend/internal/types"
)

func TestCalculatorHandler_ServeHTTP(t *testing.T) {
	result := func(value float64) *float64 { return &value }

	tests := []struct {
		name          string
		method        string
		body          string
		wantStatus    int
		wantResult    *float64
		wantError     string
		wantAllowPost bool
	}{
		{
			name:       "variadic add succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1.25,2.5,3.75,4.5]}`,
			wantStatus: http.StatusOK,
			wantResult: result(12),
		},
		{
			name:       "variadic multiply succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"multiply","operands":[1.5,2,3,4]}`,
			wantStatus: http.StatusOK,
			wantResult: result(36),
		},
		{
			name:       "binary subtract succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"subtract","operands":[10,3.5]}`,
			wantStatus: http.StatusOK,
			wantResult: result(6.5),
		},
		{
			name:       "binary divide succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"divide","operands":[10,4]}`,
			wantStatus: http.StatusOK,
			wantResult: result(2.5),
		},
		{
			name:       "exponentiate succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"exponentiate","operands":[2,8]}`,
			wantStatus: http.StatusOK,
			wantResult: result(256),
		},
		{
			name:       "square root succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"square_root","operands":[81]}`,
			wantStatus: http.StatusOK,
			wantResult: result(9),
		},
		{
			name:       "percentage succeeds",
			method:     http.MethodPost,
			body:       `{"operation":"percentage","operands":[200,10]}`,
			wantStatus: http.StatusOK,
			wantResult: result(20),
		},
		{
			name:       "missing operands",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "missing operands: at least one number is required",
		},
		{
			name:       "add has insufficient operands",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "add requires at least two operands",
		},
		{
			name:       "multiply has insufficient operands",
			method:     http.MethodPost,
			body:       `{"operation":"multiply","operands":[1]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "multiply requires at least two operands",
		},
		{
			name:       "subtract has excessive operands",
			method:     http.MethodPost,
			body:       `{"operation":"subtract","operands":[10,3,1]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "subtract requires exactly two operands",
		},
		{
			name:       "divide has excessive operands",
			method:     http.MethodPost,
			body:       `{"operation":"divide","operands":[10,2,1]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "divide requires exactly two operands",
		},
		{
			name:       "division by zero",
			method:     http.MethodPost,
			body:       `{"operation":"divide","operands":[10,0]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "division by zero is undefined",
		},
		{
			name:       "square root of negative number",
			method:     http.MethodPost,
			body:       `{"operation":"square_root","operands":[-1]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "square root of a negative number is undefined",
		},
		{
			name:       "exponentiate has incorrect operand count",
			method:     http.MethodPost,
			body:       `{"operation":"exponentiate","operands":[2]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "exponentiate requires exactly two operands",
		},
		{
			name:       "square root has incorrect operand count",
			method:     http.MethodPost,
			body:       `{"operation":"square_root","operands":[4,9]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "square_root requires exactly one operand",
		},
		{
			name:       "percentage has incorrect operand count",
			method:     http.MethodPost,
			body:       `{"operation":"percentage","operands":[10]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "percentage requires exactly two operands",
		},
		{
			name:       "unknown operation",
			method:     http.MethodPost,
			body:       `{"operation":"power","operands":[2,3]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "unknown operation",
		},
		{
			name:       "arithmetic overflow",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1e308,1e308]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "calculation result is outside the supported numeric range",
		},
		{
			name:       "malformed JSON",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1,2]`,
			wantStatus: http.StatusBadRequest,
			wantError:  "invalid request body",
		},
		{
			name:       "unknown JSON field",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1,2],"unexpected":true}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "invalid request body",
		},
		{
			name:       "multiple JSON values",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1,2]} {"operation":"add","operands":[3,4]}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "request body must contain a single JSON object",
		},
		{
			name:       "trailing JSON data",
			method:     http.MethodPost,
			body:       `{"operation":"add","operands":[1,2]} trailing`,
			wantStatus: http.StatusBadRequest,
			wantError:  "request body must contain a single JSON object",
		},
		{
			name:       "request body exceeds four kilobytes",
			method:     http.MethodPost,
			body:       strings.Repeat(" ", maxRequestBodyBytes+1) + `{}`,
			wantStatus: http.StatusBadRequest,
			wantError:  "invalid request body",
		},
		{
			name:          "GET is not allowed",
			method:        http.MethodGet,
			wantStatus:    http.StatusMethodNotAllowed,
			wantError:     "method not allowed",
			wantAllowPost: true,
		},
		{
			name:          "PUT is not allowed",
			method:        http.MethodPut,
			wantStatus:    http.StatusMethodNotAllowed,
			wantError:     "method not allowed",
			wantAllowPost: true,
		},
	}

	handler := NewCalculatorHandler(calculator.NewCalculator())

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest(test.method, "/api/v1/calculate", strings.NewReader(test.body))
			request.Header.Set("Content-Type", "application/json")
			recorder := httptest.NewRecorder()

			handler.ServeHTTP(recorder, request)

			if recorder.Code != test.wantStatus {
				t.Fatalf("status = %d; want %d; body = %s", recorder.Code, test.wantStatus, recorder.Body.String())
			}
			if got := recorder.Header().Get("Content-Type"); got != "application/json" {
				t.Errorf("Content-Type = %q; want %q", got, "application/json")
			}
			if test.wantAllowPost {
				if got := recorder.Header().Get("Allow"); got != http.MethodPost {
					t.Errorf("Allow = %q; want %q", got, http.MethodPost)
				}
			}

			var response types.CalculateResponse
			if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
				t.Fatalf("decode response: %v; body = %s", err, recorder.Body.String())
			}

			var fields map[string]json.RawMessage
			if err := json.Unmarshal(recorder.Body.Bytes(), &fields); err != nil {
				t.Fatalf("decode response fields: %v", err)
			}

			wantSuccess := test.wantStatus == http.StatusOK
			if response.Success != wantSuccess {
				t.Errorf("success = %v; want %v", response.Success, wantSuccess)
			}
			if wantSuccess {
				if response.Result == nil || *response.Result != *test.wantResult {
					t.Errorf("result = %v; want %v", response.Result, *test.wantResult)
				}
				if _, exists := fields["result"]; !exists {
					t.Error("result key is missing from successful response")
				}
				if _, exists := fields["error"]; exists {
					t.Error("error key must be omitted from successful response")
				}
				return
			}

			if response.Error == nil || *response.Error != test.wantError {
				t.Errorf("error = %v; want %q", response.Error, test.wantError)
			}
			if _, exists := fields["error"]; !exists {
				t.Error("error key is missing from error response")
			}
			if _, exists := fields["result"]; exists {
				t.Error("result key must be omitted from error response")
			}
		})
	}
}
