package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestHealthEndpoint(t *testing.T) {
	calculatorHandler := http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		t.Fatal("calculator handler must not be called for the health endpoint")
	})
	router := newRouter(calculatorHandler)
	request := httptest.NewRequest(http.MethodGet, "/health", nil)
	recorder := httptest.NewRecorder()

	router.ServeHTTP(recorder, request)

	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d; want %d", recorder.Code, http.StatusOK)
	}
	if recorder.Body.Len() != 0 {
		t.Fatalf("body = %q; want an empty body", recorder.Body.String())
	}
}

func TestNewServer(t *testing.T) {
	handler := http.NewServeMux()
	server := newServer("9090", handler)

	if server.Addr != ":9090" {
		t.Errorf("Addr = %q; want %q", server.Addr, ":9090")
	}
	if server.Handler != handler {
		t.Error("Handler does not match the provided handler")
	}
	if server.ReadHeaderTimeout != 5*time.Second {
		t.Errorf("ReadHeaderTimeout = %v; want %v", server.ReadHeaderTimeout, 5*time.Second)
	}
	if server.ReadTimeout != 10*time.Second {
		t.Errorf("ReadTimeout = %v; want %v", server.ReadTimeout, 10*time.Second)
	}
	if server.WriteTimeout != 10*time.Second {
		t.Errorf("WriteTimeout = %v; want %v", server.WriteTimeout, 10*time.Second)
	}
	if server.IdleTimeout != 60*time.Second {
		t.Errorf("IdleTimeout = %v; want %v", server.IdleTimeout, 60*time.Second)
	}
}
