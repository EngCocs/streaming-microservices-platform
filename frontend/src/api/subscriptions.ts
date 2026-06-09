import { apiRequest } from './client'
import type { Plan, CurrentSubscription } from '../types'

export type SupportedCurrency = 'USD' | 'GTQ' | 'MXN'

export const DEFAULT_CURRENCY: SupportedCurrency = normalizeCurrency(import.meta.env.VITE_DEFAULT_CURRENCY)

export function getPlans(currency: SupportedCurrency = DEFAULT_CURRENCY): Promise<{ plans: Plan[]; fxAvailable: boolean }> {
  return apiRequest('GET', '/plans', { query: { currency } })
}

export async function getCurrentSubscription(): Promise<{ hasSubscription: boolean; subscription: CurrentSubscription }> {
  const res = await apiRequest<unknown>('GET', '/subscriptions/current')
  const record = asRecord(res)
  const hasSubscription = Boolean(record.hasSubscription ?? record.has_subscription)

  return {
    hasSubscription,
    subscription: normalizeSubscription(record.subscription),
  }
}

export async function subscribe(planId: number, currencyCode = 'USD'): Promise<{ success: boolean; subscription: CurrentSubscription; error_code?: string }> {
  const res = await apiRequest<unknown>('POST', '/subscriptions', { body: { planId, currencyCode } })
  return normalizeSubscriptionAction(res)
}

export async function changePlan(newPlanId: number): Promise<{ success: boolean; subscription: CurrentSubscription; error_code?: string }> {
  const res = await apiRequest<unknown>('PATCH', '/subscriptions/plan', { body: { newPlanId } })
  return normalizeSubscriptionAction(res)
}

export function cancelSubscription(reason?: string): Promise<{ success: boolean; error_code?: string }> {
  return apiRequest('DELETE', '/subscriptions', { body: reason ? { reason } : {} })
}

function normalizeSubscriptionAction(value: unknown): { success: boolean; subscription: CurrentSubscription; error_code?: string } {
  const record = asRecord(value)
  return {
    success: Boolean(record.success),
    subscription: normalizeSubscription(record.subscription),
    error_code: stringValue(record.error_code ?? record.errorCode),
  }
}

function normalizeSubscription(value: unknown): CurrentSubscription {
  const record = asRecord(value)
  const plan = normalizePlan(record.plan)

  return {
    subscriptionId: numberValue(record.subscriptionId ?? record.subscription_id),
    accountId: numberValue(record.accountId ?? record.account_id),
    plan,
    status: stringValue(record.status) as CurrentSubscription['status'],
    startDate: stringValue(record.startDate ?? record.start_date),
    endDate: stringValue(record.endDate ?? record.end_date),
  }
}

function normalizePlan(value: unknown): Plan {
  const record = asRecord(value)
  return {
    id: numberValue(record.id ?? record.planId ?? record.plan_id),
    name: stringValue(record.name ?? record.planName ?? record.plan_name),
    description: stringValue(record.description),
    priceUsd: numberValue(record.priceUsd ?? record.price_usd),
    priceLocal: numberValue(record.priceLocal ?? record.price_local),
    currencyCode: stringValue(record.currencyCode ?? record.currency_code),
    maxProfiles: numberValue(record.maxProfiles ?? record.max_profiles),
    videoQuality: stringValue(record.videoQuality ?? record.video_quality),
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

function normalizeCurrency(value: unknown): SupportedCurrency {
  return value === 'USD' || value === 'GTQ' || value === 'MXN' ? value : 'GTQ'
}
