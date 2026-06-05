// internal/db/postgres.go
package db

import (
	"database/sql"
	"fmt"
	"log"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/config"
	_ "github.com/lib/pq" // driver PostgreSQL
)

// NewPostgresConnection crea y verifica la conexión a PostgreSQL
func NewPostgresConnection(cfg *config.Config) (*sql.DB, error) {
	dsn := fmt.Sprintf(
		"host=%s port=%s dbname=%s user=%s password=%s sslmode=%s",
		cfg.DBHost,
		cfg.DBPort,
		cfg.DBName,
		cfg.DBUser,
		cfg.DBPassword,
		cfg.DBSSLMode,
	)

	db, err := sql.Open("postgres", dsn)
	if err != nil {
		return nil, fmt.Errorf("error opening database: %w", err)
	}

	// Verificar que la conexión funciona
	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("error connecting to database: %w", err)
	}

	// Pool de conexiones
	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(5)

	log.Println("✅ PostgreSQL connected successfully")
	return db, nil
}
