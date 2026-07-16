package main

import (
	"errors"
	"log"
	"net/http"
	"os"
	"time"

	"calculator-backend/internal/calculator"
	"calculator-backend/internal/handler"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	calculatorService := calculator.NewCalculator()
	calculatorHandler := handler.NewCalculatorHandler(calculatorService)

	mux := http.NewServeMux()

	// Register only the path so the handler owns method validation and can
	// return the same JSON error shape for unsupported HTTP methods.
	mux.Handle("/api/v1/calculate", calculatorHandler)

	// Explicit timeouts prevent slow or stalled clients from retaining server
	// connections and associated resources indefinitely.
	server := &http.Server{
		Addr:              ":" + port,
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	log.Printf("calculator server listening on port %s", port)
	if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Fatal(err)
	}
}
