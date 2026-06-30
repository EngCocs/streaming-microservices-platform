import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom'
import { getResume, saveProgress } from '../api/playback'
import { getContentDetail } from '../api/catalog'
import { useAuth } from '../context/AuthContext'
import type { ContentDetail } from '../types'
import Spinner from '../components/ui/Spinner'
import Modal from '../components/ui/Modal'
import WatchPartyPanel from '../components/ui/WatchPartyPanel'
import { useWatchPartyParticipants } from '../hooks/useWatchPartyParticipants'
import { useWatchPartyChat } from '../hooks/useWatchPartyChat'
import { getCurrentSubscription } from '../api/subscriptions'
import { useVideoDownload } from '../hooks/useVideoDownload'

const SAVE_INTERVAL_MS = 10_000
const WATCH_PARTY_TOKEN_KEY = 'qtv_access_token'

type WatchPartyStatus = 'idle' | 'connecting' | 'connected' | 'error'

export default function WatchPage() {
  const { contentId } = useParams<{ contentId: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { activeProfile, account } = useAuth()

  // ── Watch Party — participantes ───────────────────────────────────────────
  const { participants, handleRoomMessage, resetParticipants } = useWatchPartyParticipants()

  // ── Watch Party — chat ────────────────────────────────────────────────────
  const { messages: chatMessages, handleChatMessage, clearMessages } = useWatchPartyChat()

  const [detail, setDetail] = useState<ContentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [currentMinute, setCurrentMinute] = useState(0)
  const [currentSecond, setCurrentSecond] = useState(0)
  const [durationSeconds, setDurationSeconds] = useState(0)
  const [season, setSeason] = useState(0)
  const [episode, setEpisode] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pinModalOpen, setPinModalOpen] = useState(false)
  const [pinValue, setPinValue] = useState('')
  const [pinError, setPinError] = useState<string | null>(null)
  const [pinSubmitting, setPinSubmitting] = useState(false)
  const [pendingPlay, setPendingPlay] = useState(false)
  const [watchPartyStatus, setWatchPartyStatus] = useState<WatchPartyStatus>('idle')
  const [watchPartyRoomId, setWatchPartyRoomId] = useState('')
  const [watchPartyJoinCode, setWatchPartyJoinCode] = useState('')
  const [watchPartyMessage, setWatchPartyMessage] = useState<string | null>(null)
  const [downloadMessage, setDownloadMessage] = useState<string | null>(null)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)

  // Sincronizar el volumen con el elemento de video cuando cambie el estado
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume
      videoRef.current.muted = isMuted
    }
  }, [volume, isMuted])

  const isGuestInRoom = Boolean(
    watchPartyRoomId &&
    !participants.find(p => p.userId === String(account?.id ?? ''))?.isCreator
  )

  // ── Offline Video Download states & hook ──────────────────────────────────
  const [isPremium, setIsPremium] = useState<boolean>(false)
  const [isOfflineAvailable, setIsOfflineAvailable] = useState<boolean>(false)
  const {
    downloadVideo,
    downloadProgress,
    isDownloading,
    downloadError,
    deleteDownloadedVideo,
    checkIfDownloaded,
  } = useVideoDownload()

  // 1. Verify user subscription plan
  useEffect(() => {
    getCurrentSubscription()
      .then((res) => {
        setIsPremium(res.hasSubscription && res.subscription.plan.name.toUpperCase() === 'PREMIUM')
      })
      .catch((err) => {
        console.error('Error fetching subscription in WatchPage:', err)
        setIsPremium(false)
      })
  }, [])

  // 2. Check if this content is already downloaded locally
  useEffect(() => {
    if (contentId) {
      checkIfDownloaded(contentId).then(setIsOfflineAvailable)
    }
  }, [contentId, checkIfDownloaded])

  // 3. React to download progress changes
  useEffect(() => {
    if (isDownloading) {
      setDownloadMessage(`Descargando de forma segura... ${downloadProgress}%`)
    } else if (downloadProgress === 100) {
      setIsOfflineAvailable(true)
      setDownloadMessage('¡Descarga completada y cifrada en IndexedDB! (Listo para modo offline)')
      setTimeout(() => setDownloadMessage(null), 4000)
    }
  }, [isDownloading, downloadProgress])

  // 4. React to download errors
  useEffect(() => {
    if (downloadError) {
      setDownloadMessage(`Error en la descarga: ${downloadError}`)
      setTimeout(() => setDownloadMessage(null), 4000)
    }
  }, [downloadError])

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const watchPartySocketRef = useRef<WebSocket | null>(null)
  const applyingRemotePlaybackRef = useRef(false)
  const minuteRef = useRef(0)
  const secondRef = useRef(0)
  const playingRef = useRef(false)
  const secondsPlayedRef = useRef(0)
  const parentalPinRef = useRef<string | undefined>(undefined)
  const autoStartRef = useRef(false)
  const autoJoinRoomRef = useRef('')

  const catalogDurationMinutes = Number(detail?.durationMinutes ?? 0)
  const catalogDurationSeconds = Number.isFinite(catalogDurationMinutes) && catalogDurationMinutes > 0
    ? catalogDurationMinutes * 60
    : 0
  const knownTotalSeconds = durationSeconds > 0 ? durationSeconds : catalogDurationSeconds
  const totalSeconds = knownTotalSeconds || Math.max(60, Math.ceil(currentSecond) + 60, Math.ceil(secondRef.current) + 60)
  const hasKnownDuration = knownTotalSeconds > 0

  // Keep refs in sync so the interval closure always reads the latest value
  useEffect(() => { minuteRef.current = currentMinute }, [currentMinute])
  useEffect(() => { secondRef.current = currentSecond }, [currentSecond])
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
    parentalPinRef.current = undefined
    setPinValue('')
    setPinError(null)
    setDurationSeconds(0)
    setHasEnded(false)
    setLoading(true)
    setError(null)

    Promise.all([
      getContentDetail(contentId),
      getResume(contentId).catch(() => null),
    ]).then(([det, resume]) => {
      setDetail(det)
      if (det.contentType === 2) {
        setSeason(resume?.season || 1)
        setEpisode(resume?.episode || 1)
      }
      if (searchParams.get('start') === '0') {
        setCurrentMinute(0)
        setCurrentSecond(0)
        minuteRef.current = 0
        secondRef.current = 0
      } else if (resume && (resume.secondStopped > 0 || resume.minuteStopped > 0)) {
        const resumeSecond = resume.secondStopped || resume.minuteStopped * 60
        const resumeMinute = Math.floor(resumeSecond / 60)
        setCurrentMinute(resumeMinute)
        setCurrentSecond(resumeSecond)
        minuteRef.current = resumeMinute
        secondRef.current = resumeSecond
        if (resume.season) setSeason(resume.season)
        if (resume.episode) setEpisode(resume.episode)
      }
      setLoading(false)
    }).catch(() => {
      setError('No se pudo cargar el contenido.')
      setLoading(false)
    })
  }, [contentId, searchParams])

  // ── Auto-save progress every 15 s while playing ─────────────────────────────
  const persist = useCallback(async (parentalPin?: string): Promise<boolean> => {
    if (!contentId || !activeProfile) return true
    
    // If the video has been played for at least 10 seconds (real-time) in this session,
    // ensure we save at least 1 minute to reflect in continue watching / history.
    let minToSave = Math.floor(secondRef.current / 60)
    if (minToSave === 0 && secondsPlayedRef.current >= 10) {
      minToSave = 1
    }

    try {
      await saveProgress({
        contentId,
        contentType: detail?.contentType === 2 ? 'series' : 'movie',
        minuteStopped: minToSave,
        secondStopped: Math.floor(secondRef.current),
        season: season || undefined,
        episode: episode || undefined,
        profileId: activeProfile.id,
        parentalPin: parentalPin ?? parentalPinRef.current,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (message.toLowerCase().includes('parental') || message.toLowerCase().includes('pin')) {
        setPinError(message.includes('Invalid') || message.includes('incorrect') ? 'El PIN no coincide. Inténtalo de nuevo.' : null)
        setPinModalOpen(true)
        return false
      }
      return true
    }
  }, [contentId, detail, season, episode, activeProfile])

  const sendWatchPartyEvent = useCallback((payload: Record<string, unknown>) => {
    const socket = watchPartySocketRef.current
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setWatchPartyMessage('Conecta Watch Party antes de enviar eventos.')
      return false
    }
    socket.send(JSON.stringify(payload))
    return true
  }, [])

  const seekTo = useCallback((second: number) => {
    // Si somos invitado y no es un evento de red, bloquear el seek
    if (isGuestInRoom && !applyingRemotePlaybackRef.current) {
      return
    }

    const nextSecond = Math.min(totalSeconds, Math.max(0, second))
    if (videoRef.current) videoRef.current.currentTime = nextSecond
    secondRef.current = nextSecond
    setCurrentSecond(nextSecond)
    const minute = Math.floor(nextSecond / 60)
    minuteRef.current = minute
    setCurrentMinute(minute)
    if (nextSecond < totalSeconds) setHasEnded(false)

    // Si somos el creador y no viene de red, enviar evento para sincronizar a todos (incluyendo botones +10/-10 y teclas)
    if (!applyingRemotePlaybackRef.current && watchPartyRoomId) {
      const isCreator = participants.find(p => p.userId === String(account?.id ?? ''))?.isCreator
      if (isCreator) {
        sendWatchPartyEvent({ event: 'playback:seek', roomId: watchPartyRoomId, positionSeconds: nextSecond, timestamp: Date.now() })
      }
    }
  }, [totalSeconds, watchPartyRoomId, participants, account, sendWatchPartyEvent, isGuestInRoom])

  const seekBy = useCallback((delta: number) => {
    seekTo(secondRef.current + delta)
  }, [seekTo])

  const handleRemotePlayback = useCallback(async (message: any) => {
    applyingRemotePlaybackRef.current = true
    const position = Number(message.positionSeconds ?? 0)
    seekTo(position)

    if (message.event === 'playback:play') {
      setHasEnded(false)
      setIsPlaying(true)
      await videoRef.current?.play().catch(() => undefined)
    } else if (message.event === 'playback:pause') {
      videoRef.current?.pause()
      setIsPlaying(false)
    } else if (message.event === 'playback:seek') {
      setCurrentSecond(position)
    }

    window.setTimeout(() => { applyingRemotePlaybackRef.current = false }, 100)
  }, [seekTo])

  const connectWatchParty = useCallback(() => {
    const token = localStorage.getItem(WATCH_PARTY_TOKEN_KEY)
    if (!token) {
      setWatchPartyStatus('error')
      setWatchPartyMessage('Inicia sesión para usar Watch Party.')
      return null
    }

    const existing = watchPartySocketRef.current
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return existing
    }

    setWatchPartyStatus('connecting')
    setWatchPartyMessage('Conectando Watch Party...')
    const pId = activeProfile?.id ? String(activeProfile.id) : ''
    const pName = activeProfile?.name || ''
    const socket = new WebSocket(
      `${watchPartyUrl()}?token=${encodeURIComponent(token)}&profileId=${encodeURIComponent(pId)}&profileName=${encodeURIComponent(pName)}`
    )
    console.info('[WatchParty] connecting', { url: socket.url.replace(/token=[^&]+/, 'token=<redacted>'), profileId: pId, profileName: pName })
    watchPartySocketRef.current = socket

    socket.onopen = () => {
      console.info('[WatchParty] socket open')
      setWatchPartyStatus('connected')
      setWatchPartyMessage('Watch Party conectado.')
    }
    socket.onerror = event => {
      console.error('[WatchParty] socket error', event)
      setWatchPartyStatus('error')
      setWatchPartyMessage('No se pudo conectar Watch Party.')
    }
    socket.onclose = event => {
      console.warn('[WatchParty] socket close', {
        code: event.code,
        reason: event.reason || 'none',
        wasClean: event.wasClean,
        roomId: watchPartyRoomId,
      })
      if (watchPartySocketRef.current === socket) watchPartySocketRef.current = null
      setWatchPartyStatus('idle')
    }
    socket.onmessage = event => {
      let message: any
      try {
        message = JSON.parse(event.data)
      } catch (err) {
        console.error('[WatchParty] invalid server message', event.data, err)
        return
      }
      console.debug('[WatchParty] message', message)

      // ── Eventos de sala: delegamos al hook de participantes ──────────────
      if (
        message.event === 'room:created' ||
        message.event === 'room:joined' ||
        message.event === 'room:left'
      ) {
        handleRoomMessage(message)
      }

      if (message.event === 'room:created') {
        setWatchPartyRoomId(String(message.roomId ?? ''))
        setWatchPartyMessage(`Sala creada: ${message.roomId}`)
        return
      }
      if (message.event === 'room:joined') {
        if (message.roomId) setWatchPartyRoomId(String(message.roomId))
        setWatchPartyMessage(message.roomId ? `Unido a sala ${message.roomId}` : 'Conectado al servidor Watch Party.')
        return
      }
      if (message.event === 'room:left') {
        if (message.closed) {
          setWatchPartyRoomId('')
          resetParticipants()
          clearMessages()
          setWatchPartyMessage('La sala se cerró porque salió el creador.')
        } else {
          setWatchPartyMessage('Un participante salió de la sala.')
        }
        return
      }
      if (message.event === 'room:chat') {
        handleChatMessage(message, String(account?.id ?? ''))
        return
      }
      if (message.event === 'error') {
        setWatchPartyMessage(String(message.message ?? 'Error de Watch Party'))
        return
      }
      if (message.event === 'playback:play' || message.event === 'playback:pause' || message.event === 'playback:seek') {
        void handleRemotePlayback(message)
      }
    }

    return socket
  }, [
    handleRemotePlayback,
    activeProfile,
    account,
    handleRoomMessage,
    handleChatMessage,
    resetParticipants,
    clearMessages,
  ])

  const createWatchPartyRoom = useCallback(() => {
    if (!contentId) return
    const socket = connectWatchParty()
    const create = () => sendWatchPartyEvent({ event: 'room:create', contentId })
    if (socket?.readyState === WebSocket.OPEN) create()
    else socket?.addEventListener('open', create, { once: true })
  }, [connectWatchParty, contentId, sendWatchPartyEvent])

  const joinWatchPartyRoom = useCallback(() => {
    const roomId = extractWatchPartyRoomCode(watchPartyJoinCode)
    if (!roomId) {
      setWatchPartyMessage('Ingresa un codigo de sala valido.')
      return
    }
    const socket = connectWatchParty()
    const join = () => sendWatchPartyEvent({ event: 'room:join', roomId })
    if (socket?.readyState === WebSocket.OPEN) join()
    else socket?.addEventListener('open', join, { once: true })
  }, [connectWatchParty, sendWatchPartyEvent, watchPartyJoinCode])

  useEffect(() => {
    const roomFromUrl = extractWatchPartyRoomCode(
      searchParams.get('watchPartyRoom') ??
      searchParams.get('roomId') ??
      searchParams.get('room') ??
      '',
    )
    if (!roomFromUrl || autoJoinRoomRef.current === roomFromUrl) return
    autoJoinRoomRef.current = roomFromUrl
    setWatchPartyJoinCode(roomFromUrl)

    const socket = connectWatchParty()
    const join = () => sendWatchPartyEvent({ event: 'room:join', roomId: roomFromUrl })
    if (socket?.readyState === WebSocket.OPEN) join()
    else socket?.addEventListener('open', join, { once: true })
  }, [searchParams, connectWatchParty, sendWatchPartyEvent])

  /** Envía un mensaje de chat a todos los participantes de la sala activa. */
  const sendChatMessage = useCallback((text: string) => {
    if (!watchPartyRoomId) return
    sendWatchPartyEvent({ event: 'room:chat', roomId: watchPartyRoomId, message: text })
  }, [sendWatchPartyEvent, watchPartyRoomId])

  const handleDownload = useCallback(async () => {
    if (!contentId || !detail) return

    // Verificación de plan Premium
    if (!isPremium) {
      setDownloadMessage('Lo sentimos, la descarga de contenido solo está disponible para usuarios con Plan Premium.')
      setTimeout(() => setDownloadMessage(null), 4000)
      return
    }

    if (isOfflineAvailable) {
      // Si ya está descargado, se puede eliminar para liberar espacio
      try {
        await deleteDownloadedVideo(contentId)
        setIsOfflineAvailable(false)
        setDownloadMessage('Descarga eliminada correctamente.')
        setTimeout(() => setDownloadMessage(null), 2500)
      } catch (err) {
        setDownloadMessage('Error al eliminar la descarga.')
      }
      return
    }

    // Iniciar descarga cifrada
    setDownloadMessage('Iniciando descarga segura offline...')
    try {
      await downloadVideo(contentId, detail.title, detail.posterUrl)
    } catch (err) {
      setDownloadMessage('Error al completar la descarga.')
    }
  }, [contentId, detail, isPremium, isOfflineAvailable, downloadVideo, deleteDownloadedVideo])

  const handlePlayToggle = useCallback(async () => {
    if (isGuestInRoom) return
    if (isPlaying) {
      videoRef.current?.pause()
      setIsPlaying(false)
      if (!applyingRemotePlaybackRef.current && watchPartyRoomId) {
        sendWatchPartyEvent({ event: 'playback:pause', roomId: watchPartyRoomId, positionSeconds: secondRef.current, timestamp: Date.now() })
      }
      return
    }
    setPendingPlay(true)
    const allowed = await persist()
    setPendingPlay(false)
    if (allowed) {
      if (hasEnded) seekTo(0)
      setHasEnded(false)
      setIsPlaying(true)
      await videoRef.current?.play().catch(() => undefined)
      if (!applyingRemotePlaybackRef.current && watchPartyRoomId) {
        sendWatchPartyEvent({ event: 'playback:play', roomId: watchPartyRoomId, positionSeconds: secondRef.current, timestamp: Date.now() })
      }
    }
  }, [hasEnded, isPlaying, persist, seekTo, sendWatchPartyEvent, watchPartyRoomId, isGuestInRoom])

  const persistResetProgress = useCallback(async () => {
    if (!contentId || !activeProfile) return
    await saveProgress({
      contentId,
      contentType: detail?.contentType === 2 ? 'series' : 'movie',
      minuteStopped: 0,
      secondStopped: 0,
      season: season || undefined,
      episode: episode || undefined,
      profileId: activeProfile.id,
      parentalPin: parentalPinRef.current,
    }).catch(() => undefined)
  }, [activeProfile, contentId, detail, episode, season])

  useEffect(() => {
    if (loading || !detail || autoStartRef.current) return

    const ratingLevel = (val?: string) => {
      const normalized = String(val ?? 'ALL').trim().toUpperCase().replace('-', '');
      if (normalized === 'R') return 2;
      if (normalized === 'PG13') return 1;
      return 0;
    };

    const requiresPin = Boolean(
      activeProfile?.parentalControlEnabled &&
      activeProfile?.isChild &&
      ratingLevel(detail.ageRating) > ratingLevel(activeProfile?.maxAllowedRating)
    );

    if (requiresPin && !parentalPinRef.current) {
      setPinModalOpen(true)
      return
    }

    autoStartRef.current = true
    void handlePlayToggle()
  }, [loading, detail, activeProfile, handlePlayToggle])

  const handlePinSubmit = async () => {
    if (!/^\d{4}$/.test(pinValue)) { setPinError('Ingresa un PIN de 4 dígitos.'); return }
    setPinSubmitting(true)
    setPinError(null)
    const allowed = await persist(pinValue)
    setPinSubmitting(false)
    if (allowed) {
      parentalPinRef.current = pinValue
      setPinModalOpen(false)
      setPinValue('')
      setIsPlaying(true)
      await videoRef.current?.play().catch(() => undefined)
    } else {
      setPinError('El PIN no coincide. Inténtalo de nuevo.')
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (pinModalOpen) return
      const target = event.target as HTMLElement | null
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT') return

      if (event.code === 'Space') {
        event.preventDefault()
        void handlePlayToggle()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        seekBy(-10)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        seekBy(10)
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        void document.documentElement.requestFullscreen?.()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handlePlayToggle, pinModalOpen, seekBy])

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        if (playingRef.current) {
          if (!videoRef.current) {
            const nextSecond = secondRef.current + 15
            secondRef.current = nextSecond
            setCurrentSecond(nextSecond)
            minuteRef.current = Math.floor(nextSecond / 60)
            setCurrentMinute(minuteRef.current)
          }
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

  useEffect(() => () => {
    watchPartySocketRef.current?.close()
  }, [])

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
  const progress = hasKnownDuration ? Math.min(100, (currentSecond / totalSeconds) * 100) : 0
  
  // Si está disponible offline, reproducir a través del Service Worker descifrado en tiempo real
  const offlineVideoUrl = `/offline-video/${contentId}`
  const playbackUrl = isOfflineAvailable ? offlineVideoUrl : (detail.videoUrl || detail.trailerUrl || '')
  const youtubeEmbedUrl = getYoutubeEmbedUrl(playbackUrl)

  return (
    <div style={styles.page}>
      <div style={styles.topBar}>
        <button style={styles.backBtn} onClick={() => { persist(); navigate(-1) }} aria-label="Volver">
          <BackIcon />
        </button>
        <div style={styles.titleBlock}>
          <span style={styles.titleLabel}>{detail.title}</span>
          <span style={styles.subtitleLabel}>{isSeries ? `Temporada ${season || 1} · Episodio ${episode || 1}` : 'Reproduciendo ahora'}</span>
        </div>
        {isSeries && (
          <span style={styles.episodeLabel}>T{season || 1}:E{episode || 1}</span>
        )}
        {saved && <span style={styles.savedBadge}>✓ Guardado</span>}
      </div>

      <div style={styles.playerWrap}>
        <div style={styles.playerMock} onClick={() => { if (!isGuestInRoom) void handlePlayToggle() }}>
          {/* ── Panel unificado Watch Party (participantes + chat) ──── */}
          <WatchPartyPanel
            roomId={watchPartyRoomId}
            myUserId={String(account?.id ?? '')}
            participants={participants}
            messages={chatMessages}
            onSendMessage={sendChatMessage}
          />
          {youtubeEmbedUrl ? (
            <iframe
              title={detail.title}
              src={youtubeEmbedUrl}
              style={styles.videoFrame}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : playbackUrl ? (
            <video
              ref={videoRef}
              src={playbackUrl}
              playsInline
              style={styles.videoFrame}
              onLoadedMetadata={event => {
                const video = event.currentTarget
                video.volume = volume
                video.muted = isMuted
                const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0
                if (duration > 0) setDurationSeconds(duration)
                if (duration > 0 && secondRef.current >= duration - 1) {
                  seekTo(0)
                  video.currentTime = 0
                  return
                }
                if (secondRef.current > 0) video.currentTime = Math.min(secondRef.current, duration || secondRef.current)
              }}
              onTimeUpdate={event => {
                const second = event.currentTarget.currentTime
                secondRef.current = second
                setCurrentSecond(second)
                const minute = Math.floor(second / 60)
                minuteRef.current = minute
                setCurrentMinute(minute)
              }}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false)
                setHasEnded(true)
                const endSecond = durationSeconds || secondRef.current
                secondRef.current = endSecond
                setCurrentSecond(endSecond)
                void persistResetProgress()
              }}
            />
          ) : isPlaying ? (
            <div style={styles.playingOverlay}>
              <div style={styles.playingDot} />
              <span style={{ color: '#fff', fontSize: '0.9rem' }}>Reproduciendo…</span>
            </div>
          ) : null}

          {(!isPlaying || hasEnded) && (
            <button
              style={{ ...styles.centerPlayButton, display: isGuestInRoom ? 'none' : 'grid' }}
              onClick={event => { event.stopPropagation(); if (!isGuestInRoom) void handlePlayToggle() }}
              aria-label={hasEnded ? 'Reproducir desde el inicio' : 'Reproducir'}
            >
              <PlayIcon />
            </button>
          )}

          {detail.posterUrl && !isPlaying && currentSecond === 0 && (
            <img
              src={detail.posterUrl}
              alt={detail.title}
              style={styles.poster}
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          )}
        </div>

        <div style={styles.controls} onClick={event => event.stopPropagation()}>
          <div style={styles.progressWrap}>
            <span style={styles.timeLabel}>{formatTime(currentSecond)}</span>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: `${progress}%` }} />
              <input
                className="watch-scrubber"
                type="range"
                min={0}
                max={Math.max(1, Math.round(totalSeconds))}
                value={Math.round(currentSecond)}
                onChange={e => {
                  const val = Number(e.target.value)
                  seekTo(val)
                }}
                style={{
                  ...styles.scrubber,
                  cursor: isGuestInRoom ? 'not-allowed' : 'pointer',
                }}
                disabled={isGuestInRoom}
                aria-label="Progreso de reproducción"
              />
            </div>
            <span style={styles.timeLabel}>{hasKnownDuration ? formatTime(totalSeconds) : '--:--'}</span>
          </div>

          <div style={styles.controlButtons}>
            <button
              id="watch-play-pause"
              style={{
                ...styles.primaryControl,
                opacity: isGuestInRoom ? 0.5 : 1,
                cursor: isGuestInRoom ? 'not-allowed' : 'pointer',
              }}
              onClick={() => { if (!isGuestInRoom) void handlePlayToggle() }}
              disabled={pendingPlay || isGuestInRoom}
              aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            >
              {pendingPlay ? <Spinner size="sm" /> : isPlaying ? <PauseIcon /> : <SmallPlayIcon />}
            </button>

            <button
              style={{
                ...styles.iconControl,
                opacity: isGuestInRoom ? 0.4 : 1,
                cursor: isGuestInRoom ? 'not-allowed' : 'pointer',
              }}
              type="button"
              onClick={() => { if (!isGuestInRoom) seekBy(-10) }}
              disabled={isGuestInRoom}
              aria-label="Retroceder 10 segundos"
            >
              <ReplayIcon />
              <span style={styles.iconControlText}>10</span>
            </button>

            <button
              style={{
                ...styles.iconControl,
                opacity: isGuestInRoom ? 0.4 : 1,
                cursor: isGuestInRoom ? 'not-allowed' : 'pointer',
              }}
              type="button"
              onClick={() => { if (!isGuestInRoom) seekBy(10) }}
              disabled={isGuestInRoom}
              aria-label="Avanzar 10 segundos"
            >
              <ForwardIcon />
              <span style={styles.iconControlText}>10</span>
            </button>

            <div style={styles.volumeContainer}>
              <button
                style={styles.iconControl}
                type="button"
                onClick={() => setIsMuted(prev => !prev)}
                aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
              >
                {isMuted || volume === 0 ? <MuteIcon /> : <VolumeIcon />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={e => {
                  const val = parseFloat(e.target.value)
                  setVolume(val)
                  if (val > 0) {
                    setIsMuted(false)
                  } else {
                    setIsMuted(true)
                  }
                }}
                style={styles.volumeSlider}
                aria-label="Control de volumen"
              />
            </div>

            {isSeries && (
              <div style={styles.episodePicker}>
                T{season || 1}:E{episode || 1}
              </div>
            )}

            <div style={styles.nowPlayingText}>
              <strong>{detail.title}</strong>
              <span>{saved ? 'Progreso guardado' : 'Guardado automático'}</span>
            </div>

            <div style={styles.rightControls}>
              <button
                style={{
                  ...styles.watchPartyButton,
                  background: isOfflineAvailable ? 'rgba(239, 68, 68, 0.28)' : (isPremium ? 'rgba(139, 92, 246, 0.7)' : 'rgba(255,255,255,0.08)'),
                  border: isOfflineAvailable ? '1px solid rgba(239, 68, 68, 0.5)' : (isPremium ? '1px solid rgba(139, 92, 246, 0.5)' : '1px solid rgba(255,255,255,0.12)'),
                  color: isOfflineAvailable ? '#fca5a5' : '#fff',
                  cursor: isDownloading ? 'wait' : 'pointer',
                }}
                disabled={isDownloading}
                type="button"
                onClick={() => void handleDownload()}
              >
                {isDownloading ? `Cifrando ${downloadProgress}%` : isOfflineAvailable ? 'Borrar descarga' : 'Descargar'}
              </button>
              <button style={styles.watchPartyButton} type="button" onClick={createWatchPartyRoom}>Crear sala</button>
              <input
                style={styles.watchPartyInput}
                value={watchPartyJoinCode}
                onChange={event => setWatchPartyJoinCode(event.target.value)}
                placeholder="Codigo o URL"
                maxLength={256}
                aria-label="Codigo o URL de sala Watch Party"
              />
              <button style={styles.watchPartyButton} type="button" onClick={joinWatchPartyRoom}>Unirse</button>
              <button style={styles.iconControl} type="button" onClick={() => void document.documentElement.requestFullscreen?.()} aria-label="Pantalla completa"><FullscreenIcon /></button>
            </div>
          </div>

          <div style={styles.watchPartyStatus}>
            <span style={{ ...styles.watchPartyDot, background: watchPartyStatus === 'connected' ? '#22c55e' : watchPartyStatus === 'error' ? '#ef4444' : '#a3a3a3' }} />
            <span>{watchPartyRoomId ? `Watch Party: ${watchPartyRoomId}` : 'Watch Party sin sala'}</span>
            {watchPartyRoomId && (
              <button
                onClick={async (e) => {
                  e.stopPropagation()
                  try {
                    await navigator.clipboard.writeText(buildWatchPartyInviteUrl(watchPartyRoomId))
                    setWatchPartyMessage('Enlace de sala copiado.')
                    setTimeout(() => setWatchPartyMessage(null), 2000)
                  } catch (err) {
                    console.error(err)
                  }
                }}
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '4px',
                  color: '#fff',
                  marginLeft: '0.5rem',
                  padding: '2px 6px',
                  fontSize: '0.65rem',
                  cursor: 'pointer',
                }}
                type="button"
              >
                Copiar
              </button>
            )}
            {watchPartyMessage && <span style={styles.watchPartyMessage}>{watchPartyMessage}</span>}
            {downloadMessage && <span style={styles.watchPartyMessage}>{downloadMessage}</span>}
          </div>
        </div>
      </div>

      <Modal open={pinModalOpen} onClose={() => { setPinModalOpen(false); setPinError(null) }} title="Contenido restringido">
        <div className="pin-gate">
          <div className="pin-gate-hero">
            <span className="pin-gate-lock">PIN</span>
            <div>
              <p className="pin-gate-title">Este perfil necesita autorización</p>
              <p className="pin-gate-copy">Ingresa el PIN parental para reproducir contenido con clasificación {detail.ageRating}.</p>
            </div>
          </div>
          <input
            className="form-input pin-input"
            inputMode="numeric"
            maxLength={4}
            value={pinValue}
            onChange={e => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="••••"
            autoFocus
          />
          {pinError && <p className="form-error">{pinError}</p>}
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setPinModalOpen(false)}>Cancelar</button>
            <button className="btn btn-primary" onClick={handlePinSubmit} disabled={pinSubmitting || pinValue.length !== 4}>
              {pinSubmitting ? <Spinner size="sm" /> : null}
              Desbloquear
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function getYoutubeEmbedUrl(url?: string) {
  if (!url) return null
  try {
    const parsed = new URL(url)
    const isYoutube = parsed.hostname === 'www.youtube.com' || parsed.hostname === 'youtube.com'
    const isShortYoutube = parsed.hostname === 'youtu.be'
    const videoId = isShortYoutube ? parsed.pathname.slice(1) : parsed.searchParams.get('v')
    if ((!isYoutube && !isShortYoutube) || !videoId) return null
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1`
  } catch {
    return null
  }
}

function watchPartyUrl(): string {
  const explicit = import.meta.env.VITE_WATCH_PARTY_WS_URL as string | undefined
  if (explicit) return explicit

  const apiUrl = import.meta.env.VITE_API_URL as string | undefined
  if (apiUrl?.startsWith('http')) {
    const url = new URL(apiUrl)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    url.pathname = '/watch-party'
    url.search = ''
    return url.toString().replace(/\/$/, '')
  }

  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'ws://localhost:3000/watch-party'
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/watch-party`
}

function extractWatchPartyRoomCode(value?: string | null): string {
  const raw = String(value ?? '').trim()
  if (!raw) return ''

  try {
    const parsed = new URL(raw)
    const fromQuery =
      parsed.searchParams.get('watchPartyRoom') ??
      parsed.searchParams.get('roomId') ??
      parsed.searchParams.get('room') ??
      parsed.searchParams.get('code')
    if (fromQuery?.trim()) return fromQuery.trim().toUpperCase()
  } catch {
    // Plain room code or copied label.
  }

  const queryLike = raw.match(/[?&](?:watchPartyRoom|roomId|room|code)=([^&]+)/i)
  if (queryLike?.[1]) return decodeURIComponent(queryLike[1]).trim().toUpperCase()

  return raw.match(/[A-Z0-9]{8}/i)?.[0]?.toUpperCase() ?? ''
}

function buildWatchPartyInviteUrl(roomId: string): string {
  const url = new URL(window.location.href)
  url.searchParams.set('watchPartyRoom', roomId)
  return url.toString()
}

function formatTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  const minutes = Math.floor(safeSeconds / 60)
  const remainingSeconds = safeSeconds % 60
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

function PlayIcon() {
  return (
    <svg width="42" height="42" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="8,5 19,12 8,19" />
    </svg>
  )
}

function SmallPlayIcon() { return <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><polygon points="7,4 20,12 7,20" /></svg> }
function PauseIcon() { return <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg> }
function BackIcon() { return <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg> }
function ReplayIcon() { return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v6h6" /></svg> }
function ForwardIcon() { return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v6h-6" /></svg> }
function VolumeIcon() { return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></svg> }
function MuteIcon() { return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" /><line x1="22" y1="9" x2="16" y2="15" /><line x1="16" y1="9" x2="22" y2="15" /></svg> }
function FullscreenIcon() { return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M8 21H5a2 2 0 0 1-2-2v-3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg> }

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
    gap: '1.25rem',
    padding: '1.15rem 2rem 4rem',
    background: 'linear-gradient(to bottom, rgba(0,0,0,0.86), rgba(0,0,0,0.42), transparent)',
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  backBtn: {
    display: 'grid',
    placeItems: 'center',
    width: '44px',
    height: '44px',
    background: 'rgba(0,0,0,0.18)',
    border: 'none',
    borderRadius: '999px',
    color: '#fff',
    cursor: 'pointer',
    padding: 0,
  },
  titleBlock: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
  },
  titleLabel: {
    color: '#fff',
    fontWeight: 800,
    fontSize: '1.15rem',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  subtitleLabel: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: '0.78rem',
    fontWeight: 600,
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
    position: 'relative',
    minHeight: 'calc(100dvh - 58px)',
  },
  playerMock: {
    width: '100%',
    flex: 1,
    minHeight: 'calc(100dvh - 58px)',
    background: 'radial-gradient(circle at center, #1a1a1f 0%, #050505 70%)',
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoFrame: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    border: 0,
    background: '#000',
    objectFit: 'contain',
  },
  poster: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    opacity: 0.72,
    filter: 'brightness(0.52) saturate(0.92)',
  },
  centerPlayButton: {
    position: 'relative',
    zIndex: 2,
    display: 'grid',
    placeItems: 'center',
    width: '86px',
    height: '86px',
    borderRadius: '999px',
    border: '1px solid rgba(255,255,255,0.22)',
    background: 'rgba(10,10,10,0.58)',
    color: '#fff',
    cursor: 'pointer',
    backdropFilter: 'blur(12px)',
    boxShadow: '0 18px 60px rgba(0,0,0,0.42)',
  },
  playingOverlay: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.05rem',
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
    maxWidth: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: '5rem 2.25rem 1.55rem',
    background: 'linear-gradient(to top, rgba(0,0,0,0.94), rgba(0,0,0,0.56) 48%, transparent)',
  },
  progressWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  progressBar: {
    flex: 1,
    height: '5px',
    background: 'rgba(255,255,255,0.32)',
    borderRadius: '99px',
    position: 'relative',
    overflow: 'visible',
  },
  progressFill: {
    height: '100%',
    background: '#8b5cf6',
    borderRadius: '99px',
    pointerEvents: 'none',
  },
  scrubber: {
    position: 'absolute',
    inset: '-8px 0',
    width: '100%',
    opacity: 1,
    cursor: 'pointer',
    height: '22px',
    margin: 0,
    appearance: 'none',
    background: 'transparent',
    accentColor: '#8b5cf6',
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
    gap: '1rem',
    flexWrap: 'wrap',
  },
  primaryControl: {
    display: 'grid',
    placeItems: 'center',
    width: '56px',
    height: '56px',
    borderRadius: '999px',
    border: 0,
    background: '#fff',
    color: '#050505',
    cursor: 'pointer',
  },
  iconControl: {
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    width: '48px',
    height: '48px',
    borderRadius: '999px',
    border: '0',
    background: 'transparent',
    color: '#fff',
    cursor: 'pointer',
  },
  iconControlText: {
    position: 'absolute',
    fontSize: '0.68rem',
    fontWeight: 900,
  },
  episodePicker: {
    display: 'flex',
    alignItems: 'center',
    padding: '0.48rem 0.78rem',
    borderRadius: '999px',
    background: 'rgba(139,92,246,0.16)',
    border: '1px solid rgba(139,92,246,0.28)',
    color: '#ddd6fe',
    fontSize: '0.82rem',
    fontWeight: 800,
  },
  autosaveHint: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: '0.8rem',
    fontWeight: 600,
  },
  nowPlayingText: {
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.1rem',
    color: '#fff',
    fontSize: '0.92rem',
    fontWeight: 800,
  },
  rightControls: {
    marginLeft: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '0.65rem',
  },
  watchPartyButton: {
    border: '1px solid rgba(139,92,246,0.42)',
    background: 'rgba(139,92,246,0.18)',
    color: '#ede9fe',
    borderRadius: '999px',
    padding: '0.62rem 0.9rem',
    fontSize: '0.76rem',
    fontWeight: 800,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  watchPartyInput: {
    width: '6.5rem',
    border: '1px solid rgba(255,255,255,0.18)',
    background: 'rgba(0,0,0,0.35)',
    color: '#fff',
    borderRadius: '999px',
    padding: '0.58rem 0.8rem',
    fontSize: '0.76rem',
    fontWeight: 800,
    textTransform: 'uppercase',
    outline: 'none',
  },
  watchPartyStatus: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.55rem',
    color: 'rgba(255,255,255,0.72)',
    fontSize: '0.76rem',
    fontWeight: 700,
    minHeight: '1rem',
  },
  watchPartyDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    flex: '0 0 auto',
  },
  watchPartyMessage: {
    color: 'rgba(255,255,255,0.48)',
    fontWeight: 600,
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
  volumeContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  volumeSlider: {
    width: '64px',
    height: '4px',
    cursor: 'pointer',
    accentColor: '#8b5cf6',
    background: 'rgba(255, 255, 255, 0.28)',
    borderRadius: '2px',
    appearance: 'none',
    outline: 'none',
  },
}
