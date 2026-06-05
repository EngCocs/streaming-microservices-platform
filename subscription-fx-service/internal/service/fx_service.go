// internal/service/fx_service.go
package service

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"

	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/config"
	"github.com/SA_PROYECTO_G2/subscription-fx-service/internal/repository"
)

type FXService struct {
	fxRepo    *repository.FXRepository
	redisRepo *repository.RedisRepository
	cfg       *config.Config
}

func NewFXService(
	fxRepo *repository.FXRepository,
	redisRepo *repository.RedisRepository,
	cfg *config.Config,
) *FXService {
	return &FXService{
		fxRepo:    fxRepo,
		redisRepo: redisRepo,
		cfg:       cfg,
	}
}

type RateResult struct {
	Rate         float64
	FromCurrency string
	ToCurrency   string
	FromCache    bool
	IsFallback   bool
}

// obtiene la tasa de cambio
func (s *FXService) GetExchangeRate(ctx context.Context, from, to string) (*RateResult, error) {
	// Intentar Redis
	if rate, ok := s.redisRepo.GetRate(ctx, from, to); ok {
		log.Printf("FX cache hit: %s→%s = %.6f", from, to, rate)
		return &RateResult{
			Rate: rate, FromCurrency: from,
			ToCurrency: to, FromCache: true,
		}, nil
	}

	//  Cache miss — llamar API externa
	log.Printf("FX cache miss: %s→%s, calling external API", from, to)
	rate, err := s.fetchFromExternalAPI(from, to)
	if err == nil {
		// Guardar en Redis y en BD fallback
		_ = s.redisRepo.SetRate(ctx, from, to, rate)
		_ = s.fxRepo.SaveFallbackRate(ctx, from, to, rate, s.cfg.FXApiURL)

		return &RateResult{
			Rate: rate, FromCurrency: from,
			ToCurrency: to, FromCache: false,
		}, nil
	}

	//  API externa fallo — fallback de BD
	log.Printf("External API failed: %v. Using DB fallback", err)
	fallback, err := s.fxRepo.GetFallbackRate(ctx, from, to)
	if err != nil {
		return nil, fmt.Errorf("FX_UNAVAILABLE")
	}

	return &RateResult{
		Rate: fallback.Rate, FromCurrency: from,
		ToCurrency: to, IsFallback: true,
	}, nil
}

// ConvertPrice convierte un precio USD a moneda local
func (s *FXService) ConvertPrice(ctx context.Context, priceUSD float64, toCurrency string) (float64, float64, bool, error) {
	result, err := s.GetExchangeRate(ctx, "USD", toCurrency)
	if err != nil {
		return priceUSD, 1.0, false, nil //  USD si no hay tasa
	}

	// funcion de BD para calcular precio local
	localPrice, err := s.fxRepo.CalculateLocalPrice(ctx, priceUSD, result.Rate)
	if err != nil {
		localPrice = round2(priceUSD * result.Rate) // fallback en memoria
	}

	return localPrice, result.Rate, result.IsFallback, nil
}

// fuerza actualizacion de la tasa en Redis
func (s *FXService) RefreshCache(ctx context.Context, from, to string) (float64, error) {
	rate, err := s.fetchFromExternalAPI(from, to)
	if err != nil {
		return 0, fmt.Errorf("error fetching from external API: %w", err)
	}

	if err := s.redisRepo.SetRate(ctx, from, to, rate); err != nil {
		return 0, fmt.Errorf("error setting rate in Redis: %w", err)
	}

	_ = s.fxRepo.SaveFallbackRate(ctx, from, to, rate, s.cfg.FXApiURL)
	return rate, nil
}

// llama a la API externa de divisas
func (s *FXService) fetchFromExternalAPI(from, to string) (float64, error) {
	url := fmt.Sprintf("%s/%s", s.cfg.FXApiURL, from)

	resp, err := http.Get(url)
	if err != nil {
		return 0, fmt.Errorf("http request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return 0, fmt.Errorf("external API returned status %d", resp.StatusCode)
	}

	var result struct {
		Rates map[string]float64 `json:"rates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return 0, fmt.Errorf("error decoding response: %w", err)
	}

	rate, ok := result.Rates[to]
	if !ok {
		return 0, fmt.Errorf("currency %s not found in response", to)
	}

	return rate, nil
}

func round2(val float64) float64 {
	return float64(int(val*100+0.5)) / 100
}
