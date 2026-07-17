FROM golang:1.22-alpine AS builder

WORKDIR /src

# Download dependencies before copying source so this layer remains cached
# until the module files change.
COPY go.mod go.sum ./
RUN go mod download

COPY . .

# The service has no CGO dependency, so produce a small static Linux binary.
RUN CGO_ENABLED=0 GOOS=linux go build \
    -trimpath \
    -ldflags="-s -w" \
    -o /out/calculator \
    ./cmd/server

FROM alpine:3.20 AS runtime

RUN addgroup -S calculator && adduser -S -G calculator calculator

WORKDIR /app

COPY --from=builder --chown=calculator:calculator /out/calculator ./calculator

ENV PORT=8080
EXPOSE 8080

USER calculator

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://127.0.0.1:${PORT}/health || exit 1

ENTRYPOINT ["/app/calculator"]
