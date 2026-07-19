package middleware

import (
	"log/slog"
	"net/http"
	"time"
)

type ResponseRecorder struct {
	// Embed the original ResponseWriter.
	// This means responseRecorder automatically gets all the methods
	// of http.ResponseWriter unless we override them.
	// It also lets us forward calls to the real ResponseWriter.
	http.ResponseWriter

	// Int property for storing the status of each request
	status int

	//boolean property to check if the header has already been written or not
	//ResponseWriter only lets us write the header once
	headerWritten bool
}

func (recorder *ResponseRecorder) WriteHeader(status int) {

	//ignore if the header has already been written
	if recorder.headerWritten {
		return
	}

	//record the status
	recorder.status = status
	//set the headerWritten as true
	recorder.headerWritten = true

	//forward the request to the actual responseWriter
	recorder.ResponseWriter.WriteHeader(status)
}

func (recorder *ResponseRecorder) Write(body []byte) (int, error) {

	//if status is not written  then set as 200 OK
	if !recorder.headerWritten {
		recorder.WriteHeader(http.StatusOK)

	}

	//forward the response to the ResponseWriter;
	return recorder.ResponseWriter.Write(body)
}

func RequestLogger(logger *slog.Logger, next http.Handler) http.Handler {

	//Defining the function to be passed into the HandlerFunc interface
	handlerFunc := func(w http.ResponseWriter, r *http.Request) {
		startedAt := time.Now()

		recorder := &ResponseRecorder{
			ResponseWriter: w,
			status:         http.StatusOK,
		}

		next.ServeHTTP(recorder, r)

		logger.Info(
			"http request completed",
			"method", r.Method,
			"path", r.URL.Path,
			"status", recorder.status,
			"duration", time.Since(startedAt),
		)
	}
	// Convert the normal function into an http.Handler.
	return http.HandlerFunc(handlerFunc)
}
