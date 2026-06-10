// internal/repository/fx_repo.go
package repository

import (
	"context"
	"database/sql"
	"fmt"
)

// ExchangeRate representa una tasa de cambio
type ExchangeRate struct {
	FromCurrency string
	ToCurrency   string
	Rate         float64
	Source       string
}

type FXRepository struct {
	db *sql.DB
}

func NewFXRepository(db *sql.DB) *FXRepository {
	return &FXRepository{db: db}
}

// GetFallbackRate obtiene la ultima tasa conocida desde la BD
// Se usa cuando Redis y la API externa no estan disponibles
func (r *FXRepository) GetFallbackRate(ctx context.Context, from, to string) (*ExchangeRate, error) {
	query := `SELECT from_currency, to_currency, rate, source
			  FROM exchange_rate_fallback
			  WHERE from_currency = $1 AND to_currency = $2
			  ORDER BY recorded_at DESC
			  LIMIT 1`

	var er ExchangeRate
	var source sql.NullString

	err := r.db.QueryRowContext(ctx, query, from, to).Scan(
		&er.FromCurrency,
		&er.ToCurrency,
		&er.Rate,
		&source,
	)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("FX_UNAVAILABLE")
	}
	if err != nil {
		return nil, fmt.Errorf("error querying fallback rate: %w", err)
	}

	er.Source = source.String
	return &er, nil
}

// SaveFallbackRate guarda o actualiza la tasa de fallback
// Se llama cada vez que se obtiene una tasa fresca de la API externa
func (r *FXRepository) SaveFallbackRate(ctx context.Context, from, to string, rate float64, source string) error {
	query := `INSERT INTO exchange_rate_fallback (from_currency, to_currency, rate, source)
			  VALUES ($1, $2, $3, $4)`

	_, err := r.db.ExecContext(ctx, query, from, to, rate, source)
	if err != nil {
		return fmt.Errorf("error saving fallback rate: %w", err)
	}
	return nil
}

// CalculateLocalPrice usa la funcion de BD fn_calculate_local_price
func (r *FXRepository) CalculateLocalPrice(ctx context.Context, priceUSD, exchangeRate float64) (float64, error) {
	var localPrice float64
	err := r.db.QueryRowContext(ctx,
		`SELECT fn_calculate_local_price($1, $2)`,
		priceUSD, exchangeRate,
	).Scan(&localPrice)
	if err != nil {
		return 0, fmt.Errorf("error calculating local price: %w", err)
	}
	return localPrice, nil
}
