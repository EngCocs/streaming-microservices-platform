import { apiRequest } from './client'

export function getRate(from = 'USD', to = 'GTQ'): Promise<{ rate: number; from_currency: string; to_currency: string; from_cache: boolean; is_fallback: boolean }> {
  return apiRequest('GET', '/fx/rate', { query: { from, to } })
}

export function convertPrice(price: number, to: string): Promise<{ price_local: number; exchange_rate: number; currency_code: string; is_fallback: boolean }> {
  return apiRequest('GET', '/fx/convert', { query: { price, to } })
}
