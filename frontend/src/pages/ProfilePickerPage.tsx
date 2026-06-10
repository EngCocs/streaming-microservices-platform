import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Profile } from '../types'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../api/client'
import { getCurrentSubscription } from '../api/subscriptions'
import Spinner from '../components/ui/Spinner'
import ProfileAvatar from '../components/ui/ProfileAvatar'
import Modal from '../components/ui/Modal'

interface ProfileForm { name: string; avatarUrl: string }

export default function ProfilePickerPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editProfile, setEditProfile] = useState<Profile | null>(null)
  const [form, setForm] = useState<ProfileForm>({ name: '', avatarUrl: '' })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [maxProfiles, setMaxProfiles] = useState(1)
  const { selectProfile } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    apiRequest<{ profiles: Profile[] }>('GET', '/profiles')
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
    setForm({ name: '', avatarUrl: '' })
    setError(null)
    setShowModal(true)
  }

  const openEdit = (p: Profile) => {
    setEditProfile(p)
    setForm({ name: p.name, avatarUrl: p.avatarUrl ?? '' })
    setError(null)
    setShowModal(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) { setError('El nombre es obligatorio'); return }
    setSaving(true)
    setError(null)
    try {
      if (editProfile) {
        const res = await apiRequest<{ profile: Profile }>('PATCH', `/profiles/${editProfile.id}`, { body: form })
        setProfiles(prev => prev.map(p => p.id === editProfile.id ? res.profile : p))
      } else {
        const res = await apiRequest<{ profile: Profile }>('POST', '/profiles', { body: form })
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
      await apiRequest('DELETE', `/profiles/${p.id}`)
      setProfiles(prev => prev.filter(x => x.id !== p.id))
    } catch { /* ignore */ }
    finally { setDeletingId(null) }
  }

  const handleSelect = (p: Profile) => {
    selectProfile(p)
    navigate('/browse')
  }

  const canCreateProfile = profiles.length < maxProfiles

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
              </button>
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
            </div>
          ))}

          {canCreateProfile ? (
            <div className="profile-item">
              <button className="profile-add-btn" onClick={openCreate}>
                <span className="profile-add-icon">+</span>
                <span className="profile-item-name">Nuevo perfil</span>
              </button>
            </div>
          ) : (
            <p className="profile-limit-note">
              Tu plan actual permite {maxProfiles} perfil{maxProfiles !== 1 ? 'es' : ''}.
            </p>
          )}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editProfile ? 'Editar perfil' : 'Nuevo perfil'}>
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
    </div>
  )
}

function EditIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg> }
function TrashIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg> }
