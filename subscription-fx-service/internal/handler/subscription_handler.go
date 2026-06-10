// internal/handler/subscription_handler.go
package handler

import (
	"context"
	"log"
	"strings"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/repository"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/service"
	pb "github.com/SA_PROYECTO_G2/subscription-fx-service/pb"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

// SubscriptionHandler implementa la interfaz SubscriptionServiceServer del pb/
type SubscriptionHandler struct {
	pb.UnimplementedSubscriptionServiceServer
	subSvc *service.SubscriptionService
}

func NewSubscriptionHandler(subSvc *service.SubscriptionService) *SubscriptionHandler {
	return &SubscriptionHandler{subSvc: subSvc}
}

// ListPlans
// CU-01: Ver planes disponibles con precio en moneda local
func (h *SubscriptionHandler) ListPlans(ctx context.Context, req *pb.ListPlansRequest) (*pb.ListPlansResponse, error) {
	log.Printf("ListPlans called with currency: %s", req.CurrencyCode)

	plans, _, isFallback, err := h.subSvc.GetPlans(ctx, req.CurrencyCode)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "error getting plans: %v", err)
	}

	// Convertir []repository.Plan → []*pb.Plan
	var pbPlans []*pb.Plan
	for _, p := range plans {
		pbPlans = append(pbPlans, repoToPbPlan(p, req.CurrencyCode))
	}

	return &pb.ListPlansResponse{
		Plans:       pbPlans,
		FxAvailable: !isFallback,
	}, nil
}

// GetLocalizedPlans
// Convierte lista de precios USD a moneda local
func (h *SubscriptionHandler) GetLocalizedPlans(ctx context.Context, req *pb.GetLocalizedPlansRequest) (*pb.GetLocalizedPlansResponse, error) {
	log.Printf("GetLocalizedPlans called for currency: %s", req.CurrencyCode)

	if len(req.PricesUsd) == 0 {
		return &pb.GetLocalizedPlansResponse{}, nil
	}

	// Convertir cada precio usando el FX service
	var localPrices []float64
	var exchangeRate float64

	for _, priceUSD := range req.PricesUsd {
		localPrice, rate, _, _ := h.subSvc.ConvertSinglePrice(ctx, priceUSD, req.CurrencyCode)
		localPrices = append(localPrices, localPrice)
		exchangeRate = rate
	}

	return &pb.GetLocalizedPlansResponse{
		PricesLocal:  localPrices,
		ExchangeRate: exchangeRate,
		CurrencyCode: req.CurrencyCode,
	}, nil
}

// GetCurrentSubscription
// CU-05: Consultar suscripción actual
func (h *SubscriptionHandler) GetCurrentSubscription(ctx context.Context, req *pb.GetCurrentSubscriptionRequest) (*pb.GetCurrentSubscriptionResponse, error) {
	log.Printf("GetCurrentSubscription called for account: %d", req.AccountId)

	sub, err := h.subSvc.GetCurrent(ctx, int(req.AccountId))
	if err != nil {
		return nil, status.Errorf(codes.Internal, "error getting subscription: %v", err)
	}

	if sub == nil {
		return &pb.GetCurrentSubscriptionResponse{
			HasSubscription: false,
		}, nil
	}

	return &pb.GetCurrentSubscriptionResponse{
		HasSubscription: true,
		Subscription:    repoToPbSubscription(sub),
	}, nil
}

// SubscribeToPlan
// CU-02: Suscribirse a un plan
func (h *SubscriptionHandler) SubscribeToPlan(ctx context.Context, req *pb.SubscribeToPlanRequest) (*pb.SubscribeToPlanResponse, error) {
	log.Printf("SubscribeToPlan called for account: %d, plan: %d", req.AccountId, req.PlanId)

	sub, err := h.subSvc.Subscribe(ctx, int(req.AccountId), int(req.PlanId), req.CurrencyCode)
	if err != nil {
		// Errores de negocio — no son errores internos
		if strings.Contains(err.Error(), "ALREADY_SUBSCRIBED") {
			return &pb.SubscribeToPlanResponse{
				Success:   false,
				ErrorCode: "ALREADY_SUBSCRIBED",
			}, nil
		}
		return nil, status.Errorf(codes.Internal, "error subscribing: %v", err)
	}

	return &pb.SubscribeToPlanResponse{
		Success:      true,
		Subscription: repoToPbSubscription(sub),
	}, nil
}

// ChangePlan
// CU-03: Cambiar de plan
func (h *SubscriptionHandler) ChangePlan(ctx context.Context, req *pb.ChangePlanRequest) (*pb.ChangePlanResponse, error) {
	log.Printf("ChangePlan called for account: %d, new plan: %d", req.AccountId, req.NewPlanId)

	sub, err := h.subSvc.ChangePlan(ctx, int(req.AccountId), int(req.NewPlanId))
	if err != nil {
		errMsg := err.Error()
		if strings.Contains(errMsg, "SAME_PLAN") {
			return &pb.ChangePlanResponse{Success: false, ErrorCode: "SAME_PLAN"}, nil
		}
		if strings.Contains(errMsg, "NO_ACTIVE_SUBSCRIPTION") {
			return &pb.ChangePlanResponse{Success: false, ErrorCode: "NO_ACTIVE_SUBSCRIPTION"}, nil
		}
		return nil, status.Errorf(codes.Internal, "error changing plan: %v", err)
	}

	return &pb.ChangePlanResponse{
		Success:      true,
		Subscription: repoToPbSubscription(sub),
	}, nil
}

// CancelSubscription
// CU-04: Cancelar suscripción
func (h *SubscriptionHandler) CancelSubscription(ctx context.Context, req *pb.CancelSubscriptionRequest) (*pb.CancelSubscriptionResponse, error) {
	log.Printf("CancelSubscription called for account: %d", req.AccountId)

	err := h.subSvc.Cancel(ctx, int(req.AccountId), req.Reason)
	if err != nil {
		if strings.Contains(err.Error(), "NO_ACTIVE_SUBSCRIPTION") {
			return &pb.CancelSubscriptionResponse{Success: false, ErrorCode: "NO_ACTIVE_SUBSCRIPTION"}, nil
		}
		return nil, status.Errorf(codes.Internal, "error cancelling subscription: %v", err)
	}

	return &pb.CancelSubscriptionResponse{Success: true}, nil
}

// Helpers de conversión

func repoToPbPlan(p repository.Plan, currencyCode string) *pb.Plan {
	responseCurrency := p.CurrencyCode
	if responseCurrency == "" {
		responseCurrency = currencyCode
	}
	if responseCurrency == "" {
		responseCurrency = "USD"
	}
	priceLocal := p.PriceLocal
	if priceLocal == 0 {
		priceLocal = p.PriceUSD
	}

	return &pb.Plan{
		Id:           int32(p.ID),
		Name:         p.Name,
		Description:  p.Description,
		PriceUsd:     p.PriceUSD,
		PriceLocal:   priceLocal,
		CurrencyCode: responseCurrency,
		MaxProfiles:  int32(p.MaxProfiles),
		VideoQuality: p.VideoQuality,
	}
}

func repoToPbSubscription(s *repository.Subscription) *pb.CurrentSubscription {
	return &pb.CurrentSubscription{
		SubscriptionId: int32(s.ID),
		AccountId:      int32(s.AccountID),
		Status:         s.Status,
		StartDate:      s.StartDate,
		EndDate:        s.EndDate,
		Plan: &pb.Plan{
			Id:           int32(s.PlanID),
			Name:         s.PlanName,
			PriceUsd:     s.PriceUSD,
			MaxProfiles:  int32(s.MaxProfiles),
			VideoQuality: s.VideoQuality,
		},
	}
}
