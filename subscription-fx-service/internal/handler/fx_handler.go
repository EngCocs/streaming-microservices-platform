// internal/handler/fx_handler.go
package handler

import (
	"context"
	"log"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/service"
	pb "github.com/SA_PROYECTO_G2/subscription-fx-service/pb"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

// FXHandler implementa la interfaz FXServiceServer del pb/
type FXHandler struct {
	pb.UnimplementedFXServiceServer
	fxSvc *service.FXService
	cfg   interface{ GetFXCacheTTL() int }
}

func NewFXHandler(fxSvc *service.FXService) *FXHandler {
	return &FXHandler{fxSvc: fxSvc}
}

// GetExchangeRate
// CU-06: Consultar tipo de cambio
// Redis → API externa → BD fallback
func (h *FXHandler) GetExchangeRate(ctx context.Context, req *pb.GetExchangeRateRequest) (*pb.GetExchangeRateResponse, error) {
	log.Printf("GetExchangeRate called: %s → %s", req.FromCurrency, req.ToCurrency)

	result, err := h.fxSvc.GetExchangeRate(ctx, req.FromCurrency, req.ToCurrency)
	if err != nil {
		// FX_UNAVAILABLE — todas las fuentes fallaron
		return &pb.GetExchangeRateResponse{
			ErrorCode: "FX_UNAVAILABLE",
		}, nil
	}

	return &pb.GetExchangeRateResponse{
		Rate:         result.Rate,
		FromCurrency: result.FromCurrency,
		ToCurrency:   result.ToCurrency,
		FromCache:    result.FromCache,
		IsFallback:   result.IsFallback,
	}, nil
}

// ConvertPlanPrice
// Convierte un precio USD a moneda local usando fn_calculate_local_price
func (h *FXHandler) ConvertPlanPrice(ctx context.Context, req *pb.ConvertPlanPriceRequest) (*pb.ConvertPlanPriceResponse, error) {
	log.Printf("ConvertPlanPrice called: %.2f USD → %s", req.PriceUsd, req.ToCurrency)

	localPrice, rate, isFallback, err := h.fxSvc.ConvertPrice(ctx, req.PriceUsd, req.ToCurrency)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "error converting price: %v", err)
	}

	return &pb.ConvertPlanPriceResponse{
		PriceLocal:   localPrice,
		ExchangeRate: rate,
		CurrencyCode: req.ToCurrency,
		IsFallback:   isFallback,
	}, nil
}

// RefreshExchangeRateCache
// Fuerza actualizacion de la tasa en Redis desde API externa
func (h *FXHandler) RefreshExchangeRateCache(ctx context.Context, req *pb.RefreshExchangeRateCacheRequest) (*pb.RefreshExchangeRateCacheResponse, error) {
	log.Printf("RefreshExchangeRateCache called: %s → %s", req.FromCurrency, req.ToCurrency)

	newRate, err := h.fxSvc.RefreshCache(ctx, req.FromCurrency, req.ToCurrency)
	if err != nil {
		return &pb.RefreshExchangeRateCacheResponse{
			Success: false,
		}, nil
	}

	return &pb.RefreshExchangeRateCacheResponse{
		Success:    true,
		NewRate:    newRate,
		TtlSeconds: 3600,
	}, nil
}
