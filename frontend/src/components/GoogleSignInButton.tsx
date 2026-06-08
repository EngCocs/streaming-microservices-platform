import { useEffect, useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Spinner from './ui/Spinner'

const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

interface GoogleJwtPayload {
  sub?: string
  email?: string
  name?: string
  email_verified?: boolean
}

export default function GoogleSignInButton({ onError }: { onError?: (message: string) => void }) {
  const { oauthLogin } = useAuth()
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/profiles/pick'
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const initialized = useRef(false)
  const buttonRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!clientId) return

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_SCRIPT_SRC}"]`)
    if (existing) {
      if (window.google?.accounts?.id) setReady(true)
      else existing.addEventListener('load', () => setReady(true), { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => setReady(true)
    document.head.appendChild(script)
  }, [clientId])

  useEffect(() => {
    if (!ready || !clientId || initialized.current || !window.google?.accounts?.id) return

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async response => {
        if (!response.credential) return
        setLoading(true)
        try {
          const payload = decodeGoogleCredential(response.credential)
          if (!payload.sub || !payload.email) throw new Error('Google no devolvió correo de la cuenta')

          await oauthLogin({
            provider: 'google',
            oauthId: payload.sub,
            email: payload.email,
            name: payload.name ?? payload.email,
            emailVerified: Boolean(payload.email_verified),
          })
          navigate(from, { replace: true })
        } catch (err) {
          onError?.(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google')
        } finally {
          setLoading(false)
        }
      },
    })

    if (buttonRef.current) {
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: buttonRef.current.clientWidth || 360,
      })
    }
    initialized.current = true
  }, [clientId, from, navigate, oauthLogin, onError, ready])

  return (
    <div className="google-signin-wrap">
      {clientId ? <div ref={buttonRef} className="google-signin-button" /> : (
        <button type="button" className="btn btn-google" disabled>
          <GoogleIcon /> Google no configurado
        </button>
      )}
      {loading && (
        <div className="google-signin-loading" aria-live="polite">
          <Spinner size="sm" /> Iniciando sesión...
        </div>
      )}
    </div>
  )
}

function decodeGoogleCredential(credential: string): GoogleJwtPayload {
  const [, payload] = credential.split('.')
  if (!payload) return {}

  const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
  const decoded = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  return JSON.parse(decoded) as GoogleJwtPayload
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  )
}
