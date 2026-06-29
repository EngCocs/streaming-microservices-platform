import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import type { ReactNode } from 'react'
import type { Account, Profile } from '../types'
import { login as apiLogin, register as apiRegister, logout as apiLogout, oauthLogin as apiOAuthLogin } from '../api/auth'
import type { OAuthLoginPayload } from '../api/auth'
import { selectProfile as apiSelectProfile } from '../api/profiles'
import { setActiveProfileId } from '../api/client'

interface AuthState {
  isAuthenticated: boolean
  account: Account | null
  activeProfile: Profile | null
}

type Action =
  | { type: 'LOGIN'; account: Account; profile?: Profile }
  | { type: 'LOGOUT' }
  | { type: 'SET_PROFILE'; profile: Profile }
  | { type: 'CLEAR_PROFILE' }

function reducer(state: AuthState, action: Action): AuthState {
  switch (action.type) {
    case 'LOGIN':
      return { isAuthenticated: true, account: action.account, activeProfile: action.profile ?? null }
    case 'LOGOUT':
      return { isAuthenticated: false, account: null, activeProfile: null }
    case 'SET_PROFILE':
      return { ...state, activeProfile: action.profile }
    case 'CLEAR_PROFILE':
      return { ...state, activeProfile: null }
    default:
      return state
  }
}

interface AuthContextValue extends AuthState {
  login(email: string, password: string): Promise<Account>
  oauthLogin(payload: OAuthLoginPayload): Promise<void>
  register(name: string, email: string, password: string): Promise<void>
  logout(): Promise<void>
  selectProfile(profile: Profile, parentalPin?: string): Promise<void>
  clearProfile(): void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const KEYS = {
  token: 'qtv_access_token',
  tokenExpiresAt: 'qtv_access_token_expires_at',
  account: 'qtv_account',
  profile: 'qtv_active_profile',
}

function loadInitial(): AuthState {
  try {
    const token = localStorage.getItem(KEYS.token)
    const rawAccount = localStorage.getItem(KEYS.account)
    if (!token || !rawAccount) return { isAuthenticated: false, account: null, activeProfile: null }

    const account = JSON.parse(rawAccount) as Account
    const rawProfile = localStorage.getItem(KEYS.profile)
    const activeProfile = rawProfile ? (JSON.parse(rawProfile) as Profile) : null

    if (activeProfile) setActiveProfileId(activeProfile.id)

    return { isAuthenticated: true, account, activeProfile }
  } catch {
    return { isAuthenticated: false, account: null, activeProfile: null }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitial)

  useEffect(() => {
    const handle = () => dispatch({ type: 'LOGOUT' })
    window.addEventListener('auth:expired', handle)
    return () => window.removeEventListener('auth:expired', handle)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin(email, password)
    localStorage.setItem(KEYS.token, res.accessToken)
    localStorage.setItem(KEYS.tokenExpiresAt, String(res.accessTokenExpiresAt ?? ''))
    localStorage.setItem(KEYS.account, JSON.stringify(res.account))
    if (res.defaultProfile) {
      localStorage.setItem(KEYS.profile, JSON.stringify(res.defaultProfile))
      setActiveProfileId(res.defaultProfile.id)
    } else {
      localStorage.removeItem(KEYS.profile)
      setActiveProfileId(null)
    }
    dispatch({ type: 'LOGIN', account: res.account, profile: res.defaultProfile })
    return res.account
  }, [])

  const oauthLogin = useCallback(async (payload: OAuthLoginPayload) => {
    const res = await apiOAuthLogin(payload)
    localStorage.setItem(KEYS.token, res.accessToken)
    localStorage.setItem(KEYS.tokenExpiresAt, String(res.accessTokenExpiresAt ?? ''))
    localStorage.setItem(KEYS.account, JSON.stringify(res.account))
    if (res.defaultProfile) {
      localStorage.setItem(KEYS.profile, JSON.stringify(res.defaultProfile))
      setActiveProfileId(res.defaultProfile.id)
    } else {
      localStorage.removeItem(KEYS.profile)
      setActiveProfileId(null)
    }
    dispatch({ type: 'LOGIN', account: res.account, profile: res.defaultProfile })
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await apiRegister(name, email, password)
    localStorage.setItem(KEYS.token, res.accessToken)
    localStorage.setItem(KEYS.tokenExpiresAt, String(res.accessTokenExpiresAt ?? ''))
    localStorage.setItem(KEYS.account, JSON.stringify(res.account))
    if (res.defaultProfile) {
      localStorage.setItem(KEYS.profile, JSON.stringify(res.defaultProfile))
      setActiveProfileId(res.defaultProfile.id)
    } else {
      localStorage.removeItem(KEYS.profile)
      setActiveProfileId(null)
    }
    dispatch({ type: 'LOGIN', account: res.account, profile: res.defaultProfile })
  }, [])

  const logout = useCallback(async () => {
    try { await apiLogout() } catch { /* ignore */ }
    localStorage.removeItem(KEYS.token)
    localStorage.removeItem(KEYS.tokenExpiresAt)
    localStorage.removeItem(KEYS.account)
    localStorage.removeItem(KEYS.profile)
    setActiveProfileId(null)
    dispatch({ type: 'LOGOUT' })
  }, [])

  const selectProfile = useCallback(async (profile: Profile, parentalPin?: string) => {
    const res = await apiSelectProfile(profile.id, parentalPin)
    localStorage.setItem(KEYS.profile, JSON.stringify(res.profile))
    setActiveProfileId(res.profile.id)
    dispatch({ type: 'SET_PROFILE', profile: res.profile })
  }, [])

  const clearProfile = useCallback(() => {
    localStorage.removeItem(KEYS.profile)
    setActiveProfileId(null)
    dispatch({ type: 'CLEAR_PROFILE' })
  }, [])

  return (
    <AuthContext.Provider value={{ ...state, login, oauthLogin, register, logout, selectProfile, clearProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
