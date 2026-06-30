import { useEffect, useState, useCallback } from 'react'
import type { Profile, CurrentSubscription, NotificationLogEntry, Plan } from '../types'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../api/client'
import { configureParentalControl, createProfile, deleteProfile, updateProfile } from '../api/profiles'
import { DEFAULT_CURRENCY, getCurrentSubscription, getPlans, cancelSubscription } from '../api/subscriptions'
import { getNotificationLog, sendRegistrationEmail, sendReceiptEmail } from '../api/notifications'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import Spinner from '../components/ui/Spinner'
import ProfileAvatar from '../components/ui/ProfileAvatar'
import Modal from '../components/ui/Modal'
import { formatDate } from '../utils/format'
import AccountSettings from '../components/AccountSettings'

type Tab = 'profiles' | 'subscription' | 'notifications' | 'security'

interface Toast { msg: string; type: 'success' | 'error' }
interface ProfileForm { name: string; avatarUrl: string; isChild: boolean; parentalPin: string; maxAllowedRating: 'ALL' | 'PG13' | 'R' }
const EMPTY_PROFILE_FORM: ProfileForm = { name: '', avatarUrl: '', isChild: false, parentalPin: '', maxAllowedRating: 'PG13' }

export default function AccountPage() {
  const { account, activeProfile } = useAuth()
  const [tab, setTab] = useState<Tab>('profiles')

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loadingProfiles, setLoadingProfiles] = useState(true)
  const [editProfile, setEditProfile] = useState<Profile | null>(null)
  const [childOnlyCreate, setChildOnlyCreate] = useState(false)
  const [profileForm, setProfileForm] = useState<ProfileForm>(EMPTY_PROFILE_FORM)
  const [savingProfile, setSavingProfile] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [sub, setSub] = useState<CurrentSubscription | null>(null)
  const [localizedPlans, setLocalizedPlans] = useState<Plan[]>([])
  const [loadingSub, setLoadingSub] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const localizedCurrentPlan = localizedPlans.find(plan => plan.id === sub?.plan.id)
  const currentPlan = localizedCurrentPlan ?? sub?.plan
  const currentPlanCurrency = subscriptionCurrency(currentPlan, Boolean(localizedCurrentPlan))
  const maxProfiles = Math.max(1, currentPlan?.maxProfiles || 1)
  const canManageProfiles = !activeProfile?.isChild
  const regularProfileCount = profiles.filter(profile => !profile.isChild).length
  const hasChildProfile = profiles.some(profile => profile.isChild)
  const canCreateRegularProfile = canManageProfiles && regularProfileCount < maxProfiles
  const canCreateChildProfile = canManageProfiles && !hasChildProfile

  const [logs, setLogs] = useState<NotificationLogEntry[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [logsFetched, setLogsFetched] = useState(false)
  const [sendingEmail, setSendingEmail] = useState<string | null>(null)

  const [toast, setToast] = useState<Toast | null>(null)

  const showToast = useCallback((msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoadingProfiles(true)
    apiRequest<{ profiles: Profile[] }>('GET', '/profiles')
      .then(res => { if (!controller.signal.aborted) { setProfiles(res.profiles); setLoadingProfiles(false) } })
      .catch(() => { if (!controller.signal.aborted) setLoadingProfiles(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoadingSub(true)
    Promise.all([
      getCurrentSubscription(),
      getPlans(DEFAULT_CURRENCY).catch(() => ({ plans: [] as Plan[], fxAvailable: false })),
    ])
      .then(([res, plansRes]) => {
        if (!controller.signal.aborted) {
          setSub(res?.hasSubscription ? res.subscription : null)
          setLocalizedPlans(plansRes.plans ?? [])
          setLoadingSub(false)
        }
      })
      .catch(() => { if (!controller.signal.aborted) { setSub(null); setLocalizedPlans([]); setLoadingSub(false) } })
    return () => controller.abort()
  }, [])

  const loadLogs = useCallback(() => {
    if (logsFetched) return
    setLoadingLogs(true)
    getNotificationLog()
      .then(res => {
        const entries = res.logs ?? []
        console.log('Notificaciones recibidas:', entries)
        setLogs(entries)
        setLogsFetched(true)
        setLoadingLogs(false)
      })
      .catch((err) => {
        console.error('Error cargando logs de notificaciones:', err)
        setLogsFetched(true)   // evita reintentos infinitos
        setLoadingLogs(false)
      })
  }, [logsFetched])

  useEffect(() => { if (tab === 'notifications') loadLogs() }, [tab, loadLogs])

  const openEdit = (p: Profile) => {
    setEditProfile(p)
    setChildOnlyCreate(false)
    setProfileForm({ name: p.name, avatarUrl: p.avatarUrl ?? '', isChild: Boolean(p.isChild), parentalPin: '', maxAllowedRating: p.maxAllowedRating ?? 'PG13' })
    setProfileError(null)
    setShowProfileModal(true)
  }

  const openCreate = () => {
    setEditProfile(null)
    setChildOnlyCreate(false)
    setProfileForm(EMPTY_PROFILE_FORM)
    setProfileError(null)
    setShowProfileModal(true)
  }

  const openCreateChild = () => {
    setEditProfile(null)
    setChildOnlyCreate(true)
    setProfileForm({ ...EMPTY_PROFILE_FORM, name: 'Infantil', isChild: true })
    setProfileError(null)
    setShowProfileModal(true)
  }

  const handleSaveProfile = async () => {
    if (!profileForm.name.trim()) { setProfileError('El nombre es obligatorio'); return }
    if (profileForm.isChild && !editProfile && !/^\d{4}$/.test(profileForm.parentalPin)) { setProfileError('Los perfiles infantiles necesitan un PIN de 4 dígitos.'); return }
    if (profileForm.parentalPin && !/^\d{4}$/.test(profileForm.parentalPin)) { setProfileError('El PIN debe tener exactamente 4 dígitos.'); return }
    setSavingProfile(true)
    setProfileError(null)
    try {
      if (editProfile) {
        await updateProfile(editProfile.id, { name: profileForm.name, avatarUrl: profileForm.avatarUrl })
        const res = await configureParentalControl(editProfile.id, {
          isChild: profileForm.isChild,
          parentalControlEnabled: profileForm.isChild,
          parentalPin: profileForm.parentalPin || undefined,
          maxAllowedRating: profileForm.maxAllowedRating,
        })
        setProfiles(prev => prev.map(p => p.id === editProfile.id ? res.profile : p))
        showToast('Perfil actualizado', 'success')
      } else {
        const res = await createProfile({
          name: profileForm.name,
          avatarUrl: profileForm.avatarUrl,
          isChild: profileForm.isChild,
          parentalPin: profileForm.isChild ? profileForm.parentalPin : undefined,
          maxAllowedRating: profileForm.isChild ? profileForm.maxAllowedRating : undefined,
        })
        setProfiles(prev => [...prev, res.profile])
        showToast('Perfil creado', 'success')
      }
      setShowProfileModal(false)
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : 'Error')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleDeleteProfile = async (p: Profile) => {
    if (!confirm(`¿Eliminar perfil "${p.name}"?`)) return
    setDeletingId(p.id)
    try {
      await deleteProfile(p.id)
      setProfiles(prev => prev.filter(x => x.id !== p.id))
      showToast('Perfil eliminado', 'success')
    } catch { showToast('No se pudo eliminar el perfil', 'error') }
    finally { setDeletingId(null) }
  }

  const handleCancelSub = async () => {
    if (!confirm('¿Seguro que quieres cancelar tu suscripción?')) return
    setCancelling(true)
    try {
      const res = await cancelSubscription()
      if (res.success) { setSub(null); showToast('Suscripción cancelada', 'success') }
      else showToast(res.error_code ?? 'Error', 'error')
    } catch { showToast('Error al cancelar', 'error') }
    finally { setCancelling(false) }
  }

  const handleSendEmail = async (type: 'registration' | 'receipt') => {
    if (!account?.email) return
    setSendingEmail(type)
    try {
      if (type === 'registration') await sendRegistrationEmail(account.email, account.name ?? '')
      else await sendReceiptEmail(account.email, account.name ?? '', sub?.plan.name ?? 'Plan', sub?.plan.priceUsd ?? 0, sub?.startDate ?? new Date().toISOString())
      showToast('Email enviado', 'success')
      setLogsFetched(false)
      setLogs([])
    } catch { showToast('Error al enviar email', 'error') }
    finally { setSendingEmail(null) }
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Navbar solid />
      <div className="account-page">
        <div className="account-header">
          <div>
            <h1 className="account-title">Cuenta</h1>
            {account && <p style={{ color: 'var(--clr-text-muted)', fontSize: 'var(--text-sm)', marginTop: 'var(--sp-1)' }}>{account.email}</p>}
          </div>
          {activeProfile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
              <ProfileAvatar profile={activeProfile} size="md" />
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>{activeProfile.name}</span>
            </div>
          )}
        </div>

        <div className="tabs">
          <button className={`tab${tab === 'profiles' ? ' active' : ''}`} onClick={() => setTab('profiles')}>Perfiles</button>
          <button className={`tab${tab === 'subscription' ? ' active' : ''}`} onClick={() => setTab('subscription')}>Suscripción</button>
          <button className={`tab${tab === 'notifications' ? ' active' : ''}`} onClick={() => setTab('notifications')}>Notificaciones</button>
          <button className={`tab${tab === 'security' ? ' active' : ''}`} onClick={() => setTab('security')}>Seguridad</button>
        </div>

        {tab === 'profiles' && (
          <div className="tab-content">
            {loadingProfiles ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-12)', color: 'var(--clr-accent-light)' }}>
                <Spinner size="lg" />
              </div>
            ) : (
              <div className="profiles-list">
                {profiles.map(p => (
                  <div key={p.id} className="profile-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)' }}>
                      <ProfileAvatar profile={p} size="md" />
                      <div>
                        <p style={{ fontWeight: 600, color: 'var(--clr-white)' }}>{p.name}</p>
                        {p.isDefault && <span className="profile-default-badge" style={{ fontSize: 'var(--text-xs)' }}>Principal</span>}
                        {p.isChild && <span className="profile-kids-badge" style={{ marginLeft: p.isDefault ? 'var(--sp-2)' : 0 }}>Infantil</span>}
                      </div>
                    </div>
                    {canManageProfiles && (
                      <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>Editar</button>
                        {!p.isDefault && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteProfile(p)} disabled={deletingId === p.id}>
                            {deletingId === p.id ? <Spinner size="sm" /> : 'Eliminar'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                <div style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                  {canCreateRegularProfile && (
                    <button className="btn btn-secondary" style={{ alignSelf: 'flex-start' }} onClick={openCreate}>
                      + Nuevo perfil
                    </button>
                  )}
                  {canCreateChildProfile && (
                    <button className="btn btn-secondary" style={{ alignSelf: 'flex-start' }} onClick={openCreateChild}>
                      + Perfil infantil
                    </button>
                  )}
                </div>
                {!canCreateRegularProfile && !canCreateChildProfile && canManageProfiles ? (
                  <p className="profile-limit-note account-profile-limit">
                    Tu plan permite {maxProfiles} perfil{maxProfiles !== 1 ? 'es' : ''} regular{maxProfiles !== 1 ? 'es' : ''} y 1 perfil infantil.
                  </p>
                ) : !canManageProfiles ? (
                  <p className="profile-limit-note account-profile-limit">
                    Pídele a un adulto que administre los perfiles y el control parental.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        )}

        {tab === 'subscription' && (
          <div className="tab-content">
            {loadingSub ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-12)', color: 'var(--clr-accent-light)' }}>
                <Spinner size="lg" />
              </div>
            ) : sub ? (
              <div className="sub-card">
                <div className="sub-card-header">
                  <div>
                    <h2 className="sub-plan-name">{currentPlan?.name ?? sub.plan.name}</h2>
                    <span className={`badge ${sub.status === 'ACTIVE' ? 'badge-rating' : 'badge-error'}`}>{sub.status}</span>
                  </div>
                  <div className="sub-price">
                    <span className="sub-price-amount">
                      {currentPlanCurrency} {subscriptionPrice(currentPlan, currentPlanCurrency).toFixed(2)}
                    </span>
                    <span className="sub-price-period">/ mes</span>
                    {currentPlanCurrency !== 'USD' && (
                      <p className="text-muted text-sm" style={{ marginTop: 'var(--sp-1)' }}>
                        USD {(currentPlan?.priceUsd ?? sub.plan.priceUsd ?? 0).toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="sub-details">
                  <div className="sub-detail-item">
                    <span className="sub-detail-label">Calidad</span>
                    <span className="sub-detail-value">{currentPlan?.videoQuality ?? sub.plan.videoQuality}</span>
                  </div>
                  <div className="sub-detail-item">
                    <span className="sub-detail-label">Perfiles</span>
                    <span className="sub-detail-value">{currentPlan?.maxProfiles ?? sub.plan.maxProfiles}</span>
                  </div>
                  <div className="sub-detail-item">
                    <span className="sub-detail-label">Inicio</span>
                    <span className="sub-detail-value">{formatDate(sub.startDate)}</span>
                  </div>
                  <div className="sub-detail-item">
                    <span className="sub-detail-label">Vencimiento</span>
                    <span className="sub-detail-value">{formatDate(sub.endDate)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--sp-3)', marginTop: 'var(--sp-6)' }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleSendEmail('receipt')} disabled={sendingEmail === 'receipt'}>
                    {sendingEmail === 'receipt' ? <Spinner size="sm" /> : null}
                    Reenviar recibo
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={handleCancelSub} disabled={cancelling}>
                    {cancelling ? <Spinner size="sm" /> : null}
                    Cancelar suscripción
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <p className="empty-state-title">Sin suscripción activa</p>
                <p className="empty-state-desc">Elige un plan para acceder a todo el contenido</p>
                <a href="/plans" className="btn btn-primary" style={{ marginTop: 'var(--sp-4)' }}>Ver planes</a>
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="tab-content">
            <div style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-6)' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => handleSendEmail('registration')} disabled={sendingEmail === 'registration'}>
                {sendingEmail === 'registration' ? <Spinner size="sm" /> : null}
                Reenviar bienvenida
              </button>
              {sub && (
                <button className="btn btn-secondary btn-sm" onClick={() => handleSendEmail('receipt')} disabled={sendingEmail === 'receipt'}>
                  {sendingEmail === 'receipt' ? <Spinner size="sm" /> : null}
                  Reenviar recibo
                </button>
              )}
            </div>

            {loadingLogs ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-12)', color: 'var(--clr-accent-light)' }}>
                <Spinner size="lg" />
              </div>
            ) : logs.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-title">Sin registros de notificaciones</p>
              </div>
            ) : (
              <div className="notification-log">
                {logs.map(log => (
                  <div key={log.id} className={`log-row ${log.status === 'SENT' ? 'log-ok' : 'log-fail'}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                      <span className={`log-status-dot ${log.status === 'SENT' ? 'ok' : 'fail'}`} />
                      <div>
                        <p className="log-event">{log.eventType}</p>
                        <p className="log-email">{log.email}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p className="log-date">
                        {log.loggedAt && !isNaN(new Date(log.loggedAt).getTime())
                          ? new Date(log.loggedAt).toLocaleString('es-GT')
                          : 'N/A'}
                      </p>
                      {log.errorDetail && <p className="log-error">{log.errorDetail}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'security' && (
          <div className="tab-content">
            <AccountSettings />
          </div>
        )}
      </div>
      <Footer />

      <Modal open={showProfileModal} onClose={() => setShowProfileModal(false)} title={editProfile ? 'Editar perfil' : childOnlyCreate ? 'Nuevo perfil infantil' : 'Nuevo perfil'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <div className="form-group">
            <label className="form-label">Nombre</label>
            <input
              className="form-input"
              type="text"
              value={profileForm.name}
              onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Nombre del perfil"
              maxLength={32}
              autoFocus
            />
          </div>
          {(childOnlyCreate || editProfile?.isChild) && (
          <div className="parental-card">
            <div className="toggle-row">
              <span>
                <strong>Control parental</strong>
                <small>Restricciones por clasificación y PIN.</small>
              </span>
            </div>
            {profileForm.isChild && (
              <div className="parental-grid">
                <label className="form-group">
                  <span className="form-label">Clasificación máxima permitida</span>
                  <select className="form-input" value={profileForm.maxAllowedRating} onChange={e => setProfileForm(f => ({ ...f, maxAllowedRating: e.target.value as ProfileForm['maxAllowedRating'] }))}>
                    <option value="ALL">Todo público</option>
                    <option value="PG13">PG-13</option>
                    <option value="R">R</option>
                  </select>
                </label>
                <label className="form-group">
                  <span className="form-label">PIN parental {editProfile?.hasParentalPin ? '(deja vacío para conservarlo)' : ''}</span>
                  <input
                    className="form-input"
                    inputMode="numeric"
                    maxLength={4}
                    value={profileForm.parentalPin}
                    onChange={e => setProfileForm(f => ({ ...f, parentalPin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    placeholder="4 dígitos"
                  />
                </label>
              </div>
            )}
          </div>
          )}
          <div className="form-group">
            <label className="form-label">URL de avatar (opcional)</label>
            <input
              className="form-input"
              type="url"
              value={profileForm.avatarUrl}
              onChange={e => setProfileForm(f => ({ ...f, avatarUrl: e.target.value }))}
              placeholder="https://…"
            />
          </div>
          {profileError && <p className="form-error">{profileError}</p>}
          <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end', marginTop: 'var(--sp-2)' }}>
            <button className="btn btn-ghost" onClick={() => setShowProfileModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSaveProfile} disabled={savingProfile}>
              {savingProfile ? <Spinner size="sm" /> : null}
              {editProfile ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </div>
      </Modal>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function subscriptionCurrency(plan?: Plan, isLocalized = false): string {
  return plan?.currencyCode || (isLocalized ? DEFAULT_CURRENCY : 'USD')
}

function subscriptionPrice(plan?: Plan, currency = 'USD'): number {
  if (!plan) return 0
  return currency === 'USD' ? plan.priceUsd : (plan.priceLocal || plan.priceUsd || 0)
}
