// cmd/server/main.go
package main

import (
	"fmt"
	"log"
	"net"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/config"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/db"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/handler"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/repository"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/service"
	pb "github.com/SA_PROYECTO_G2/subscription-fx-service/pb"
	"google.golang.org/grpc"
	"google.golang.org/grpc/reflection"
)

func main() {
	// Cargar configuración desde .env
	cfg := config.Load()
	log.Printf(" Starting Subscription & FX Service [%s] on port %s", cfg.AppEnv, cfg.GRPCPort)

	// Conectar PostgreSQL
	database, err := db.NewPostgresConnection(cfg)
	if err != nil {
		log.Fatalf(" Failed to connect to PostgreSQL: %v", err)
	}
	defer database.Close()

	// Conectar Redis
	redisRepo, err := repository.NewRedisRepository(cfg)
	if err != nil {
		log.Fatalf(" Failed to connect to Redis: %v", err)
	}

	// Repositorios
	planRepo := repository.NewPlanRepository(database)
	subRepo := repository.NewSubscriptionRepository(database)
	fxRepo := repository.NewFXRepository(database)

	// Servicios
	fxSvc := service.NewFXService(fxRepo, redisRepo, cfg)
	subSvc := service.NewSubscriptionService(subRepo, planRepo, fxSvc)

	// Handlers
	subHandler := handler.NewSubscriptionHandler(subSvc)
	fxHandler := handler.NewFXHandler(fxSvc)

	// Servidor gRPC
	grpcServer := grpc.NewServer()
	pb.RegisterSubscriptionServiceServer(grpcServer, subHandler)
	pb.RegisterFXServiceServer(grpcServer, fxHandler)

	// Reflection para probar con grpcurl o Postman
	reflection.Register(grpcServer)

	// Levantar listener TCP
	lis, err := net.Listen("tcp", fmt.Sprintf(":%s", cfg.GRPCPort))
	if err != nil {
		log.Fatalf(" Failed to listen on port %s: %v", cfg.GRPCPort, err)
	}

	log.Printf("✅ gRPC server listening on :%s", cfg.GRPCPort)

	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf(" Failed to serve: %v", err)
	}
}
