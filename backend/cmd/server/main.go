package main

import (
	"errors"
	"log/slog"
	"net/http"
	"os"
	"time"

	"calculator-backend/internal/calculator"
	"calculator-backend/internal/handler"
	"calculator-backend/internal/middleware"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	logger := slog.New(slog.NewTextHandler(os.Stdout, nil))

	calculatorService := calculator.NewCalculator()
	calculatorHandler := handler.NewCalculatorHandler(calculatorService)
	router := newRouter(calculatorHandler)
	server := newServer(port, middleware.RequestLogger(logger, router))

	logger.Info("calculator server starting", "port", port)
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		logger.Error("calculator server stopped unexpectedly", "error", err)
		os.Exit(1)
	}
}

// newRouter constructs the application routes independently from server
// startup so routing behavior can be verified without opening a network port.
func newRouter(calculatorHandler http.Handler) *http.ServeMux {
	mux := http.NewServeMux()

	// Register only the path so the handler owns method validation and can
	// return the same JSON error shape for unsupported HTTP methods.
	mux.Handle("/api/v1/calculate", calculatorHandler)

	// Register the health endpoint method
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
	})
	return mux
}

// newServer centralizes HTTP server configuration and allows tests to inspect
// the address, handler, and defensive timeout settings without starting it.
func newServer(port string, handler http.Handler) *http.Server {
	// Explicit timeouts prevent slow or stalled clients from retaining server
	// connections and associated resources indefinitely.
	return &http.Server{
		Addr:              ":" + port,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
}
