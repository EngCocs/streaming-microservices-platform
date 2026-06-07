const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

let _profileId: number | null = null

export function setActiveProfileId(id: number | null): void {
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

  if (res.status === 401 && !isRetry) {
    const refreshed = await tryRefresh()
    if (refreshed) return doRequest<T>(method, path, options, true)

    localStorage.removeItem('qtv_access_token')
    localStorage.removeItem('qtv_account')
    localStorage.removeItem('qtv_active_profile')
    window.dispatchEvent(new Event('auth:expired'))
    throw new Error('Session expired')
  }

  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const err = await res.json()
      msg = err?.message ?? msg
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
    const data = await res.json() as { access_token?: string }
    if (data.access_token) {
      localStorage.setItem('qtv_access_token', data.access_token)
      return true
    }
    return false
  } catch {
    return false
  }
}

export function apiRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT',
  path: string,
  options?: RequestOptions,
): Promise<T> {
  return doRequest<T>(method, path, options)
}
