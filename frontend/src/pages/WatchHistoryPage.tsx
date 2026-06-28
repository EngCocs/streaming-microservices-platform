import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import type { PlaybackItem, ContentDetail } from '../types'
import { getRecentPlayback, deletePlaybackItem } from '../api/playback'
import { getContentDetail } from '../api/catalog'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import Spinner from '../components/ui/Spinner'

interface EnrichedItem {
  playback: PlaybackItem
  detail: ContentDetail | null
}

interface Toast { msg: string; type: 'success' | 'error' }

export default function WatchHistoryPage() {
  const [items, setItems] = useState<EnrichedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({})
  const { activeProfile } = useAuth()

  const showToast = useCallback((msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)

    getRecentPlayback(activeProfile?.id).then(async res => {
      if (controller.signal.aborted) return
      const playbackItems = res.items ?? []
      const details = await Promise.all(
        playbackItems.map(p => getContentDetail(p.contentId).catch(() => null)),
      )
      if (!controller.signal.aborted) {
        setItems(playbackItems.map((p, i) => ({ playback: p, detail: details[i] })))
        setLoading(false)
      }
    }).catch(() => { if (!controller.signal.aborted) setLoading(false) })

    return () => controller.abort()
  }, [activeProfile?.id])

  const handleDelete = async (contentId: string) => {
    setDeletingId(contentId)
    try {
      await deletePlaybackItem(contentId)
      setItems(prev => prev.filter(i => i.playback.contentId !== contentId))
      showToast('Eliminado del historial', 'success')
    } catch { showToast('No se pudo eliminar', 'error') }
    finally { setDeletingId(null) }
  }

  const progressPct = (p: PlaybackItem, d: ContentDetail | null) => {
    if (!d || d.durationMinutes <= 0) return 0
    return Math.min(100, (p.secondStopped / (d.durationMinutes * 60)) * 100)
  }

  const formatDate = (iso: string) => {
    try { return new Date(iso).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric' }) }
    catch { return iso }
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Navbar solid />
      <div className="history-page">
        <div className="history-header">
          <h1 className="history-title">Historial de reproducción</h1>
          <p style={{ color: 'var(--clr-text-muted)', fontSize: 'var(--text-sm)' }}>
            {items.length} título{items.length !== 1 ? 's' : ''} vistos recientemente
          </p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-16)', color: 'var(--clr-accent-light)' }}>
            <Spinner size="lg" />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><HistoryIcon /></div>
            <p className="empty-state-title">Aún no has visto nada</p>
            <p className="empty-state-desc">Cuando empieces a ver contenido, aparecerá aquí</p>
            <Link to="/browse" className="btn btn-primary" style={{ marginTop: 'var(--sp-4)' }}>Explorar catálogo</Link>
          </div>
        ) : (
          <div className="history-list">
            {items.map(({ playback, detail }) => {
              const pct = progressPct(playback, detail)
              const imgError = imgErrors[playback.contentId]
              const posterUrl = detail?.posterUrl
              const title = detail?.title ?? playback.contentId

              return (
                <div key={playback.contentId} className="history-item">
                  <Link to={`/title/${playback.contentId}`} className="history-thumb-link">
                    <div className="history-thumb">
                      {posterUrl && !imgError ? (
                        <img
                          src={posterUrl}
                          alt={title}
                          className="history-thumb-img"
                          onError={() => setImgErrors(prev => ({ ...prev, [playback.contentId]: true }))}
                        />
                      ) : (
                        <div className="history-thumb-fallback">{title.charAt(0).toUpperCase()}</div>
                      )}
                      <div className="history-progress-bar">
                        <div className="history-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </Link>

                  <div className="history-info">
                    <Link to={`/title/${playback.contentId}`} className="history-title-link">
                      <h3 className="history-item-title">{title}</h3>
                    </Link>
                    <div className="history-meta">
                      <span className="text-muted text-sm">
                        {detail?.contentType === 2 && playback.season > 0
                          ? `T${playback.season}:E${playback.episode} · `
                          : ''}
                        {formatTime(playback.secondStopped)}{detail?.durationMinutes ? ` / ${detail.durationMinutes} min` : ''}
                      </span>
                      <span className="history-dot" aria-hidden="true" />
                      <span className="text-muted text-sm">{formatDate(playback.updatedAt)}</span>
                    </div>
                    <div className="history-progress-text">
                      <div className="history-progress-bar-inline">
                        <div style={{ width: `${pct}%`, height: '100%', background: 'var(--clr-accent)', borderRadius: '99px' }} />
                      </div>
                      <span className="text-sm text-muted">{Math.round(pct)}%</span>
                    </div>
                  </div>

                  <div className="history-actions">
                    <Link to={`/title/${playback.contentId}`} className="btn btn-primary btn-sm">
                      Reanudar
                    </Link>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(playback.contentId)}
                      disabled={deletingId === playback.contentId}
                      title="Eliminar del historial"
                    >
                      {deletingId === playback.contentId ? <Spinner size="sm" /> : <TrashIcon />}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <Footer />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function HistoryIcon() {
  return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
}
function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  const minutes = Math.floor(safeSeconds / 60)
  const remainingSeconds = safeSeconds % 60
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}
function TrashIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
}
