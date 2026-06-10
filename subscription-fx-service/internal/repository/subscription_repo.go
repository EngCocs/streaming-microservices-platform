// internal/repository/subscription_repo.go
package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

type Subscription struct {
	ID        int
	AccountID int
	PlanID    int
	Status    string
	StartDate string
	EndDate   string
	// Campos del JOIN con plans de la vista
	PlanName     string
	PriceUSD     float64
	MaxProfiles  int
	VideoQuality string
}

type SubscriptionRepository struct {
	db *sql.DB
}

func NewSubscriptionRepository(db *sql.DB) *SubscriptionRepository {
	return &SubscriptionRepository{db: db}
}

// GetCurrentByAccount obtiene la suscripcion activa usando la vista

func (r *SubscriptionRepository) GetCurrentByAccount(ctx context.Context, accountID int) (*Subscription, error) {
	query := `SELECT subscription_id, account_id, status, start_date, end_date,
			  plan_id, plan_name, price_usd, max_profiles, video_quality
			  FROM vw_current_subscription_by_account
			  WHERE account_id = $1`

	var s Subscription
	var startDate time.Time
	var endDate sql.NullTime
	var videoQuality sql.NullString

	err := r.db.QueryRowContext(ctx, query, accountID).Scan(
		&s.ID, &s.AccountID, &s.Status, &startDate, &endDate,
		&s.PlanID, &s.PlanName, &s.PriceUSD, &s.MaxProfiles, &videoQuality,
	)
	if err == sql.ErrNoRows {
		return nil, nil // sin suscripcion activa
	}
	if err != nil {
		return nil, fmt.Errorf("error querying current subscription: %w", err)
	}

	s.StartDate = startDate.Format(time.RFC3339)
	if endDate.Valid {
		s.EndDate = endDate.Time.Format(time.RFC3339)
	} else {
		// Existing rows may have NULL end_date because the initial procedure did not set it.
		s.EndDate = startDate.AddDate(0, 1, 0).Format(time.RFC3339)
	}
	s.VideoQuality = videoQuality.String
	return &s, nil
}

// Register ejecuta el stored procedure sp_register_subscription
// suscripcion + pago + historial en una sola transaccion atomica
func (r *SubscriptionRepository) Register(ctx context.Context,
	accountID, planID int,
	amountUSD, amountLocal float64,
	currencyCode string,
	exchangeRate float64,
) error {
	_, err := r.db.ExecContext(ctx,
		`CALL sp_register_subscription($1, $2, $3, $4, $5, $6)`,
		accountID, planID, amountUSD, amountLocal, currencyCode, exchangeRate,
	)
	if err != nil {
		return fmt.Errorf("error calling sp_register_subscription: %w", err)
	}
	return nil
}

// actualiza el plan de una suscripcion activa
func (r *SubscriptionRepository) ChangePlan(ctx context.Context, accountID, newPlanID int) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("error starting transaction: %w", err)
	}
	defer tx.Rollback()

	// get suscripcion activa
	var subID, currentPlanID int
	err = tx.QueryRowContext(ctx,
		`SELECT id, plan_id FROM subscriptions WHERE account_id = $1 AND status = 'ACTIVE'`,
		accountID,
	).Scan(&subID, &currentPlanID)
	if err == sql.ErrNoRows {
		return fmt.Errorf("NO_ACTIVE_SUBSCRIPTION")
	}
	if err != nil {
		return fmt.Errorf("error querying subscription: %w", err)
	}

	if currentPlanID == newPlanID {
		return fmt.Errorf("SAME_PLAN")
	}

	// update plan
	_, err = tx.ExecContext(ctx,
		`UPDATE subscriptions SET plan_id = $1, updated_at = NOW() WHERE id = $2`,
		newPlanID, subID,
	)
	if err != nil {
		return fmt.Errorf("error updating plan: %w", err)
	}

	// add historial
	_, err = tx.ExecContext(ctx,
		`INSERT INTO subscription_history 
		 (subscription_id, account_id, previous_plan_id, new_plan_id, action)
		 VALUES ($1, $2, $3, $4, 'UPGRADED')`,
		subID, accountID, currentPlanID, newPlanID,
	)
	if err != nil {
		return fmt.Errorf("error inserting history: %w", err)
	}

	return tx.Commit()
}

// cancela la suscripcion activa de una cuenta
func (r *SubscriptionRepository) Cancel(ctx context.Context, accountID int, reason string) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("error starting transaction: %w", err)
	}
	defer tx.Rollback()

	var subID, planID int
	err = tx.QueryRowContext(ctx,
		`SELECT id, plan_id FROM subscriptions WHERE account_id = $1 AND status = 'ACTIVE'`,
		accountID,
	).Scan(&subID, &planID)
	if err == sql.ErrNoRows {
		return fmt.Errorf("NO_ACTIVE_SUBSCRIPTION")
	}
	if err != nil {
		return fmt.Errorf("error querying subscription: %w", err)
	}

	// cancel subscription
	_, err = tx.ExecContext(ctx,
		`UPDATE subscriptions SET status = 'CANCELLED', updated_at = NOW() WHERE id = $1`,
		subID,
	)
	if err != nil {
		return fmt.Errorf("error cancelling subscription: %w", err)
	}

	// add historial
	_, err = tx.ExecContext(ctx,
		`INSERT INTO subscription_history
		 (subscription_id, account_id, previous_plan_id, new_plan_id, action, reason)
		 VALUES ($1, $2, $3, $3, 'CANCELLED', $4)`,
		subID, accountID, planID, reason,
	)
	if err != nil {
		return fmt.Errorf("error inserting history: %w", err)
	}

	return tx.Commit()
}
