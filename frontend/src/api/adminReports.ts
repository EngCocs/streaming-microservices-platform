import { apiRequest } from './client'
import type { AuditReportFilters, AuditReportResponse } from '../types'

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

export function listAuditReport(filters: AuditReportFilters = {}): Promise<AuditReportResponse> {
  return apiRequest<AuditReportResponse>('GET', '/admin/reports/audit', {
    query: {
      format: 'json',
      table_name: filters.table_name || undefined,
      action: filters.action || undefined,
      user_id: filters.user_id || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      limit: filters.limit ?? 500,
      offset: filters.offset ?? 0,
    },
  })
}

export async function downloadAuditReport(format: 'csv' | 'pdf', filters: AuditReportFilters = {}): Promise<void> {
  const params = new URLSearchParams()
  params.set('format', format)
  appendParam(params, 'table_name', filters.table_name)
  appendParam(params, 'action', filters.action)
  appendParam(params, 'user_id', filters.user_id)
  appendParam(params, 'from', filters.from)
  appendParam(params, 'to', filters.to)
  appendParam(params, 'limit', filters.limit ?? 500)
  appendParam(params, 'offset', filters.offset ?? 0)

  const token = localStorage.getItem('qtv_access_token')
  const res = await fetch(`${BASE_URL}/admin/reports/audit?${params.toString()}`, {
    method: 'GET',
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const err = await res.json()
      message = err?.message ?? err?.error ?? message
    } catch { /* binary or empty error response */ }
    throw new Error(Array.isArray(message) ? message.join(', ') : message)
  }

  const blob = await res.blob()
  const filename = filenameFromDisposition(res.headers.get('Content-Disposition')) ?? `auditoria.${format}`
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function appendParam(params: URLSearchParams, key: string, value?: string | number): void {
  if (value !== undefined && value !== null && String(value).trim() !== '') {
    params.set(key, String(value))
  }
}

function filenameFromDisposition(disposition: string | null): string | null {
  if (!disposition) return null
  const match = disposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i)
  return match?.[1] ? decodeURIComponent(match[1]) : null
}
