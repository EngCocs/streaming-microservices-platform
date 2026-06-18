import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { getResume, saveProgress } from '../api/playback'
import { getContentDetail } from '../api/catalog'
import { useAuth } from '../context/AuthContext'
import type { ContentDetail } from '../types'
import Spinner from '../components/ui/Spinner'

const SAVE_INTERVAL_MS = 15_000

export default function WatchPage() {
  const { contentId } = useParams<{ contentId: string }>()
  const navigate = useNavigate()
  const { activeProfile } = useAuth()

  const [detail, setDetail] = useState<ContentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [currentMinute, setCurrentMinute] = useState(0)
  const [season, setSeason] = useState(0)
  const [episode, setEpisode] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [saved, setSaved] = useState(false)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const minuteRef = useRef(0)
  const playingRef = useRef(false)
  const secondsPlayedRef = useRef(0)

  // Keep refs in sync so the interval closure always reads the latest value
  useEffect(() => { minuteRef.current = currentMinute }, [currentMinute])
  useEffect(() => { playingRef.current = isPlaying }, [isPlaying])

  // ── Track real-time playback seconds ─────────────────────────────────────────
  useEffect(() => {
    let secInterval: ReturnType<typeof setInterval> | null = null
    if (isPlaying) {
      secInterval = setInterval(() => {
        if (playingRef.current) {
          secondsPlayedRef.current += 1
        }
      }, 1000)
    }
    return () => { if (secInterval) clearInterval(secInterval) }
  }, [isPlaying])

  // ── Load detail + resume point ──────────────────────────────────────────────
  useEffect(() => {
    if (!contentId) return
    setLoading(true)
    setError(null)

    Promise.all([
      getContentDetail(contentId),
      getResume(contentId).catch(() => null),
    ]).then(([det, resume]) => {
      setDetail(det)
      if (resume && resume.minuteStopped > 0) {
        setCurrentMinute(resume.minuteStopped)
        minuteRef.current = resume.minuteStopped
        if (resume.season) setSeason(resume.season)
        if (resume.episode) setEpisode(resume.episode)
      }
      setLoading(false)
    }).catch(() => {
      setError('No se pudo cargar el contenido.')
      setLoading(false)
    })
  }, [contentId])

  // ── Auto-save progress every 15 s while playing ─────────────────────────────
  const persist = useCallback(async () => {
    if (!contentId || !activeProfile) return
    
    // If the video has been played for at least 10 seconds (real-time) in this session,
    // ensure we save at least 1 minute to reflect in continue watching / history.
    let minToSave = minuteRef.current
    if (minToSave === 0 && secondsPlayedRef.current >= 10) {
      minToSave = 1
    }

    await saveProgress({
      contentId,
      contentType: detail?.contentType === 2 ? 'series' : 'movie',
      minuteStopped: minToSave,
      season: season || undefined,
      episode: episode || undefined,
      profileId: activeProfile.id,
    }).catch(() => {/* silent */})
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }, [contentId, detail, season, episode, activeProfile])

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        if (playingRef.current) {
          const nextMinute = minuteRef.current + 1
          minuteRef.current = nextMinute
          setCurrentMinute(nextMinute)
          persist()
        }
      }, SAVE_INTERVAL_MS)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isPlaying, persist])

  // Save on unmount
  useEffect(() => () => { persist() }, [persist])

  if (loading) {
    return (
      <div style={styles.centered}>
        <Spinner size="lg" />
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div style={styles.centered}>
        <p style={{ color: 'var(--clr-text-muted)' }}>{error ?? 'Contenido no encontrado.'}</p>
        <Link to="/browse" className="btn btn-primary" style={{ marginTop: '1rem' }}>Volver</Link>
      </div>
    )
  }

  const isSeries = detail.contentType === 2
  const totalMinutes = detail.durationMinutes || 90
  const progress = Math.min(100, (currentMinute / totalMinutes) * 100)

  return (
    <div style={styles.page}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <button style={styles.backBtn} onClick={() => { persist(); navigate(-1) }}>
          ← Volver
        </button>
        <span style={styles.titleLabel}>{detail.title}</span>
        {isSeries && (
          <span style={styles.episodeLabel}>T{season || 1}:E{episode || 1}</span>
        )}
        {saved && <span style={styles.savedBadge}>✓ Guardado</span>}
      </div>

      {/* Player area */}
      <div style={styles.playerWrap}>
        <div style={styles.playerMock}>
          {isPlaying ? (
            <div style={styles.playingOverlay}>
              <div style={styles.playingDot} />
              <span style={{ color: '#fff', fontSize: '0.9rem' }}>Reproduciendo…</span>
            </div>
          ) : (
            <div style={styles.pausedOverlay}>
              <PlayIcon />
            </div>
          )}

          {detail.posterUrl && !isPlaying && (
            <img
              src={detail.posterUrl}
              alt={detail.title}
              style={styles.poster}
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          )}
        </div>

        {/* Controls */}
        <div style={styles.controls}>
          <div style={styles.progressWrap}>
            <span style={styles.timeLabel}>{currentMinute} min</span>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${progress}%` }} />
              {/* Draggable scrubber (simulated) */}
              <input
                type="range"
                min={0}
                max={totalMinutes}
                value={currentMinute}
                onChange={e => {
                  const val = Number(e.target.value)
                  setCurrentMinute(val)
                  minuteRef.current = val
                }}
                style={styles.scrubber}
                aria-label="Progreso de reproducción"
              />
            </div>
            <span style={styles.timeLabel}>{totalMinutes} min</span>
          </div>

          <div style={styles.controlButtons}>
            <button
              id="watch-play-pause"
              className="btn btn-primary"
              style={{ minWidth: '7rem' }}
              onClick={() => setIsPlaying(p => !p)}
            >
              {isPlaying ? '⏸ Pausar' : '▶ Reproducir'}
            </button>

            {isSeries && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <label style={{ color: 'var(--clr-text-muted)', fontSize: '0.8rem' }}>T</label>
                <input
                  type="number"
                  min={1}
                  value={season || 1}
                  onChange={e => setSeason(Number(e.target.value))}
                  style={styles.numInput}
                  aria-label="Temporada"
                />
                <label style={{ color: 'var(--clr-text-muted)', fontSize: '0.8rem' }}>E</label>
                <input
                  type="number"
                  min={1}
                  value={episode || 1}
                  onChange={e => setEpisode(Number(e.target.value))}
                  style={styles.numInput}
                  aria-label="Episodio"
                />
              </div>
            )}

            <button
              id="watch-save-progress"
              className="btn btn-ghost"
              onClick={persist}
            >
              Guardar progreso
            </button>
          </div>
        </div>
      </div>

      {/* Info panel */}
      <div style={styles.infoPanel}>
        <h1 style={styles.infoTitle}>{detail.title}</h1>
        <p style={styles.infoDesc}>{detail.description}</p>
      </div>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg width="64" height="64" viewBox="0 0 24 24" fill="rgba(255,255,255,0.8)">
      <circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.5)" />
      <polygon points="10,8 18,12 10,16" fill="white" />
    </svg>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100dvh',
    background: '#000',
    display: 'flex',
    flexDirection: 'column',
  },
  centered: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100dvh',
    gap: '1rem',
    background: '#000',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.75rem 1.5rem',
    background: 'rgba(0,0,0,0.8)',
    position: 'sticky',
    top: 0,
    zIndex: 10,
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: 'rgba(255,255,255,0.7)',
    cursor: 'pointer',
    fontSize: '0.9rem',
    padding: '0.25rem 0.5rem',
  },
  titleLabel: {
    color: '#fff',
    fontWeight: 600,
    fontSize: '1rem',
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  episodeLabel: {
    color: 'var(--clr-accent-light, #e50914)',
    fontSize: '0.8rem',
    fontWeight: 700,
    letterSpacing: '0.05em',
  },
  savedBadge: {
    color: '#4caf50',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  playerWrap: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '1.5rem',
    gap: '1rem',
  },
  playerMock: {
    width: '100%',
    maxWidth: '900px',
    aspectRatio: '16/9',
    background: '#111',
    borderRadius: '8px',
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  poster: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: 0.4,
  },
  pausedOverlay: {
    position: 'relative',
    zIndex: 2,
    cursor: 'pointer',
  },
  playingOverlay: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    position: 'relative',
    zIndex: 2,
  },
  playingDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    background: '#e50914',
    animation: 'pulse 1s infinite',
  },
  controls: {
    width: '100%',
    maxWidth: '900px',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  progressWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  progressBar: {
    flex: 1,
    height: '6px',
    background: 'rgba(255,255,255,0.15)',
    borderRadius: '99px',
    position: 'relative',
    overflow: 'visible',
  },
  progressFill: {
    height: '100%',
    background: '#e50914',
    borderRadius: '99px',
    pointerEvents: 'none',
  },
  scrubber: {
    position: 'absolute',
    inset: '-6px 0',
    width: '100%',
    opacity: 0,
    cursor: 'pointer',
    height: '20px',
  },
  timeLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: '0.75rem',
    minWidth: '3rem',
    textAlign: 'center',
  },
  controlButtons: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
  },
  numInput: {
    width: '3.5rem',
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '4px',
    color: '#fff',
    padding: '0.25rem 0.5rem',
    textAlign: 'center',
    fontSize: '0.85rem',
  },
  infoPanel: {
    padding: '1.5rem',
    maxWidth: '900px',
    margin: '0 auto',
    width: '100%',
  },
  infoTitle: {
    color: '#fff',
    fontSize: '1.25rem',
    fontWeight: 700,
    margin: '0 0 0.5rem',
  },
  infoDesc: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: '0.9rem',
    lineHeight: 1.6,
    margin: 0,
  },
}
