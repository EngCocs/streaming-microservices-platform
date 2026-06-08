import { apiRequest } from './client'
import type { AuthResponse } from '../types'

export interface OAuthLoginPayload {
  provider: 'google'
  oauthId: string
  email: string
  name: string
  emailVerified: boolean
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('POST', '/auth/register', { body: { name, email, password } })
}

export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('POST', '/auth/login', { body: { email, password } })
}

export function oauthLogin(payload: OAuthLoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('POST', '/auth/oauth', { body: payload })
}

export function logout(refreshToken?: string): Promise<void> {
  return apiRequest<void>('POST', '/auth/logout', {
    body: refreshToken ? { refreshToken } : {},
  })
}
