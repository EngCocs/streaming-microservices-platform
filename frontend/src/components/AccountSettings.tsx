import { useState, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../api/client'
import Spinner from './ui/Spinner'

interface Toast { msg: string; type: 'success' | 'error' }

export default function AccountSettings() {
  const { account } = useAuth()

  // ── Update Email ────────────────────────────────────────────────────────────
  const [emailForm, setEmailForm] = useState({ newEmail: '', currentPassword: '' })
  const [emailError, setEmailError] = useState<string | null>(null)
  const [savingEmail, setSavingEmail] = useState(false)

  // ── Change Password ─────────────────────────────────────────────────────────
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [pwError, setPwError] = useState<string | null>(null)
  const [savingPw, setSavingPw] = useState(false)

  const [toast, setToast] = useState<Toast | null>(null)
  const showToast = useCallback((msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmailError(null)
    if (!emailForm.newEmail.trim()) { setEmailError('El correo es obligatorio'); return }
    if (!emailForm.currentPassword) { setEmailError('La contraseña actual es obligatoria'); return }
    setSavingEmail(true)
    try {
      await apiRequest('PATCH', '/auth/email', {
        body: {
          newEmail: emailForm.newEmail.trim(),
          currentPassword: emailForm.currentPassword,
        },
      })
      setEmailForm({ newEmail: '', currentPassword: '' })
      showToast('Correo actualizado correctamente', 'success')
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Error al actualizar correo')
    } finally {
      setSavingEmail(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwError(null)
    if (!pwForm.currentPassword) { setPwError('La contraseña actual es obligatoria'); return }
    if (pwForm.newPassword.length < 8) { setPwError('La nueva contraseña debe tener al menos 8 caracteres'); return }
    if (pwForm.newPassword !== pwForm.confirmPassword) { setPwError('Las contraseñas no coinciden'); return }
    setSavingPw(true)
    try {
      await apiRequest('PATCH', '/auth/password', {
        body: {
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        },
      })
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      showToast('Contraseña actualizada correctamente', 'success')
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Error al cambiar contraseña')
    } finally {
      setSavingPw(false)
    }
  }

  const isOAuth = account && !account.email?.includes('@') === false
    ? false
    : false // safe fallback; the backend will reject if OAuth

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* ── Update Email ── */}
      <div className="sub-card">
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--clr-white)', marginBottom: '1rem' }}>
          Cambiar correo electrónico
        </h2>
        <form id="form-update-email" onSubmit={handleUpdateEmail} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="form-group">
            <label className="form-label">Correo actual</label>
            <input
              className="form-input"
              type="text"
              value={account?.email ?? ''}
              disabled
              style={{ opacity: 0.5 }}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nuevo correo</label>
            <input
              id="new-email-input"
              className="form-input"
              type="email"
              value={emailForm.newEmail}
              onChange={e => setEmailForm(f => ({ ...f, newEmail: e.target.value }))}
              placeholder="nuevo@correo.com"
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña actual (verificación)</label>
            <input
              id="current-password-email-input"
              className="form-input"
              type="password"
              value={emailForm.currentPassword}
              onChange={e => setEmailForm(f => ({ ...f, currentPassword: e.target.value }))}
              placeholder="Tu contraseña actual"
              autoComplete="current-password"
            />
          </div>
          {emailError && <p className="form-error">{emailError}</p>}
          <button
            id="btn-update-email"
            type="submit"
            className="btn btn-primary"
            disabled={savingEmail}
            style={{ alignSelf: 'flex-start' }}
          >
            {savingEmail ? <Spinner size="sm" /> : null}
            Actualizar correo
          </button>
        </form>
      </div>

      {/* ── Change Password ── */}
      <div className="sub-card">
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--clr-white)', marginBottom: '1rem' }}>
          Cambiar contraseña
        </h2>
        <form id="form-change-password" onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="form-group">
            <label className="form-label">Contraseña actual</label>
            <input
              id="current-password-input"
              className="form-input"
              type="password"
              value={pwForm.currentPassword}
              onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
              placeholder="Tu contraseña actual"
              autoComplete="current-password"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Nueva contraseña</label>
            <input
              id="new-password-input"
              className="form-input"
              type="password"
              value={pwForm.newPassword}
              onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Confirmar nueva contraseña</label>
            <input
              id="confirm-password-input"
              className="form-input"
              type="password"
              value={pwForm.confirmPassword}
              onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
              placeholder="Repite la nueva contraseña"
              autoComplete="new-password"
            />
          </div>
          {pwError && <p className="form-error">{pwError}</p>}
          <button
            id="btn-change-password"
            type="submit"
            className="btn btn-primary"
            disabled={savingPw}
            style={{ alignSelf: 'flex-start' }}
          >
            {savingPw ? <Spinner size="sm" /> : null}
            Cambiar contraseña
          </button>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  )
}
