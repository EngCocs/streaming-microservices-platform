import { apiRequest } from './client'

export interface FxRate {
  rate: number
  fromCurrency: string
  toCurrency: string
  fromCache: boolean
  isFallback: boolean
}

export interface ConvertedPrice {
  priceLocal: number
  exchangeRate: number
  currencyCode: string
  isFallback: boolean
}

export async function getRate(from = 'USD', to = 'GTQ'): Promise<FxRate> {
  const res = await apiRequest<unknown>('GET', '/fx/rate', { query: { from, to } })
  const record = asRecord(res)

  return {
    rate: numberValue(record.rate),
    fromCurrency: stringValue(record.fromCurrency ?? record.from_currency),
    toCurrency: stringValue(record.toCurrency ?? record.to_currency),
    fromCache: Boolean(record.fromCache ?? record.from_cache),
    isFallback: Boolean(record.isFallback ?? record.is_fallback),
  }
}

export async function convertPrice(price: number, to: string): Promise<ConvertedPrice> {
  const res = await apiRequest<unknown>('GET', '/fx/convert', { query: { price, to } })
  const record = asRecord(res)

  return {
    priceLocal: numberValue(record.priceLocal ?? record.price_local),
    exchangeRate: numberValue(record.exchangeRate ?? record.exchange_rate),
    currencyCode: stringValue(record.currencyCode ?? record.currency_code),
    isFallback: Boolean(record.isFallback ?? record.is_fallback),
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function numberValue(value: unknown): number {
  const num = Number(value ?? 0)
  return Number.isFinite(num) ? num : 0
}
