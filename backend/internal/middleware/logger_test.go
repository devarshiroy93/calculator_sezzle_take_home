package middleware

import (
	"context"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestResponseRecorder_WriteHeader(t *testing.T) {
	tests := []struct {
		name       string
		status     int
		wantStatus int
	}{
		{name: "records success status", status: http.StatusCreated, wantStatus: http.StatusCreated},
		{name: "records client error status", status: http.StatusBadRequest, wantStatus: http.StatusBadRequest},
		{name: "records server error status", status: http.StatusInternalServerError, wantStatus: http.StatusInternalServerError},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			underlying := httptest.NewRecorder()
			recorder := &ResponseRecorder{
				ResponseWriter: underlying,
				status:         http.StatusOK,
			}

			recorder.WriteHeader(test.status)

			if recorder.status != test.wantStatus {
				t.Errorf("recorded status = %d; want %d", recorder.status, test.wantStatus)
			}
			if underlying.Code != test.wantStatus {
				t.Errorf("forwarded status = %d; want %d", underlying.Code, test.wantStatus)
			}
			if !recorder.headerWritten {
				t.Error("headerWritten = false; want true")
			}
		})
	}
}

func TestResponseRecorder_WriteHeaderUsesFirstStatus(t *testing.T) {
	underlying := httptest.NewRecorder()
	recorder := &ResponseRecorder{
		ResponseWriter: underlying,
		status:         http.StatusOK,
	}

	recorder.WriteHeader(http.StatusAccepted)
	recorder.WriteHeader(http.StatusInternalServerError)

	if recorder.status != http.StatusAccepted {
		t.Errorf("recorded status = %d; want %d", recorder.status, http.StatusAccepted)
	}
	if underlying.Code != http.StatusAccepted {
		t.Errorf("forwarded status = %d; want %d", underlying.Code, http.StatusAccepted)
	}
}

func TestResponseRecorder_Write(t *testing.T) {
	tests := []struct {
		name             string
		initialStatus    int
		body             string
		wantStatus       int
		wantBody         string
		wantByteCount    int
		writeHeaderFirst bool
	}{
		{
			name:          "defaults to OK and forwards body",
			body:          "response body",
			wantStatus:    http.StatusOK,
			wantBody:      "response body",
			wantByteCount: len("response body"),
		},
		{
			name:             "preserves explicit status and forwards body",
			initialStatus:    http.StatusCreated,
			body:             "created",
			wantStatus:       http.StatusCreated,
			wantBody:         "created",
			wantByteCount:    len("created"),
			writeHeaderFirst: true,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			underlying := httptest.NewRecorder()
			recorder := &ResponseRecorder{
				ResponseWriter: underlying,
				status:         http.StatusOK,
			}
			if test.writeHeaderFirst {
				recorder.WriteHeader(test.initialStatus)
			}

			written, err := recorder.Write([]byte(test.body))
			if err != nil {
				t.Fatalf("Write() error = %v", err)
			}

			if written != test.wantByteCount {
				t.Errorf("Write() bytes = %d; want %d", written, test.wantByteCount)
			}
			if recorder.status != test.wantStatus {
				t.Errorf("recorded status = %d; want %d", recorder.status, test.wantStatus)
			}
			if underlying.Code != test.wantStatus {
				t.Errorf("forwarded status = %d; want %d", underlying.Code, test.wantStatus)
			}
			if underlying.Body.String() != test.wantBody {
				t.Errorf("forwarded body = %q; want %q", underlying.Body.String(), test.wantBody)
			}
		})
	}
}

func TestRequestLogger(t *testing.T) {
	tests := []struct {
		name       string
		method     string
		target     string
		status     int
		writeBody  bool
		wantPath   string
		wantStatus int
	}{
		{
			name:       "logs successful request",
			method:     http.MethodGet,
			target:     "/health",
			status:     http.StatusNoContent,
			wantPath:   "/health",
			wantStatus: http.StatusNoContent,
		},
		{
			name:       "logs failed request",
			method:     http.MethodPost,
			target:     "/api/v1/calculate",
			status:     http.StatusBadRequest,
			wantPath:   "/api/v1/calculate",
			wantStatus: http.StatusBadRequest,
		},
		{
			name:       "logs implicit OK and excludes query from path",
			method:     http.MethodPut,
			target:     "/implicit?source=test",
			writeBody:  true,
			wantPath:   "/implicit",
			wantStatus: http.StatusOK,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			capture := &capturingHandler{}
			logger := slog.New(capture)
			handlerCalls := 0
			next := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				handlerCalls++
				// Ensure the measured operation has a duration greater than zero.
				time.Sleep(time.Millisecond)
				if test.writeBody {
					_, _ = w.Write([]byte("ok"))
					return
				}
				w.WriteHeader(test.status)
			})

			request := httptest.NewRequest(test.method, test.target, nil)
			response := httptest.NewRecorder()
			RequestLogger(logger, next).ServeHTTP(response, request)

			if handlerCalls != 1 {
				t.Fatalf("wrapped handler calls = %d; want 1", handlerCalls)
			}
			if len(capture.records) != 1 {
				t.Fatalf("log records = %d; want 1", len(capture.records))
			}

			record := capture.records[0]
			if record.message != "http request completed" {
				t.Errorf("log message = %q; want %q", record.message, "http request completed")
			}
			assertStringAttribute(t, record.attributes, "method", test.method)
			assertStringAttribute(t, record.attributes, "path", test.wantPath)
			assertInt64Attribute(t, record.attributes, "status", int64(test.wantStatus))

			duration, exists := record.attributes["duration"]
			if !exists {
				t.Fatal("duration attribute is missing")
			}
			if duration.Kind() != slog.KindDuration {
				t.Fatalf("duration kind = %v; want %v", duration.Kind(), slog.KindDuration)
			}
			if duration.Duration() <= 0 {
				t.Errorf("duration = %v; want a positive duration", duration.Duration())
			}
		})
	}
}

type capturedRecord struct {
	message    string
	attributes map[string]slog.Value
}

// capturingHandler stores structured records in memory so tests can assert on
// slog values directly without relying on console output or text formatting.
type capturingHandler struct {
	records []capturedRecord
}

func (handler *capturingHandler) Enabled(context.Context, slog.Level) bool {
	return true
}

func (handler *capturingHandler) Handle(_ context.Context, record slog.Record) error {
	attributes := make(map[string]slog.Value, record.NumAttrs())
	record.Attrs(func(attribute slog.Attr) bool {
		attributes[attribute.Key] = attribute.Value
		return true
	})
	handler.records = append(handler.records, capturedRecord{
		message:    record.Message,
		attributes: attributes,
	})
	return nil
}

func (handler *capturingHandler) WithAttrs([]slog.Attr) slog.Handler {
	return handler
}

func (handler *capturingHandler) WithGroup(string) slog.Handler {
	return handler
}

func assertStringAttribute(t *testing.T, attributes map[string]slog.Value, key, want string) {
	t.Helper()
	attribute, exists := attributes[key]
	if !exists {
		t.Fatalf("%s attribute is missing", key)
	}
	if got := attribute.String(); got != want {
		t.Errorf("%s = %q; want %q", key, got, want)
	}
}

func assertInt64Attribute(t *testing.T, attributes map[string]slog.Value, key string, want int64) {
	t.Helper()
	attribute, exists := attributes[key]
	if !exists {
		t.Fatalf("%s attribute is missing", key)
	}
	if got := attribute.Int64(); got != want {
		t.Errorf("%s = %d; want %d", key, got, want)
	}
}
