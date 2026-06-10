// internal/service/subscription_service.go
package service

import (
	"context"
	"fmt"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/repository"
)

type SubscriptionService struct {
	subRepo  *repository.SubscriptionRepository
	planRepo *repository.PlanRepository
	fxSvc    *FXService
}

func NewSubscriptionService(
	subRepo *repository.SubscriptionRepository,
	planRepo *repository.PlanRepository,
	fxSvc *FXService,
) *SubscriptionService {
	return &SubscriptionService{
		subRepo:  subRepo,
		planRepo: planRepo,
		fxSvc:    fxSvc,
	}
}

// planes con precios convertidos a moneda local
func (s *SubscriptionService) GetPlans(ctx context.Context, currencyCode string) ([]repository.Plan, float64, bool, error) {
	plans, err := s.planRepo.GetAllActive(ctx)
	if err != nil {
		return nil, 0, false, err
	}

	if currencyCode == "" {
		currencyCode = "USD"
	}

	if currencyCode == "USD" {
		for i := range plans {
			plans[i].PriceLocal = plans[i].PriceUSD
			plans[i].CurrencyCode = "USD"
		}
		return plans, 1.0, false, nil
	}

	_, rate, isFallback, err := s.fxSvc.ConvertPrice(ctx, 1.0, currencyCode)
	if err != nil || rate == 0 {
		for i := range plans {
			plans[i].PriceLocal = plans[i].PriceUSD
			plans[i].CurrencyCode = "USD"
		}
		return plans, 1.0, false, nil
	}

	for i := range plans {
		plans[i].PriceLocal = round2(plans[i].PriceUSD * rate)
		plans[i].CurrencyCode = currencyCode
	}

	return plans, rate, isFallback, nil
}

// convierte un precio individual — usado por el handler
func (s *SubscriptionService) ConvertSinglePrice(ctx context.Context, priceUSD float64, currencyCode string) (float64, float64, bool, error) {
	return s.fxSvc.ConvertPrice(ctx, priceUSD, currencyCode)
}

// suscribe una cuenta a un plan
func (s *SubscriptionService) Subscribe(ctx context.Context, accountID, planID int, currencyCode string) (*repository.Subscription, error) {
	existing, err := s.subRepo.GetCurrentByAccount(ctx, accountID)
	if err != nil {
		return nil, fmt.Errorf("error checking subscription: %w", err)
	}
	if existing != nil {
		return nil, fmt.Errorf("ALREADY_SUBSCRIBED")
	}

	plan, err := s.planRepo.GetByID(ctx, planID)
	if err != nil {
		return nil, fmt.Errorf("plan not found: %w", err)
	}

	amountLocal, rate, _, _ := s.fxSvc.ConvertPrice(ctx, plan.PriceUSD, currencyCode)
	if currencyCode == "" {
		currencyCode = "USD"
		amountLocal = plan.PriceUSD
		rate = 1.0
	}

	if err := s.subRepo.Register(ctx, accountID, planID, plan.PriceUSD, amountLocal, currencyCode, rate); err != nil {
		return nil, fmt.Errorf("error registering subscription: %w", err)
	}

	return s.subRepo.GetCurrentByAccount(ctx, accountID)
}

// obtiene la suscripcion activa
func (s *SubscriptionService) GetCurrent(ctx context.Context, accountID int) (*repository.Subscription, error) {
	return s.subRepo.GetCurrentByAccount(ctx, accountID)
}

// cambia el plan activo
func (s *SubscriptionService) ChangePlan(ctx context.Context, accountID, newPlanID int) (*repository.Subscription, error) {
	_, err := s.planRepo.GetByID(ctx, newPlanID)
	if err != nil {
		return nil, fmt.Errorf("plan not found: %w", err)
	}

	if err := s.subRepo.ChangePlan(ctx, accountID, newPlanID); err != nil {
		return nil, err
	}

	return s.subRepo.GetCurrentByAccount(ctx, accountID)
}

// cancela la suscripcion activa
func (s *SubscriptionService) Cancel(ctx context.Context, accountID int, reason string) error {
	return s.subRepo.Cancel(ctx, accountID, reason)
}
