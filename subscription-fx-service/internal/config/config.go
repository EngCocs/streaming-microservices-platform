// internal/config/config.go
package config

import (
	"log"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

// Config contiene todas las variables de entorno del servicio
type Config struct {
	// Servidor
	GRPCPort string
	AppEnv   string

	// Base de datos
	DBHost     string
	DBPort     string
	DBName     string
	DBUser     string
	DBPassword string
	DBSSLMode  string

	// Redis
	RedisHost     string
	RedisPort     string
	RedisPassword string
	RedisDB       int
	FXCacheTTL    int // segundos

	// API externa de divisas
	FXApiURL string
	FXApiKey string

	// JWT
	JWTSecret string

	// Otros servicios gRPC
	AuthServiceAddr         string
	NotificationServiceAddr string
}

// Load lee el archivo .env y devuelve la configuración
func Load() *Config {
	// Intenta cargar el .env — si no existe (en Docker) usa variables del sistema
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using system environment variables")
	}

	redisDB, _ := strconv.Atoi(getEnv("REDIS_DB", "0"))
	fxCacheTTL, _ := strconv.Atoi(getEnv("FX_CACHE_TTL_SECONDS", "3600"))

	return &Config{
		// Servidor
		GRPCPort: getEnv("GRPC_PORT", "50053"),
		AppEnv:   getEnv("APP_ENV", "local"),

		// Base de datos
		DBHost:     getEnv("DB_HOST", "localhost"),
		DBPort:     getEnv("DB_PORT", "5432"),
		DBName:     getEnv("DB_NAME", "subscription_fx_db"),
		DBUser:     getEnv("DB_USER", "admin_sub"),
		DBPassword: getEnv("DB_PASSWORD", "password_sub"),
		DBSSLMode:  getEnv("DB_SSLMODE", "disable"),

		// Redis
		RedisHost:     getEnv("REDIS_HOST", "localhost"),
		RedisPort:     getEnv("REDIS_PORT", "6379"),
		RedisPassword: getEnv("REDIS_PASSWORD", ""),
		RedisDB:       redisDB,
		FXCacheTTL:    fxCacheTTL,

		// API externa
		FXApiURL: getEnv("FX_API_URL", ""),
		FXApiKey: getEnv("FX_API_KEY", ""),

		// JWT
		JWTSecret: getEnv("JWT_SECRET", ""),

		// Otros servicios
		AuthServiceAddr:         getEnv("AUTH_SERVICE_ADDR", "auth_service:50051"),
		NotificationServiceAddr: getEnv("NOTIFICATION_SERVICE_ADDR", "playback_notification_service:50055"),
	}
}

// getEnv lee una variable de entorno o devuelve un valor por defecto
func getEnv(key, defaultValue string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return defaultValue
}
