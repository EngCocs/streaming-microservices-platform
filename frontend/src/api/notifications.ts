import { apiRequest } from './client'
import type { NotificationLogEntry } from '../types'

export function sendRegistrationEmail(email: string, name: string): Promise<{ success: boolean; message: string }> {
  return apiRequest('POST', '/notifications/registration', { body: { email, name } })
}

export function sendReceiptEmail(email: string, name: string, planName: string, amount: number, date?: string, currency = 'USD'): Promise<{ success: boolean; message: string }> {
  return apiRequest('POST', '/notifications/receipt', { body: { email, name, planName, amount, currency, date } })
}

export function notifyNewContent(contentId: string, title: string, description: string, recipients: string[]): Promise<{ success: boolean; message: string }> {
  return apiRequest('POST', '/notifications/content', { body: { contentId, title, description, recipients } })
}

export function getNotificationLog(email?: string, eventType?: string, status?: string): Promise<{ logs: NotificationLogEntry[] }> {
  return apiRequest('GET', '/notifications/log', { query: { email, eventType, status } })
}
