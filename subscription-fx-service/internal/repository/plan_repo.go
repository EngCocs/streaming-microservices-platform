// internal/repository/plan_repo.go
package repository

import (
	"context"
	"database/sql"
	"fmt"
)

// Plan representa un plan de suscripción
type Plan struct {
	ID           int
	Name         string
	Description  string
	PriceUSD     float64
	PriceLocal   float64
	CurrencyCode string
	MaxProfiles  int
	VideoQuality string
}

type PlanRepository struct {
	db *sql.DB
}

func NewPlanRepository(db *sql.DB) *PlanRepository {
	return &PlanRepository{db: db}
}

// GetAllActive obtiene los planes activos usando la vista vw_plan_catalog
func (r *PlanRepository) GetAllActive(ctx context.Context) ([]Plan, error) {
	// vista vw_plan_catalog definida en 001_init.sql
	query := `SELECT id, name, description, price_usd, max_profiles, video_quality
			  FROM vw_plan_catalog`

	rows, err := r.db.QueryContext(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("error querying plan catalog: %w", err)
	}
	defer rows.Close()

	var plans []Plan
	for rows.Next() {
		var p Plan
		var description sql.NullString
		var videoQuality sql.NullString

		err := rows.Scan(
			&p.ID,
			&p.Name,
			&description,
			&p.PriceUSD,
			&p.MaxProfiles,
			&videoQuality,
		)
		if err != nil {
			return nil, fmt.Errorf("error scanning plan: %w", err)
		}

		p.Description = description.String
		p.VideoQuality = videoQuality.String
		plans = append(plans, p)
	}

	return plans, nil
}

func (r *PlanRepository) GetByID(ctx context.Context, planID int) (*Plan, error) {
	query := `SELECT id, name, description, price_usd, max_profiles, video_quality
			  FROM plans WHERE id = $1 AND is_active = TRUE`

	var p Plan
	var description sql.NullString
	var videoQuality sql.NullString

	err := r.db.QueryRowContext(ctx, query, planID).Scan(
		&p.ID,
		&p.Name,
		&description,
		&p.PriceUSD,
		&p.MaxProfiles,
		&videoQuality,
	)
	if err == sql.ErrNoRows {
		return nil, fmt.Errorf("plan %d not found", planID)
	}
	if err != nil {
		return nil, fmt.Errorf("error querying plan: %w", err)
	}

	p.Description = description.String
	p.VideoQuality = videoQuality.String
	return &p, nil
}
