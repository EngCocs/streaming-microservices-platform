import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import Spinner from '../components/ui/Spinner'
import {
  createAdminContent,
  deleteAdminContent,
  getAdminContent,
  listAdminContent,
  scheduleContentRelease,
  updateAdminContent,
} from '../api/adminCatalog'
import { notifyNewContent } from '../api/notifications'
import type { AdminContentItem, AdminContentPayload, AdminContentStatus } from '../types'
import type { AdminCastPayload, AdminSeasonPayload } from '../types'
import {
  CONTENT_STATUS_ARCHIVED,
  CONTENT_STATUS_DRAFT,
  CONTENT_STATUS_PUBLISHED,
  CONTENT_STATUS_UNAVAILABLE,
  CONTENT_TYPE_MOVIE,
  CONTENT_TYPE_SERIES,
} from '../types'

type Mode = 'list' | 'create' | 'edit' | 'schedule'
type Toast = { msg: string; type: 'success' | 'error' }

interface FormState {
  title: string
  slug: string
  description: string
  contentType: '1' | '2'
  releaseYear: string
  durationMinutes: string
  ageRating: string
  posterUrl: string
  videoUrl: string
  status: string
  publishedAt: string
  categoriesText: string
  genresText: string
  cast: AdminCastPayload[]
  seasons: AdminSeasonPayload[]
}

const emptyForm: FormState = {
  title: '',
  slug: '',
  description: '',
  contentType: String(CONTENT_TYPE_MOVIE) as '1',
  releaseYear: '',
  durationMinutes: '',
  ageRating: '',
  posterUrl: '',
  videoUrl: '',
  status: String(CONTENT_STATUS_DRAFT),
  publishedAt: '',
  categoriesText: '',
  genresText: '',
  cast: [],
  seasons: [],
}

export default function AdminCatalogPage({ mode }: { mode: Mode }) {
  const { contentId } = useParams()
  const navigate = useNavigate()
  const [items, setItems] = useState<AdminContentItem[]>([])
  const [selected, setSelected] = useState<AdminContentItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState<Toast | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminContentItem | null>(null)
  const [promotingId, setPromotingId] = useState<string | null>(null)
  const [filters, setFilters] = useState({ q: '', status: '', contentType: '' })
  const [form, setForm] = useState<FormState>(emptyForm)
  const [scheduleContentId, setScheduleContentId] = useState(contentId ?? '')
  const [scheduleDate, setScheduleDate] = useState('')
  
  // Nuevos estados para capturar los archivos físicos
  const [posterFile, setPosterFile] = useState<File | null>(null)
  const [videoFile, setVideoFile] = useState<File | null>(null)

  const showToast = (msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const handleVideoFileChange = (file?: File | null) => {
    setVideoFile(file ?? null)
    if (!file) return

    const objectUrl = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl)
      if (!Number.isFinite(video.duration) || video.duration <= 0) return
      setForm(prev => ({ ...prev, durationMinutes: String(Math.max(1, Math.ceil(video.duration / 60))) }))
    }
    video.onerror = () => URL.revokeObjectURL(objectUrl)
    video.src = objectUrl
  }

  const loadList = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await listAdminContent({
        pageSize: 100,
        q: filters.q || undefined,
        status: filters.status ? normalizeStatus(filters.status) : '',
        contentType: filters.contentType ? Number(filters.contentType) : '',
      })
      setItems(res.items ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo administrativo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (mode === 'create') { 
      setForm(emptyForm)
      setPosterFile(null)
      setVideoFile(null)
      setLoading(false)
      return 
    }
    if (mode === 'list') { void loadList(); return }

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const list = await listAdminContent({ pageSize: 100 })
        const listItems = list.items ?? []
        setItems(listItems)
        const targetId = contentId || scheduleContentId || listItems[0]?.contentId || ''
        if (targetId) {
          const res = await getAdminContent(targetId)
          setSelected(res.content)
          setScheduleContentId(targetId)
          setForm(toForm(res.content))
          setScheduleDate(toDateTimeLocal(res.content.publishedAt))
          setPosterFile(null)
          setVideoFile(null)
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'No se pudo cargar el contenido.')
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [mode, contentId])

  const handleFilterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void loadList()
  }

  const handleFormChange = (field: keyof FormState, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const addCastMember = () => setForm(prev => ({
    ...prev,
    cast: [...prev.cast, { actorName: '', characterName: '', sortOrder: prev.cast.length + 1 }],
  }))

  const updateCastMember = (index: number, field: keyof AdminCastPayload, value: string) => setForm(prev => ({
    ...prev,
    cast: prev.cast.map((member, i) => i === index ? { ...member, [field]: field === 'sortOrder' ? Number(value) || i + 1 : value } : member),
  }))

  const removeCastMember = (index: number) => setForm(prev => ({
    ...prev,
    cast: prev.cast.filter((_, i) => i !== index).map((member, i) => ({ ...member, sortOrder: i + 1 })),
  }))

  const addSeason = () => setForm(prev => ({
    ...prev,
    seasons: [...prev.seasons, { seasonNumber: prev.seasons.length + 1, title: '', episodes: [] }],
  }))

  const updateSeason = (seasonIndex: number, field: keyof AdminSeasonPayload, value: string) => setForm(prev => ({
    ...prev,
    seasons: prev.seasons.map((season, i) => i === seasonIndex ? { ...season, [field]: field === 'seasonNumber' || field === 'releaseYear' ? Number(value) || undefined : value } : season),
  }))

  const removeSeason = (seasonIndex: number) => setForm(prev => ({
    ...prev,
    seasons: prev.seasons.filter((_, i) => i !== seasonIndex).map((season, i) => ({ ...season, seasonNumber: i + 1 })),
  }))

  const addEpisode = (seasonIndex: number) => setForm(prev => ({
    ...prev,
    seasons: prev.seasons.map((season, i) => i === seasonIndex ? {
      ...season,
      episodes: [...(season.episodes ?? []), { episodeNumber: (season.episodes?.length ?? 0) + 1, title: '', durationMinutes: undefined }],
    } : season),
  }))

  const updateEpisode = (seasonIndex: number, episodeIndex: number, field: 'episodeNumber' | 'title' | 'durationMinutes', value: string) => setForm(prev => ({
    ...prev,
    seasons: prev.seasons.map((season, i) => i === seasonIndex ? {
      ...season,
      episodes: (season.episodes ?? []).map((episode, j) => j === episodeIndex ? { ...episode, [field]: field === 'title' ? value : Number(value) || undefined } : episode),
    } : season),
  }))

  const removeEpisode = (seasonIndex: number, episodeIndex: number) => setForm(prev => ({
    ...prev,
    seasons: prev.seasons.map((season, i) => i === seasonIndex ? {
      ...season,
      episodes: (season.episodes ?? []).filter((_, j) => j !== episodeIndex).map((episode, j) => ({ ...episode, episodeNumber: j + 1 })),
    } : season),
  }))

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = toPayload(form)
      // Se envian los archivos fisicos a la nueva funcion
      if (mode === 'edit' && contentId) {
        await updateAdminContent(contentId, payload, posterFile, videoFile)
        showToast('Contenido actualizado correctamente.', 'success')
      } else {
        const res = await createAdminContent(payload, posterFile, videoFile)
        showToast('Contenido creado correctamente.', 'success')
        navigate(`/admin/catalog/${res.content.contentId}/edit`, { replace: true })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el contenido.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    try {
      await deleteAdminContent(deleteTarget.contentId)
      setDeleteTarget(null)
      showToast('Contenido archivado correctamente.', 'success')
      await loadList()
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'No se pudo eliminar el contenido.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handlePromotion = async (content: Pick<AdminContentItem, 'contentId' | 'title' | 'description'>) => {
    if (!content.contentId) return
    setPromotingId(content.contentId)
    setError('')
    try {
      await notifyNewContent(
        content.contentId,
        content.title,
        content.description || `${content.title} ya está disponible en Quetzal TV.`,
      )
      showToast(`Promoción enviada para ${content.title}.`, 'success')
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'No se pudo enviar la promoción.', 'error')
    } finally {
      setPromotingId(null)
    }
  }

  const handleScheduleSelect = async (id: string) => {
    setScheduleContentId(id)
    if (!id) { setSelected(null); setScheduleDate(''); return }
    setLoading(true)
    try {
      const res = await getAdminContent(id)
      setSelected(res.content)
      setScheduleDate(toDateTimeLocal(res.content.publishedAt))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el título seleccionado.')
    } finally {
      setLoading(false)
    }
  }

  const handleSchedule = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!scheduleContentId) { setError('Selecciona un título.'); return }
    if (!scheduleDate) { setError('Selecciona una fecha exacta de publicación.'); return }
    setSaving(true)
    setError('')
    try {
      const res = await scheduleContentRelease(scheduleContentId, scheduleDate)
      setSelected(res.content)
      showToast('Estreno programado correctamente.', 'success')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo programar el estreno.')
    } finally {
      setSaving(false)
    }
  }

  const title = mode === 'create' ? 'Nuevo título' : mode === 'edit' ? 'Editar metadatos' : mode === 'schedule' ? 'Programar estreno' : 'Panel de catálogo'

  return (
    <div className="admin-page-shell">
      <Navbar solid />
      <main className="admin-page">
        <header className="admin-hero">
          <div>
            <p className="admin-kicker">Administración</p>
            <h1>{title}</h1>
            <p>Gestiona películas, series, URLs multimedia y fechas de visibilidad pública.</p>
          </div>
          <div className="admin-hero-actions">
            <Link className="btn btn-ghost" to="/admin/catalog">Listado</Link>
            <Link className="btn btn-ghost" to="/admin/reports">Reportes</Link>
            <Link className="btn btn-secondary" to="/admin/catalog/schedule">Calendarizar</Link>
            <Link className="btn btn-primary" to="/admin/catalog/new">Crear contenido</Link>
          </div>
        </header>

        {error && <div className="admin-alert error">{error}</div>}
        {mode === 'list' && renderList()}
        {(mode === 'create' || mode === 'edit') && renderForm()}
        {mode === 'schedule' && renderSchedule()}
      </main>
      <Footer />

      {deleteTarget && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">Eliminar título</h2>
              <button className="modal-close" onClick={() => setDeleteTarget(null)} aria-label="Cerrar">x</button>
            </div>
            <p className="text-muted">Se archivará <strong>{deleteTarget.title}</strong>. No aparecerá en la cartelera pública.</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setDeleteTarget(null)} disabled={saving}>Cancelar</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={saving}>{saving ? <Spinner size="sm" /> : null} Archivar</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`} role="status">{toast.msg}</div>}
    </div>
  )

  function renderList() {
    return (
      <section className="admin-card">
        <form className="admin-toolbar" onSubmit={handleFilterSubmit}>
          <input className="form-input" placeholder="Buscar por título" value={filters.q} onChange={e => setFilters({ ...filters, q: e.target.value })} />
          <select className="form-input" value={filters.contentType} onChange={e => setFilters({ ...filters, contentType: e.target.value })}>
            <option value="">Todos los tipos</option>
            <option value={CONTENT_TYPE_MOVIE}>Películas</option>
            <option value={CONTENT_TYPE_SERIES}>Series</option>
          </select>
          <select className="form-input" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Todos los estados</option>
            <option value={CONTENT_STATUS_DRAFT}>Borrador</option>
            <option value={CONTENT_STATUS_PUBLISHED}>Publicado</option>
            <option value={CONTENT_STATUS_UNAVAILABLE}>No disponible</option>
            <option value={CONTENT_STATUS_ARCHIVED}>Archivado</option>
          </select>
          <button className="btn btn-secondary" type="submit">Filtrar</button>
        </form>

        {loading ? <AdminLoading /> : items.length === 0 ? <AdminEmpty /> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Título</th>
                  <th>Tipo</th>
                  <th>Año</th>
                  <th>Estado</th>
                  <th>Visible desde</th>
                  <th>Multimedia</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item.contentId}>
                    <td>
                      <div className="admin-title-cell">
                        <div className="admin-poster-thumb">{item.posterUrl ? <img src={item.posterUrl} alt="" /> : <span>Q</span>}</div>
                        <div>
                          <strong>{item.title}</strong>
                          <span>{item.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td>{contentTypeLabel(item.contentType)}</td>
                    <td>{item.releaseYear || '-'}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>{formatDateTime(item.publishedAt)}</td>
                    <td>{item.posterUrl || item.videoUrl ? 'URLs listas' : 'Pendiente'}</td>
                    <td>
                      <div className="admin-row-actions">
                        <Link className="btn btn-ghost btn-sm" to={`/admin/catalog/${item.contentId}/edit`}>Editar</Link>
                        <Link className="btn btn-ghost btn-sm" to={`/admin/catalog/${item.contentId}/schedule`}>Programar</Link>
                        <button className="btn btn-secondary btn-sm" onClick={() => void handlePromotion(item)} disabled={promotingId === item.contentId}>
                          {promotingId === item.contentId ? <Spinner size="sm" /> : null} Promocionar
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(item)}>Eliminar</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    )
  }

  function renderForm() {
    if (loading) return <AdminLoading />
    return (
      <form className="admin-card admin-form-grid" onSubmit={handleSave}>
        <AdminField label="Título" required><input className="form-input" value={form.title} onChange={e => handleFormChange('title', e.target.value)} required /></AdminField>
        <AdminField label="Slug"><input className="form-input" value={form.slug} onChange={e => handleFormChange('slug', e.target.value)} placeholder="Se genera si se deja vacío" /></AdminField>
        <AdminField label="Tipo"><select className="form-input" value={form.contentType} onChange={e => handleFormChange('contentType', e.target.value)}><option value={CONTENT_TYPE_MOVIE}>Película</option><option value={CONTENT_TYPE_SERIES}>Serie</option></select></AdminField>
        <AdminField label="Estado"><select className="form-input" value={form.status} onChange={e => handleFormChange('status', e.target.value)}><option value={CONTENT_STATUS_DRAFT}>Borrador</option><option value={CONTENT_STATUS_PUBLISHED}>Publicado</option><option value={CONTENT_STATUS_UNAVAILABLE}>No disponible</option><option value={CONTENT_STATUS_ARCHIVED}>Archivado</option></select></AdminField>
        <AdminField label="Año"><input className="form-input" type="number" min="1888" value={form.releaseYear} onChange={e => handleFormChange('releaseYear', e.target.value)} /></AdminField>
        <AdminField label="Duración en minutos"><input className="form-input" type="number" min="1" value={form.durationMinutes} onChange={e => handleFormChange('durationMinutes', e.target.value)} /></AdminField>
        <AdminField label="Clasificación">
          <select className="form-input" value={form.ageRating || 'ALL'} onChange={e => handleFormChange('ageRating', e.target.value)}>
            <option value="ALL">Todo público</option>
            <option value="PG13">PG-13</option>
            <option value="R">R</option>
          </select>
        </AdminField>
        <AdminField label="Fecha visible"><input className="form-input" type="datetime-local" value={form.publishedAt} onChange={e => handleFormChange('publishedAt', e.target.value)} /></AdminField>
        
        {/* Nuevos campos para archivos */}
        <AdminField label="Portada (Imagen)">
          <input className="form-input" type="file" accept="image/*" onChange={e => setPosterFile(e.target.files?.[0] || null)} />
          {form.posterUrl && <p className="text-sm text-muted" style={{ marginTop: '0.5rem' }}>Actual: <a href={form.posterUrl} target="_blank" rel="noreferrer">Ver imagen</a></p>}
        </AdminField>
        <AdminField label="Video (MP4, WebM)">
          <input className="form-input" type="file" accept="video/mp4,video/webm" onChange={e => handleVideoFileChange(e.target.files?.[0] || null)} />
          {form.videoUrl && <p className="text-sm text-muted" style={{ marginTop: '0.5rem' }}>Actual: <a href={form.videoUrl} target="_blank" rel="noreferrer">Ver video</a></p>}
          {videoFile && <p className="text-sm text-muted" style={{ marginTop: '0.5rem' }}>Duración detectada automáticamente.</p>}
        </AdminField>

        <AdminField label="Categorías"><input className="form-input" value={form.categoriesText} onChange={e => handleFormChange('categoriesText', e.target.value)} placeholder="Destacados, Familia" /></AdminField>
        <AdminField label="Géneros"><input className="form-input" value={form.genresText} onChange={e => handleFormChange('genresText', e.target.value)} placeholder="Drama, Aventura" /></AdminField>
        <div className="admin-form-full">{renderCastEditor()}</div>
        {Number(form.contentType) === CONTENT_TYPE_SERIES && (
          <div className="admin-form-full">{renderSeasonEditor()}</div>
        )}
        <div className="admin-form-full"><AdminField label="Descripción"><textarea className="form-input admin-textarea" value={form.description} onChange={e => handleFormChange('description', e.target.value)} rows={5} /></AdminField></div>
        <div className="admin-form-actions">
          <Link className="btn btn-ghost" to="/admin/catalog">Cancelar</Link>
          {mode === 'edit' && contentId && (
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => void handlePromotion({ contentId, title: form.title, description: form.description })}
              disabled={saving || promotingId === contentId || !form.title.trim()}
            >
              {promotingId === contentId ? <Spinner size="sm" /> : null} Enviar promoción
            </button>
          )}
          <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? <Spinner size="sm" /> : null} Guardar</button>
        </div>
      </form>
    )
  }

  function renderSchedule() {
    return (
      <section className="admin-card admin-schedule-layout">
        <form className="admin-schedule-form" onSubmit={handleSchedule}>
          <AdminField label="Título a publicar" required>
            <select className="form-input" value={scheduleContentId} onChange={e => void handleScheduleSelect(e.target.value)} required>
              <option value="">Selecciona un título</option>
              {items.map(item => <option key={item.contentId} value={item.contentId}>{item.title} - {contentTypeLabel(item.contentType)}</option>)}
            </select>
          </AdminField>
          <AdminField label="Fecha exacta de visibilidad" required>
            <input className="form-input" type="datetime-local" value={scheduleDate} onChange={e => setScheduleDate(e.target.value)} required />
          </AdminField>
          <button className="btn btn-primary" type="submit" disabled={saving || loading}>{saving ? <Spinner size="sm" /> : null} Programar estreno</button>
        </form>
        <div className="admin-schedule-preview">
          {selected ? (
            <>
              <div className="admin-preview-poster">{selected.posterUrl ? <img src={selected.posterUrl} alt="" /> : <span>Sin portada</span>}</div>
              <div>
                <p className="admin-kicker">Vista seleccionada</p>
                <h2>{selected.title}</h2>
                <p className="text-muted">{selected.description || 'Sin descripción registrada.'}</p>
                <div className="admin-preview-meta"><StatusBadge status={selected.status} /><span>{formatDateTime(selected.publishedAt)}</span></div>
              </div>
            </>
          ) : <p className="text-muted">Selecciona un título para revisar su estado actual antes de calendarizarlo.</p>}
        </div>
      </section>
    )
  }

  function renderCastEditor() {
    return (
      <section className="admin-nested-editor">
        <div className="admin-editor-header">
          <div><h3>Reparto</h3><p>Agrega actores y el personaje que interpretan.</p></div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={addCastMember}>+ Agregar actor</button>
        </div>
        {form.cast.length === 0 ? <p className="text-muted text-sm">Sin reparto registrado.</p> : form.cast.map((member, index) => (
          <div className="admin-cast-row" key={index}>
            <input className="form-input" value={member.actorName} onChange={e => updateCastMember(index, 'actorName', e.target.value)} placeholder="Actor" />
            <input className="form-input" value={member.characterName ?? ''} onChange={e => updateCastMember(index, 'characterName', e.target.value)} placeholder="Personaje" />
            <input className="form-input" type="number" min="1" value={member.sortOrder ?? index + 1} onChange={e => updateCastMember(index, 'sortOrder', e.target.value)} aria-label="Orden" />
            <button type="button" className="btn btn-danger btn-sm" onClick={() => removeCastMember(index)}>Eliminar</button>
          </div>
        ))}
      </section>
    )
  }

  function renderSeasonEditor() {
    return (
      <section className="admin-nested-editor">
        <div className="admin-editor-header">
          <div><h3>Temporadas y episodios</h3><p>Solo se enviarán cuando el contenido sea serie.</p></div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={addSeason}>+ Agregar temporada</button>
        </div>
        {form.seasons.length === 0 ? <p className="text-muted text-sm">Sin temporadas registradas.</p> : form.seasons.map((season, seasonIndex) => (
          <div className="admin-season-card" key={seasonIndex}>
            <div className="admin-season-row">
              <input className="form-input" type="number" min="1" value={season.seasonNumber} onChange={e => updateSeason(seasonIndex, 'seasonNumber', e.target.value)} aria-label="Número de temporada" />
              <input className="form-input" value={season.title ?? ''} onChange={e => updateSeason(seasonIndex, 'title', e.target.value)} placeholder="Título de temporada" />
              <input className="form-input" type="number" min="1888" value={season.releaseYear ?? ''} onChange={e => updateSeason(seasonIndex, 'releaseYear', e.target.value)} placeholder="Año" />
              <button type="button" className="btn btn-danger btn-sm" onClick={() => removeSeason(seasonIndex)}>Eliminar</button>
            </div>
            <div className="admin-episode-list">
              {(season.episodes ?? []).map((episode, episodeIndex) => (
                <div className="admin-episode-row" key={episodeIndex}>
                  <input className="form-input" type="number" min="1" value={episode.episodeNumber} onChange={e => updateEpisode(seasonIndex, episodeIndex, 'episodeNumber', e.target.value)} aria-label="Número de episodio" />
                  <input className="form-input" value={episode.title} onChange={e => updateEpisode(seasonIndex, episodeIndex, 'title', e.target.value)} placeholder="Título del episodio" />
                  <input className="form-input" type="number" min="1" value={episode.durationMinutes ?? ''} onChange={e => updateEpisode(seasonIndex, episodeIndex, 'durationMinutes', e.target.value)} placeholder="Min" />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeEpisode(seasonIndex, episodeIndex)}>Quitar</button>
                </div>
              ))}
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => addEpisode(seasonIndex)}>+ Agregar episodio</button>
            </div>
          </div>
        ))}
      </section>
    )
  }
}

function AdminField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="form-group"><span className="form-label">{label}{required ? ' *' : ''}</span>{children}</label>
}

function AdminLoading() {
  return <div className="admin-state"><Spinner size="lg" /><p>Cargando panel administrativo...</p></div>
}

function AdminEmpty() {
  return <div className="admin-state"><h2>No hay contenido</h2><p>Crea el primer título administrativo para empezar.</p><Link className="btn btn-primary" to="/admin/catalog/new">Crear contenido</Link></div>
}

function StatusBadge({ status }: { status: unknown }) {
  const normalized = normalizeStatus(status)
  const label = statusLabel(normalized)
  const cls = normalized === CONTENT_STATUS_PUBLISHED ? 'badge-rating' : normalized === CONTENT_STATUS_DRAFT ? 'badge-warning' : normalized === CONTENT_STATUS_ARCHIVED ? 'badge-error' : 'badge-type'
  return <span className={`badge ${cls}`}>{label}</span>
}

function toForm(item: AdminContentItem): FormState {
  return {
    title: item.title ?? '',
    slug: item.slug ?? '',
    description: item.description ?? '',
    contentType: String(item.contentType || CONTENT_TYPE_MOVIE) as '1' | '2',
    releaseYear: item.releaseYear ? String(item.releaseYear) : '',
    durationMinutes: item.durationMinutes ? String(item.durationMinutes) : '',
    ageRating: normalizeAgeRating(item.ageRating),
    posterUrl: item.posterUrl ?? '',
    videoUrl: item.videoUrl ?? '',
    status: String(normalizeStatus(item.status)),
    publishedAt: toDateTimeLocal(item.publishedAt),
    categoriesText: (item.categories ?? []).join(', '),
    genresText: (item.genres ?? []).join(', '),
    cast: (item.cast ?? []).map((member, index) => ({ actorName: member.actorName, characterName: member.characterName, sortOrder: member.sortOrder || index + 1 })),
    seasons: (item.seasons ?? []).map(season => ({
      seasonNumber: season.seasonNumber,
      title: season.title,
      episodes: (season.episodes ?? []).map(ep => ({ episodeNumber: ep.episodeNumber, title: ep.title, durationMinutes: ep.durationMinutes || undefined })),
    })),
  }
}

function toPayload(form: FormState): AdminContentPayload {
  return {
    title: form.title.trim(),
    slug: form.slug.trim() || undefined,
    description: form.description.trim() || undefined,
    contentType: Number(form.contentType) === CONTENT_TYPE_SERIES ? CONTENT_TYPE_SERIES : CONTENT_TYPE_MOVIE,
    releaseYear: form.releaseYear ? Number(form.releaseYear) : undefined,
    durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : undefined,
    ageRating: normalizeAgeRating(form.ageRating),
    posterUrl: form.posterUrl.trim() || undefined,
    videoUrl: form.videoUrl.trim() || undefined,
    status: normalizeStatus(form.status),
    publishedAt: form.publishedAt || undefined,
    categories: parseCsv(form.categoriesText),
    genres: parseCsv(form.genresText),
    cast: form.cast.filter(member => member.actorName.trim()).map((member, index) => ({ ...member, actorName: member.actorName.trim(), characterName: member.characterName?.trim(), sortOrder: member.sortOrder || index + 1 })),
    seasons: Number(form.contentType) === CONTENT_TYPE_SERIES ? form.seasons.map((season, index) => ({
      ...season,
      seasonNumber: season.seasonNumber || index + 1,
      title: season.title?.trim(),
      episodes: (season.episodes ?? []).filter(ep => ep.title.trim()).map((ep, epIndex) => ({ ...ep, episodeNumber: ep.episodeNumber || epIndex + 1, title: ep.title.trim() })),
    })) : [],
  }
}

function parseCsv(value: string): string[] {
  return value.split(',').map(item => item.trim()).filter(Boolean)
}

function normalizeStatus(value: unknown): AdminContentStatus {
  if (typeof value === 'number') return value as AdminContentStatus
  const raw = String(value ?? '').toUpperCase()
  if (raw === 'PUBLISHED' || raw === 'CONTENT_STATUS_PUBLISHED' || raw === '2') return CONTENT_STATUS_PUBLISHED
  if (raw === 'UNAVAILABLE' || raw === 'CONTENT_STATUS_UNAVAILABLE' || raw === '3') return CONTENT_STATUS_UNAVAILABLE
  if (raw === 'ARCHIVED' || raw === 'CONTENT_STATUS_ARCHIVED' || raw === '4') return CONTENT_STATUS_ARCHIVED
  return CONTENT_STATUS_DRAFT
}

function normalizeAgeRating(value: unknown): 'ALL' | 'PG13' | 'R' {
  const normalized = String(value ?? '').trim().toUpperCase().replace('-', '')
  if (normalized === 'R') return 'R'
  if (normalized === 'PG13') return 'PG13'
  return 'ALL'
}

function statusLabel(status: AdminContentStatus): string {
  if (status === CONTENT_STATUS_PUBLISHED) return 'Publicado'
  if (status === CONTENT_STATUS_UNAVAILABLE) return 'No disponible'
  if (status === CONTENT_STATUS_ARCHIVED) return 'Archivado'
  return 'Borrador'
}

function contentTypeLabel(value: unknown): string {
  return Number(value) === CONTENT_TYPE_SERIES ? 'Serie' : 'Película'
}

function toDateTimeLocal(value: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 16)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatDateTime(value: string): string {
  if (!value) return 'Sin fecha'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('es-GT', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
