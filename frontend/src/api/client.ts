const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

let _profileId: number | string | null = null

export function setActiveProfileId(id: number | string | null): void {
  _profileId = id
}

interface RequestOptions {
  body?: unknown
  query?: Record<string, string | number | boolean | undefined>
  signal?: AbortSignal
}

async function doRequest<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { body, query, signal } = options

  let url = `${BASE_URL}${path}`
  if (query) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) params.set(k, String(v))
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }

  const token = localStorage.getItem('qtv_access_token')
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (_profileId !== null) headers['X-Profile-Id'] = String(_profileId)

  const res = await fetch(url, {
    method,
    headers,
    credentials: 'include',
    signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && !isRetry && shouldTryRefresh(path)) {
    const refreshed = await tryRefresh()
    if (refreshed) return doRequest<T>(method, path, options, true)

    clearStoredAuth()
    window.dispatchEvent(new Event('auth:expired'))
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = await res.json()
      msg = friendlyErrorMessage(err?.message ?? err?.error ?? msg)
    } catch { /* ignore */ }
    throw new Error(msg)
  }

  if (res.status === 204) return undefined as T

  return res.json() as Promise<T>
}

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) return false
    const data = await res.json() as { accessToken?: string; access_token?: string }
    const accessTokenExpiresAt = (data as { accessTokenExpiresAt?: number; access_token_expires_at?: number }).accessTokenExpiresAt
      ?? (data as { accessTokenExpiresAt?: number; access_token_expires_at?: number }).access_token_expires_at
    const accessToken = data.accessToken ?? data.access_token
    if (accessToken) {
      localStorage.setItem('qtv_access_token', accessToken)
      if (accessTokenExpiresAt) localStorage.setItem('qtv_access_token_expires_at', String(accessTokenExpiresAt))
      return true
    }
    return false
  } catch {
    return false
  }
}

function shouldTryRefresh(path: string): boolean {
  return !path.startsWith('/auth/')
}

function clearStoredAuth(): void {
  localStorage.removeItem('qtv_access_token')
  localStorage.removeItem('qtv_access_token_expires_at')
  localStorage.removeItem('qtv_account')
  localStorage.removeItem('qtv_active_profile')
  setActiveProfileId(null)
}

export function apiRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT',
  path: string,
  options?: RequestOptions,
): Promise<T> {
  return doRequest<T>(method, path, options)
}

function friendlyErrorMessage(value: unknown): string {
  const raw = typeof value === 'string' ? value : 'Ocurrió un error inesperado. Intenta nuevamente.'

  try {
    const parsed = JSON.parse(raw) as { error?: string; message?: string }
    if (parsed.error) return mapErrorCode(parsed.error, parsed.message)
    if (parsed.message) return parsed.message
  } catch { /* plain text */ }

  return mapErrorCode(raw, raw)
}

function mapErrorCode(code: string, fallback?: string): string {
  const normalized = code.trim().toUpperCase()
  const messages: Record<string, string> = {
    EMAIL_ALREADY_REGISTERED: 'Este correo ya está registrado. Inicia sesión o usa otro correo.',
    INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
    ACCOUNT_NOT_FOUND: 'No encontramos una cuenta con ese correo.',
    SESSION_EXPIRED: 'Tu sesión expiró. Inicia sesión nuevamente.',
    'SESSION EXPIRED': 'Tu sesión expiró. Inicia sesión nuevamente.',
  }

  return messages[normalized] ?? fallback ?? 'Ocurrió un error inesperado. Intenta nuevamente.'
}
