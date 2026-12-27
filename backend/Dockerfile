# syntax=docker/dockerfile:1
FROM golang:alpine AS builder

WORKDIR /src
RUN apk add --no-cache ca-certificates git

COPY go.mod ./
COPY . .
RUN go mod tidy && CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/ignito-api ./cmd/api

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata && adduser -D -H -u 10001 ignito
USER ignito
COPY --from=builder /out/ignito-api /usr/local/bin/ignito-api

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/ignito-api"]
