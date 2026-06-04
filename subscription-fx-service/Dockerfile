

# BUILD ──────────────────────────────────────────
FROM golang:1.22-alpine AS builder


RUN apk add --no-cache git protoc protobuf-dev


RUN go install google.golang.org/protobuf/cmd/protoc-gen-go@latest && \
    go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest

WORKDIR /app


COPY go.mod go.sum ./
RUN go mod download


COPY . .


RUN protoc --go_out=./pb --go_opt=paths=source_relative \
           --go-grpc_out=./pb --go-grpc_opt=paths=source_relative \
           proto/subscription_fx.proto


RUN CGO_ENABLED=0 GOOS=linux go build -o /app/bin/server ./cmd/server

# RUNTIME ────────────────────────────────────────
FROM alpine:3.19

# Certificados para llamadas HTTPS (API externa de divisas)
RUN apk --no-cache add ca-certificates tzdata

WORKDIR /app

# Copiar solo el binario compilado
COPY --from=builder /app/bin/server .

# Puerto gRPC
EXPOSE 50051

# Ejecutar el servidor
CMD ["./server"]
