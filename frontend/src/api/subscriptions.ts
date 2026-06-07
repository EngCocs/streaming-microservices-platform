import { apiRequest } from './client'
import type { Plan, CurrentSubscription } from '../types'

export function getPlans(currency = 'USD'): Promise<{ plans: Plan[]; fxAvailable: boolean }> {
  return apiRequest('GET', '/plans', { query: { currency } })
}

export function getCurrentSubscription(): Promise<{ hasSubscription: boolean; subscription: CurrentSubscription }> {
  return apiRequest('GET', '/subscriptions/current')
}

export function subscribe(planId: number, currencyCode = 'USD'): Promise<{ success: boolean; subscription: CurrentSubscription; error_code?: string }> {
  return apiRequest('POST', '/subscriptions', { body: { planId, currencyCode } })
}

export function changePlan(newPlanId: number): Promise<{ success: boolean; subscription: CurrentSubscription; error_code?: string }> {
  return apiRequest('PATCH', '/subscriptions/plan', { body: { newPlanId } })
}

export function cancelSubscription(reason?: string): Promise<{ success: boolean; error_code?: string }> {
  return apiRequest('DELETE', '/subscriptions', { body: reason ? { reason } : {} })
}
