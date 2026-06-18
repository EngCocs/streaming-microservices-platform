import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import type { ContentDetail } from '../types'
import { CONTENT_TYPE_SERIES, RATING_TYPE_STARS, RATING_TYPE_THUMB } from '../types'
import type { Recommendation } from '../api/catalog'
import { getContentDetail, getRecommendation, rateContent } from '../api/catalog'
import { saveProgress, getResume } from '../api/playback'
import Navbar from '../components/layout/Navbar'
import Badge from '../components/ui/Badge'
import StarRating from '../components/ui/StarRating'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'

interface Toast { msg: string; type: 'success' | 'error' }

export default function TitleDetailPage() {
  const { contentId } = useParams<{ contentId: string }>()
  const [content, setContent] = useState<ContentDetail | null>(null)
  const [recPct, setRecPct] = useState<number>(0)
  const [recStats, setRecStats] = useState<Recommendation | null>(null)
  const [loading, setLoading] = useState(true)
  const [imgError, setImgError] = useState(false)
  const [posterError, setPosterError] = useState(false)
  const [ratingMode, setRatingMode] = useState<'stars' | 'thumb'>('thumb')
  const [ratingValue, setRatingValue] = useState<number | undefined>(undefined)
  const [submittingRating, setSubmittingRating] = useState(false)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [resumePoint, setResumePoint] = useState<number>(0)
  const [playerStartMinute, setPlayerStartMinute] = useState<number>(0)
  const [savingClose, setSavingClose] = useState(false)
  const modalElapsedSecondsRef = useRef(0)
  const modalIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const { isAuthenticated, activeProfile } = useAuth()
  const playbackUrl = content?.videoUrl || content?.trailerUrl || ''
  const youtubeEmbedUrl = getYoutubeEmbedUrl(playbackUrl)

  useEffect(() => {
    if (!contentId) return
    const controller = new AbortController()
    setLoading(true)
    setImgError(false)
    setPosterError(false)

    Promise.all([
      getContentDetail(contentId),
      getRecommendation(contentId).catch(() => ({ contentId, recommendationPercentage: 0, totalRatings: 0, positiveRatings: 0 })),
      getResume(contentId).catch(() => null),
    ]).then(([detail, rec, resume]) => {
      if (controller.signal.aborted) return
      const pct = rec.recommendationPercentage ?? detail.recommendationPercentage ?? 0
      setContent({
        ...detail,
        categories: detail.categories ?? [],
        genres: detail.genres ?? [],
        cast: detail.cast ?? [],
        seasons: detail.seasons ?? [],
        recommendationPercentage: pct,
      })
      setRecPct(pct)
      setRecStats(rec)
      if (resume && resume.minuteStopped > 0) {
        setResumePoint(resume.minuteStopped)
      }
      setLoading(false)
    }).catch(() => { if (!controller.signal.aborted) setLoading(false) })

    return () => controller.abort()
  }, [contentId])

  const showToast = useCallback((msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleRate = async (ratingType: typeof RATING_TYPE_STARS | typeof RATING_TYPE_THUMB, value: number) => {
    if (!contentId || !isAuthenticated) return
    if (!activeProfile?.id) {
      showToast('Selecciona un perfil para calificar', 'error')
      return
    }
    setRatingValue(value)
    setSubmittingRating(true)
    try {
      const payload = ratingType === RATING_TYPE_STARS
        ? { ratingType, stars: value, profileId: activeProfile.id }
        : { ratingType, recommended: value === 1, profileId: activeProfile.id }

      const response = await rateContent(contentId, payload)
      showToast('¡Calificación guardada!', 'success')
      const rec = response.recommendation ?? await getRecommendation(contentId).catch(() => null)
      if (rec) {
        const pct = rec.recommendationPercentage ?? 0
        setRecPct(pct)
        setRecStats(rec)
        setContent(prev => prev ? { ...prev, recommendationPercentage: pct } : prev)
      }
    } catch {
      showToast('No se pudo guardar la calificación', 'error')
    } finally {
      setSubmittingRating(false)
    }
  }

  useEffect(() => {
    if (playerOpen) {
      modalElapsedSecondsRef.current = 0
      modalIntervalRef.current = setInterval(() => {
        modalElapsedSecondsRef.current += 1
      }, 1000)
    } else {
      if (modalIntervalRef.current) {
        clearInterval(modalIntervalRef.current)
        modalIntervalRef.current = null
      }
    }
    return () => {
      if (modalIntervalRef.current) {
        clearInterval(modalIntervalRef.current)
        modalIntervalRef.current = null
      }
    }
  }, [playerOpen])

  const handleClosePlayer = useCallback(async () => {
    if (modalIntervalRef.current) {
      clearInterval(modalIntervalRef.current)
      modalIntervalRef.current = null
    }

    const minutesWatched = Math.floor(modalElapsedSecondsRef.current / 60)
    const minuteToSave = playerStartMinute + minutesWatched
    modalElapsedSecondsRef.current = 0

    if (content && isAuthenticated && activeProfile && minuteToSave > 0) {
      const profileId = Number(activeProfile.id)
      if (Number.isInteger(profileId) && profileId > 0) {
        setSavingClose(true)
        try {
          await saveProgress({
            contentId: content.contentId,
            contentType: content.contentType === CONTENT_TYPE_SERIES ? 'series' : 'movie',
            minuteStopped: minuteToSave,
            season: content.contentType === CONTENT_TYPE_SERIES ? 1 : undefined,
            episode: content.contentType === CONTENT_TYPE_SERIES ? 1 : undefined,
            profileId,
          })
          setResumePoint(minuteToSave)
        } catch {
          // ignore
        } finally {
          setSavingClose(false)
        }
      }
    }

    setPlayerOpen(false)
  }, [content, isAuthenticated, activeProfile, playerStartMinute])

  const handleResume = () => {
    setPlayerStartMinute(resumePoint)
    setPlayerOpen(true)
  }

  const handlePlayFromBeginning = async () => {
    setPlayerStartMinute(0)
    setPlayerOpen(true)

    if (!content || !isAuthenticated || !activeProfile) return

    const profileId = Number(activeProfile.id)
    if (!Number.isInteger(profileId) || profileId <= 0) return

    try {
      await saveProgress({
        contentId: content.contentId,
        contentType: content.contentType === CONTENT_TYPE_SERIES ? 'series' : 'movie',
        minuteStopped: 0,
        season: content.contentType === CONTENT_TYPE_SERIES ? 1 : undefined,
        episode: content.contentType === CONTENT_TYPE_SERIES ? 1 : undefined,
        profileId,
      })
      setResumePoint(0)
    } catch {
      // ignore — not critical
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--clr-accent-light)' }}>
        <Navbar solid />
        <Spinner size="lg" />
      </div>
    )
  }

  if (!content) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 'var(--sp-4)', paddingTop: 'var(--nav-height)' }}>
        <Navbar solid />
        <p style={{ color: 'var(--clr-white)', fontSize: 'var(--text-xl)' }}>Contenido no encontrado</p>
        <Link to="/browse" className="btn btn-primary">Volver al inicio</Link>
      </div>
    )
  }

  const letter = content.title.charAt(0).toUpperCase()

  return (
    <div className="title-page">
      <Navbar />

      {/* Backdrop */}
      <div className="title-backdrop">
        {content.posterUrl && !imgError ? (
          <img src={content.posterUrl} alt="" className="title-backdrop-img" onError={() => setImgError(true)} aria-hidden="true" />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, var(--clr-accent) 0%, #0a0a1a 70%)' }} />
        )}
        <div className="title-backdrop-gradient" />
      </div>

      {/* Main content */}
      <div className="title-content">
        {/* Poster */}
        <div className="title-poster-wrap">
          {content.posterUrl && !posterError ? (
            <img src={content.posterUrl} alt={content.title} className="title-poster" onError={() => setPosterError(true)} />
          ) : (
            <div className="title-poster-fallback">{letter}</div>
          )}
        </div>

        {/* Info */}
        <div className="title-info">
          <h1 className="title-name">{content.title}</h1>

          <div className="title-meta">
            <span>{content.releaseYear}</span>
            {content.ageRating && <span className="badge badge-age">{content.ageRating}</span>}
            {content.contentType === CONTENT_TYPE_SERIES ? (
              <span>{content.seasons?.length ?? 0} temporada{(content.seasons?.length ?? 0) !== 1 ? 's' : ''}</span>
            ) : (
              <span>{content.durationMinutes} min</span>
            )}
          </div>

          <div className="title-badges">
            <Badge label={content.contentType === CONTENT_TYPE_SERIES ? 'Serie' : 'Película'} variant="type" />
            {(content.categories ?? []).map(c => <Badge key={c} label={c} variant="category" />)}
            {(content.genres ?? []).map(g => <Badge key={g} label={g} variant="genre" />)}
          </div>

          <p className="title-description">{content.description}</p>

          {/* Recommendation bar */}
          <div className="rec-bar-wrap">
            <div className="rec-bar-label">
              <span>Recomendación del público</span>
              <span className="rec-bar-value" style={{ color: recPct >= 75 ? 'var(--clr-success)' : recPct >= 50 ? 'var(--clr-warning)' : 'var(--clr-error)' }}>
                {Math.round(recPct)}%
              </span>
            </div>
            <div className="rec-bar-track">
              <div className="rec-bar-fill" style={{ width: `${recPct}%` }} />
            </div>
            <p className="rec-bar-subtext">
              {recStats && recStats.totalRatings > 0
                ? `${recStats.positiveRatings} de ${recStats.totalRatings} calificaciones recomiendan este contenido`
                : 'Sin calificaciones de la comunidad todavía'}
            </p>
          </div>

          {/* Actions */}
          <div className="title-actions">
            {playbackUrl && resumePoint > 0 ? (
              <>
                <button type="button" className="btn btn-primary btn-lg" onClick={handleResume}>
                  <PlayIcon /> Reanudar desde min {resumePoint}
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={handlePlayFromBeginning}>
                  <RestartIcon /> Empezar desde el inicio
                </button>
              </>
            ) : playbackUrl ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={handlePlayFromBeginning}>
                <PlayIcon /> Reproducir
              </button>
            ) : null}
            <Link to="/browse" className="btn btn-secondary btn-lg">
              <BackIcon /> Volver
            </Link>
          </div>

          {/* Rating */}
          <div className="rating-section">
            <p className="rating-section-title">Califica este contenido</p>
            <p className="rating-section-note">
              Usa estrellas del 1 al 5 o recomienda con pulgar arriba/abajo. El porcentaje global se actualiza con las calificaciones de la comunidad.
            </p>
            {isAuthenticated ? (
              <>
                <div style={{ display: 'flex', gap: 'var(--sp-2)', marginBottom: 'var(--sp-4)' }}>
                  <button className={`btn btn-sm ${ratingMode === 'thumb' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setRatingMode('thumb')}>
                    Recomendar
                  </button>
                  <button className={`btn btn-sm ${ratingMode === 'stars' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setRatingMode('stars')}>
                    Estrellas
                  </button>
                </div>
                <div style={{ opacity: submittingRating ? 0.5 : 1, pointerEvents: submittingRating ? 'none' : undefined }}>
                  <StarRating mode={ratingMode} value={ratingValue} onChange={handleRate} />
                </div>
              </>
            ) : (
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>
                <Link to="/login" style={{ color: 'var(--clr-accent-light)', fontWeight: 500 }}>Inicia sesión</Link> para calificar este contenido
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Cast */}
      {content.cast?.length > 0 && (
        <div className="cast-section">
          <h2 className="section-h">Reparto</h2>
          <div className="cast-grid">
            {content.cast.slice(0, 12).map(member => (
              <div key={member.actorId} className="cast-card">
                <div className="cast-avatar">{member.actorName.charAt(0)}</div>
                <p className="cast-name">{member.actorName}</p>
                <p className="cast-character">{member.characterName}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Seasons & Episodes */}
      {content.contentType === CONTENT_TYPE_SERIES && content.seasons?.length > 0 && (
        <div className="seasons-section">
          <h2 className="section-h">Temporadas y episodios</h2>
          {content.seasons.map(season => (
            <details key={season.seasonId} className="season-details">
              <summary className="season-summary">
                <span>Temporada {season.seasonNumber}{season.title ? ` — ${season.title}` : ''}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                  <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>{season.episodes?.length ?? 0} episodios</span>
                  <span className="season-arrow"><ChevronIcon /></span>
                </span>
              </summary>
              <div className="episode-list">
                {(season.episodes ?? []).map(ep => (
                  <div key={ep.episodeId} className="episode-item">
                    <span className="episode-num">{ep.episodeNumber}</span>
                    <div className="episode-info">
                      <p className="episode-title">{ep.title}</p>
                      {ep.durationMinutes > 0 && <p className="episode-duration">{ep.durationMinutes} min</p>}
                      {ep.description && <p className="episode-desc">{ep.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.type === 'success' ? <CheckIcon /> : <AlertIcon />}
          {toast.msg}
        </div>
      )}

      <Modal open={playerOpen} onClose={handleClosePlayer} title={content.title}>
        <div className="video-player-wrap">
          {youtubeEmbedUrl ? (
            <iframe
              className="video-player"
              src={getYoutubeEmbedUrl(playbackUrl, playerStartMinute * 60)!}
              title={content.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <video className="video-player" src={playbackUrl} controls autoPlay playsInline />
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--sp-3)' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleClosePlayer}
            disabled={savingClose}
          >
            {savingClose ? 'Guardando...' : <><SaveIcon /> Cerrar y guardar progreso</>}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function getYoutubeEmbedUrl(url?: string, startSeconds = 0) {
  if (!url) return null

  try {
    const parsed = new URL(url)
    const isYoutube = parsed.hostname === 'www.youtube.com' || parsed.hostname === 'youtube.com'
    const isShortYoutube = parsed.hostname === 'youtu.be'
    const videoId = isShortYoutube ? parsed.pathname.slice(1) : parsed.searchParams.get('v')

    if ((!isYoutube && !isShortYoutube) || !videoId) return null

    const start = startSeconds > 0 ? `&start=${Math.floor(startSeconds)}` : ''
    return `https://www.youtube.com/embed/${videoId}?autoplay=1${start}`
  } catch {
    return null
  }
}

function PlayIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21" /></svg> }
function BackIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg> }
function RestartIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 .49-4.5" /></svg> }
function SaveIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '6px' }}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg> }
function ChevronIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg> }
function CheckIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg> }
function AlertIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg> }
