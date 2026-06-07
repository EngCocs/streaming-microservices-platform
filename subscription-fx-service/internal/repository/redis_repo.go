// internal/repository/redis_repo.go
package repository

import (
	"context"
	"fmt"
	"log"
	"strconv"
	"time"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/config"
	"github.com/redis/go-redis/v9"
)

type RedisRepository struct {
	client *redis.Client
	ttl    time.Duration
}

// NewRedisRepository conexion a Redis
func NewRedisRepository(cfg *config.Config) (*RedisRepository, error) {
	client := redis.NewClient(&redis.Options{
		Addr:     fmt.Sprintf("%s:%s", cfg.RedisHost, cfg.RedisPort),
		Password: cfg.RedisPassword,
		DB:       cfg.RedisDB,
	})

	// Verificar conexion
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := client.Ping(ctx).Err(); err != nil {
		return nil, fmt.Errorf("error connecting to Redis: %w", err)
	}

	log.Println("✅ Redis connected successfully")
	return &RedisRepository{
		client: client,
		ttl:    time.Duration(cfg.FXCacheTTL) * time.Second,
	}, nil
}

// GetRate obtiene una tasa de cambio desde Redis
func (r *RedisRepository) GetRate(ctx context.Context, from, to string) (float64, bool) {
	key := fmt.Sprintf("fx:%s:%s", from, to)
	val, err := r.client.Get(ctx, key).Result()
	if err != nil {
		// Cache miss o Redis no disponible
		return 0, false
	}

	rate, err := strconv.ParseFloat(val, 64)
	if err != nil {
		return 0, false
	}

	return rate, true
}

// SetRate guarda una tasa de cambio en Redis con TTL
func (r *RedisRepository) SetRate(ctx context.Context, from, to string, rate float64) error {
	key := fmt.Sprintf("fx:%s:%s", from, to)
	val := strconv.FormatFloat(rate, 'f', 6, 64)
	return r.client.Set(ctx, key, val, r.ttl).Err()
}

// DeleteRate elimina una tasa del cache para forzar refresh
func (r *RedisRepository) DeleteRate(ctx context.Context, from, to string) error {
	key := fmt.Sprintf("fx:%s:%s", from, to)
	return r.client.Del(ctx, key).Err()
}
