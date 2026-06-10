// frontend/src/pages/AdminSimulatorPage.tsx
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

const GATEWAY_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

type Status = 'idle' | 'loading' | 'success' | 'error'

interface SuccessToastProps {
  onClose: () => void
}

function SuccessToast({ onClose }: SuccessToastProps) {
  return (
    <div className="sim-toast-backdrop">
      <div className="sim-toast-card">
        <div className="sim-toast-icon-wrap">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <h3 className="sim-toast-title">¡Alerta masiva enviada!</h3>
        <p className="sim-toast-body">
          La notificación fue enviada exitosamente a{' '}
          <strong>todos los usuarios registrados</strong> de la plataforma.
        </p>
        <button className="sim-toast-btn" onClick={onClose}>
          Entendido
        </button>
      </div>

      <style>{`
        .sim-toast-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 24px;
          animation: sim-fade-in 200ms ease;
        }
        @keyframes sim-fade-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .sim-toast-card {
          background: linear-gradient(145deg, #0d2218, #0a1a12);
          border: 1px solid rgba(16,185,129,0.35);
          border-radius: 20px;
          box-shadow:
            0 0 0 1px rgba(16,185,129,0.15),
            0 24px 60px rgba(0,0,0,0.6),
            0 0 40px rgba(16,185,129,0.12);
          padding: 40px 36px;
          max-width: 420px;
          width: 100%;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          animation: sim-slide-up 250ms cubic-bezier(0.34,1.56,0.64,1);
        }
        @keyframes sim-slide-up {
          from { transform: translateY(24px) scale(0.95); opacity: 0; }
          to   { transform: translateY(0)    scale(1);    opacity: 1; }
        }
        .sim-toast-icon-wrap {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: rgba(16,185,129,0.15);
          border: 2px solid rgba(16,185,129,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #34d399;
          box-shadow: 0 0 20px rgba(16,185,129,0.25);
        }
        .sim-toast-title {
          font-size: 1.4rem;
          font-weight: 800;
          color: #fff;
          margin: 0;
          letter-spacing: -0.01em;
        }
        .sim-toast-body {
          color: rgba(255,255,255,0.65);
          font-size: 0.95rem;
          line-height: 1.6;
          margin: 0;
        }
        .sim-toast-body strong { color: #6ee7b7; }
        .sim-toast-btn {
          margin-top: 8px;
          background: linear-gradient(135deg, #059669, #047857);
          color: #fff;
          border: none;
          border-radius: 999px;
          padding: 11px 32px;
          font-size: 0.95rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform 150ms, opacity 150ms;
          box-shadow: 0 4px 16px rgba(5,150,105,0.4);
        }
        .sim-toast-btn:hover { opacity: 0.88; transform: translateY(-1px); }
        .sim-toast-btn:active { transform: scale(0.97); }
      `}</style>
    </div>
  )
}

export default function AdminSimulatorPage() {
  const { account } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [showToast, setShowToast] = useState(false)

  // Guard: only admin may access this page
  if (account?.email !== 'admin@quetxal.com') {
    return (
      <>
        <Navbar solid />
        <div className="admin-sim-forbidden">
          <div className="admin-sim-forbidden-card">
            <span className="admin-sim-forbidden-icon">🚫</span>
            <h2>Acceso denegado</h2>
            <p>Esta página es exclusiva para administradores.</p>
            <button className="btn btn-primary" onClick={() => navigate('/browse')}>
              Volver al inicio
            </button>
          </div>
        </div>
        <Footer />
      </>
    )
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!title.trim() || !description.trim()) return

    setStatus('loading')
    setErrorMsg('')

    // El Gateway recupera los destinatarios dinámicamente desde el auth_service;
    // el frontend ya no envía el arreglo `recipients`.
    const payload = {
      contentId: generateUUID(),
      title: title.trim(),
      description: description.trim(),
    }

    try {
      const token = localStorage.getItem('qtv_access_token')
      const res = await fetch(`${GATEWAY_BASE}/notifications/content`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }))
        throw new Error((err as { message?: string })?.message ?? `Error ${res.status}`)
      }

      setStatus('success')
      setShowToast(true)
      setTitle('')
      setDescription('')
    } catch (err: unknown) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Error desconocido')
    }
  }

  return (
    <>
      {showToast && <SuccessToast onClose={() => { setShowToast(false); setStatus('idle') }} />}

      <Navbar solid />
      <main className="admin-sim-page">
        <div className="admin-sim-container">
          {/* Header */}
          <div className="admin-sim-header">
            <div className="admin-sim-badge">
              <ShieldIcon />
              Panel Admin
            </div>
            <h1 className="admin-sim-title">Lanzamiento</h1>
            <p className="admin-sim-subtitle">
              Alerta masiva de nuevo contenido a <strong>todos los usuarios registrados</strong>.
            </p>
          </div>

          {/* Form card */}
          <div className="admin-sim-card">
            <form onSubmit={handleSubmit} className="admin-sim-form">
              <div className="admin-sim-field">
                <label htmlFor="sim-title" className="admin-sim-label">
                  Título del contenido
                </label>
                <input
                  id="sim-title"
                  type="text"
                  className="admin-sim-input"
                  placeholder="Ej. El Señor de los Anillos: Versión extendida"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  disabled={status === 'loading'}
                />
              </div>

              <div className="admin-sim-field">
                <label htmlFor="sim-desc" className="admin-sim-label">
                  Descripción
                </label>
                <textarea
                  id="sim-desc"
                  className="admin-sim-textarea"
                  rows={4}
                  placeholder="Ej. Ahora disponible en Quetzal TV: la versión extendida con más de 4 horas de contenido épico."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  disabled={status === 'loading'}
                />
              </div>

              {/* Error feedback */}
              {status === 'error' && (
                <div className="admin-sim-feedback error">
                  ⚠️ {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className={`admin-sim-btn${status === 'loading' ? ' loading' : ''}`}
                disabled={status === 'loading' || !title.trim() || !description.trim()}
              >
                {status === 'loading' ? (
                  <>
                    <span className="admin-sim-spinner" />
                    Enviando…
                  </>
                ) : (
                  <>
                    <RocketIcon />
                    Lanzamiento Masivo
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Info box */}
          <div className="admin-sim-info">
            <InfoIcon />
            <p>
              Al publicar nuevo contenido, se enviará una notificación a todos los usuarios registrados para informarles que hay material disponible
            </p>
          </div>
        </div>
      </main>
      <Footer />

      <style>{`
        .admin-sim-page {
          min-height: 100vh;
          background: var(--clr-surface, #0f0f13);
          padding: 100px 24px 60px;
          display: flex;
          justify-content: center;
          align-items: flex-start;
        }
        .admin-sim-container {
          width: 100%;
          max-width: 640px;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .admin-sim-header {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }
        .admin-sim-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: linear-gradient(135deg, #7c3aed, #4f46e5);
          color: #fff;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 4px 14px;
          border-radius: 999px;
        }
        .admin-sim-title {
          font-size: 2rem;
          font-weight: 800;
          color: var(--clr-text, #f1f1f1);
          margin: 0;
        }
        .admin-sim-subtitle {
          color: var(--clr-text-dim, #888);
          font-size: 0.95rem;
          margin: 0;
        }
        .admin-sim-subtitle strong { color: #a78bfa; }
        .admin-sim-card {
          background: var(--clr-surface-2, #1a1a22);
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 16px;
          padding: 32px;
        }
        .admin-sim-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .admin-sim-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .admin-sim-label {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--clr-text, #f1f1f1);
          letter-spacing: 0.02em;
        }
        .admin-sim-input,
        .admin-sim-textarea {
          background: var(--clr-surface, #0f0f13);
          border: 1px solid var(--clr-border, rgba(255,255,255,0.12));
          border-radius: 10px;
          color: var(--clr-text, #f1f1f1);
          font-size: 0.95rem;
          font-family: inherit;
          padding: 12px 14px;
          outline: none;
          transition: border-color 200ms, box-shadow 200ms;
          resize: vertical;
        }
        .admin-sim-input:focus,
        .admin-sim-textarea:focus {
          border-color: #7c3aed;
          box-shadow: 0 0 0 3px rgba(124,58,237,0.18);
        }
        .admin-sim-input:disabled,
        .admin-sim-textarea:disabled { opacity: 0.5; cursor: not-allowed; }
        .admin-sim-feedback {
          border-radius: 10px;
          padding: 12px 16px;
          font-size: 0.9rem;
          font-weight: 500;
        }
        .admin-sim-feedback.error {
          background: rgba(239,68,68,0.12);
          border: 1px solid rgba(239,68,68,0.3);
          color: #fca5a5;
        }
        .admin-sim-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 13px 24px;
          font-size: 1rem;
          font-weight: 700;
          border-radius: 10px;
          cursor: pointer;
          background: linear-gradient(135deg, #7c3aed, #4f46e5);
          border: none;
          color: #fff;
          font-family: inherit;
          transition: opacity 200ms, transform 150ms;
        }
        .admin-sim-btn:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
        .admin-sim-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .admin-sim-spinner {
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          display: inline-block;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .admin-sim-info {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          background: rgba(99,102,241,0.07);
          border: 1px solid rgba(99,102,241,0.2);
          border-radius: 12px;
          padding: 14px 16px;
          color: var(--clr-text-dim, #888);
          font-size: 0.83rem;
          line-height: 1.55;
        }
        .admin-sim-info svg { flex-shrink: 0; margin-top: 2px; color: #818cf8; }
        .admin-sim-info code {
          background: rgba(255,255,255,0.08);
          padding: 1px 6px;
          border-radius: 4px;
          font-size: 0.82rem;
        }
        /* Forbidden screen */
        .admin-sim-forbidden {
          min-height: 100vh;
          display: flex;
          justify-content: center;
          align-items: center;
          background: var(--clr-surface, #0f0f13);
          padding: 24px;
        }
        .admin-sim-forbidden-card {
          background: var(--clr-surface-2, #1a1a22);
          border: 1px solid var(--clr-border, rgba(255,255,255,0.08));
          border-radius: 20px;
          padding: 48px 40px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          max-width: 380px;
        }
        .admin-sim-forbidden-icon { font-size: 3rem; }
        .admin-sim-forbidden-card h2 { color: var(--clr-text, #f1f1f1); margin: 0; font-size: 1.5rem; }
        .admin-sim-forbidden-card p { color: var(--clr-text-dim, #888); margin: 0; }
      `}</style>
    </>
  )
}

function ShieldIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  )
}

function RocketIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  )
}
