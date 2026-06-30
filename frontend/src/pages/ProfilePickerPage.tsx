import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Profile } from '../types'
import { useAuth } from '../context/AuthContext'
import { configureParentalControl, createProfile, deleteProfile, listProfiles, updateProfile } from '../api/profiles'
import { getCurrentSubscription } from '../api/subscriptions'
import Spinner from '../components/ui/Spinner'
import ProfileAvatar from '../components/ui/ProfileAvatar'
import Modal from '../components/ui/Modal'

interface ProfileForm { name: string; avatarUrl: string; isChild: boolean; parentalPin: string; maxAllowedRating: 'ALL' | 'PG13' | 'R' }

const EMPTY_PROFILE_FORM: ProfileForm = { name: '', avatarUrl: '', isChild: false, parentalPin: '', maxAllowedRating: 'PG13' }

export default function ProfilePickerPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editProfile, setEditProfile] = useState<Profile | null>(null)
  const [childOnlyCreate, setChildOnlyCreate] = useState(false)
  const [form, setForm] = useState<ProfileForm>(EMPTY_PROFILE_FORM)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [switchProfile, setSwitchProfile] = useState<Profile | null>(null)
  const [switchPin, setSwitchPin] = useState('')
  const [switchError, setSwitchError] = useState<string | null>(null)
  const [switching, setSwitching] = useState(false)
  const [maxProfiles, setMaxProfiles] = useState(1)
  const { activeProfile, selectProfile } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    listProfiles()
      .then(res => { if (!controller.signal.aborted) { setProfiles(Array.isArray(res.profiles) ? res.profiles : []); setLoading(false) } })
      .catch(() => { if (!controller.signal.aborted) setLoading(false) })
    getCurrentSubscription()
      .then(res => {
        if (!controller.signal.aborted && res.hasSubscription) {
          setMaxProfiles(Math.max(1, res.subscription.plan.maxProfiles || 1))
        }
      })
      .catch(() => { /* without subscription, only the default profile is available */ })
    return () => controller.abort()
  }, [])

  const openCreate = () => {
    setEditProfile(null)
    setChildOnlyCreate(false)
    setForm(EMPTY_PROFILE_FORM)
    setError(null)
    setShowModal(true)
  }

  const openCreateChild = () => {
    setEditProfile(null)
    setChildOnlyCreate(true)
    setForm({ ...EMPTY_PROFILE_FORM, name: 'Infantil', isChild: true })
    setError(null)
    setShowModal(true)
  }

  const openEdit = (p: Profile) => {
    setEditProfile(p)
    setChildOnlyCreate(false)
    setForm({ name: p.name, avatarUrl: p.avatarUrl ?? '', isChild: Boolean(p.isChild), parentalPin: '', maxAllowedRating: p.maxAllowedRating ?? 'PG13' })
    setError(null)
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { setError('El nombre es obligatorio'); return }
    if (form.isChild && !editProfile && !/^\d{4}$/.test(form.parentalPin)) { setError('Los perfiles infantiles necesitan un PIN de 4 dígitos.'); return }
    if (form.parentalPin && !/^\d{4}$/.test(form.parentalPin)) { setError('El PIN debe tener exactamente 4 dígitos.'); return }
    setSaving(true)
    setError(null)
    try {
      if (editProfile) {
        await updateProfile(editProfile.id, { name: form.name, avatarUrl: form.avatarUrl })
        const res = await configureParentalControl(editProfile.id, {
          isChild: form.isChild,
          parentalControlEnabled: form.isChild,
          parentalPin: form.parentalPin || undefined,
          maxAllowedRating: form.maxAllowedRating,
        })
        setProfiles(prev => prev.map(p => p.id === editProfile.id ? res.profile : p))
      } else {
        const res = await createProfile({
          name: form.name,
          avatarUrl: form.avatarUrl,
          isChild: form.isChild,
          parentalPin: form.isChild ? form.parentalPin : undefined,
          maxAllowedRating: form.isChild ? form.maxAllowedRating : undefined,
        })
        setProfiles(prev => [...prev, res.profile])
      }
      setShowModal(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p: Profile) => {
    if (!confirm(`¿Eliminar perfil "${p.name}"?`)) return
    setDeletingId(p.id)
    try {
      await deleteProfile(p.id)
      setProfiles(prev => prev.filter(x => x.id !== p.id))
    } catch { /* ignore */ }
    finally { setDeletingId(null) }
  }

  const handleSelect = async (p: Profile) => {
    if (activeProfile?.isChild && !p.isChild && p.id !== activeProfile.id) {
      setSwitchProfile(p)
      setSwitchPin('')
      setSwitchError(null)
      return
    }

    try {
      await selectProfile(p)
      navigate('/browse')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar de perfil')
    }
  }

  const handleConfirmSwitch = async () => {
    if (!switchProfile) return
    if (!/^\d{4}$/.test(switchPin)) { setSwitchError('Ingresa el PIN parental de 4 dígitos.'); return }
    setSwitching(true)
    setSwitchError(null)
    try {
      await selectProfile(switchProfile, switchPin)
      setSwitchProfile(null)
      navigate('/browse')
    } catch (e) {
      setSwitchError(e instanceof Error ? e.message : 'PIN incorrecto')
    } finally {
      setSwitching(false)
    }
  }

  const canManageProfiles = !activeProfile?.isChild
  const regularProfileCount = profiles.filter(p => !p.isChild).length
  const hasChildProfile = profiles.some(p => p.isChild)
  const canCreateRegularProfile = canManageProfiles && regularProfileCount < maxProfiles
  const canCreateChildProfile = canManageProfiles && !hasChildProfile

  return (
    <div className="profile-picker-page">
      <div className="profile-picker-header">
        <h1 className="profile-picker-title">¿Quién está viendo?</h1>
        <p className="profile-picker-subtitle">Elige tu perfil para continuar</p>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-16)', color: 'var(--clr-accent-light)' }}>
          <Spinner size="lg" />
        </div>
      ) : (
        <div className="profile-grid profile-picker-grid">
          {profiles.map(p => (
            <div key={p.id} className="profile-item">
              <button className="profile-item-btn" onClick={() => handleSelect(p)} title={`Entrar como ${p.name}`}>
                <ProfileAvatar profile={p} size="xl" />
                <span className="profile-item-name">{p.name}</span>
                {p.isDefault && <span className="profile-default-badge">Principal</span>}
                {p.isChild && <span className="profile-kids-badge">Infantil</span>}
              </button>
              {canManageProfiles && (
                <div className="profile-item-actions">
                  <button className="btn btn-ghost btn-xs" onClick={() => openEdit(p)} title="Editar perfil">
                    <EditIcon />
                  </button>
                  {!p.isDefault && (
                    <button className="btn btn-ghost btn-xs" onClick={() => handleDelete(p)} disabled={deletingId === p.id} title="Eliminar perfil">
                      {deletingId === p.id ? <Spinner size="sm" /> : <TrashIcon />}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {canCreateRegularProfile ? (
            <div className="profile-item">
              <button className="profile-add-btn" onClick={openCreate}>
                <span className="profile-add-icon">+</span>
                <span className="profile-item-name">Nuevo perfil</span>
              </button>
            </div>
          ) : null}

          {canCreateChildProfile ? (
            <div className="profile-item">
              <button className="profile-add-btn" onClick={openCreateChild}>
                <span className="profile-add-icon">+</span>
                <span className="profile-item-name">Perfil infantil</span>
              </button>
            </div>
          ) : canManageProfiles ? (
            <p className="profile-limit-note">
              Tu plan permite {maxProfiles} perfil{maxProfiles !== 1 ? 'es' : ''} regular{maxProfiles !== 1 ? 'es' : ''} y 1 perfil infantil.
            </p>
          ) : null}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editProfile ? 'Editar perfil' : childOnlyCreate ? 'Nuevo perfil infantil' : 'Nuevo perfil'}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <div className="form-group">
            <label className="form-label">Nombre del perfil</label>
            <input
              className="form-input"
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ej: Mamá, Papá, Junior…"
              maxLength={32}
              autoFocus
            />
          </div>
          {(childOnlyCreate || editProfile?.isChild) && (
          <div className="parental-card compact">
            <div className="toggle-row">
              <span>
                <strong>Perfil infantil</strong>
                <small>Restricciones por clasificación y PIN.</small>
              </span>
            </div>
            {form.isChild && (
              <div className="parental-grid">
                <label className="form-group">
                  <span className="form-label">Clasificación máxima</span>
                  <select className="form-input" value={form.maxAllowedRating} onChange={e => setForm(f => ({ ...f, maxAllowedRating: e.target.value as ProfileForm['maxAllowedRating'] }))}>
                    <option value="ALL">Todo público</option>
                    <option value="PG13">PG-13</option>
                    <option value="R">R</option>
                  </select>
                </label>
                <label className="form-group">
                  <span className="form-label">PIN parental {editProfile?.hasParentalPin ? '(opcional para cambiar)' : ''}</span>
                  <input
                    className="form-input"
                    inputMode="numeric"
                    maxLength={4}
                    value={form.parentalPin}
                    onChange={e => setForm(f => ({ ...f, parentalPin: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    placeholder="1234"
                  />
                </label>
              </div>
            )}
          </div>
          )}
          <div className="form-group">
            <label className="form-label">URL del avatar (opcional)</label>
            <input
              className="form-input"
              type="url"
              value={form.avatarUrl}
              onChange={e => setForm(f => ({ ...f, avatarUrl: e.target.value }))}
              placeholder="https://…"
            />
          </div>
          {error && <p className="form-error">{error}</p>}
          <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end', marginTop: 'var(--sp-2)' }}>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <Spinner size="sm" /> : null}
              {editProfile ? 'Guardar cambios' : 'Crear perfil'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(switchProfile)} onClose={() => { setSwitchProfile(null); setSwitchError(null) }} title="Cambiar a perfil adulto">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <p style={{ color: 'var(--clr-text-muted)', margin: 0 }}>
            Ingresa el PIN parental para salir del perfil infantil y entrar a {switchProfile?.name}.
          </p>
          <label className="form-group">
            <span className="form-label">PIN parental</span>
            <input
              className="form-input"
              inputMode="numeric"
              maxLength={4}
              value={switchPin}
              onChange={e => setSwitchPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="1234"
              autoFocus
            />
          </label>
          {switchError && <p className="form-error">{switchError}</p>}
          <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={() => setSwitchProfile(null)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handleConfirmSwitch} disabled={switching || switchPin.length !== 4}>
              {switching ? <Spinner size="sm" /> : null}
              Cambiar perfil
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function EditIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg> }
function TrashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg> }
