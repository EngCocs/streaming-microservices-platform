
import { useState, useCallback } from 'react'

// ─── Tipos publicos ───────────────────────────────────────────────────────────

export interface WatchPartyChatMessage {
  /** Clave unica para React (generada en cliente). */
  id: string
  userId: string
  username: string
  message: string
  timestamp: number
  /** true si el mensaje pertenece al usuario actual. */
  isOwn: boolean
}

/** Subconjunto del payload del servidor que este hook consume. */
interface IncomingChatEvent {
  event: string
  userId?: unknown
  username?: unknown
  message?: unknown
  timestamp?: unknown
}

export interface UseWatchPartyChatReturn {
  messages: WatchPartyChatMessage[]

  handleChatMessage: (raw: IncomingChatEvent, myUserId: string) => void
  /** Vacía la lista. Útil al cerrar la sala o desconectarse. */
  clearMessages: () => void
}

// ─── Configuracion ────────────────────────────────────────────────────────────

/** Maximo de mensajes en memoria (evita fugas en sesiones largas). */
const MAX_MESSAGES = 200

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useWatchPartyChat(): UseWatchPartyChatReturn {
  const [messages, setMessages] = useState<WatchPartyChatMessage[]>([])

  const handleChatMessage = useCallback((raw: IncomingChatEvent, myUserId: string) => {
    if (raw.event !== 'room:chat') return

    const text = String(raw.message ?? '').trim()
    if (!text) return

    const userId = String(raw.userId ?? '')
    const ts = Number(raw.timestamp ?? Date.now())

    const msg: WatchPartyChatMessage = {
      // ID determinístico + random para manejar mensajes concurrentes
      id: `${userId}-${ts}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      username: String(raw.username ?? raw.userId ?? 'Usuario'),
      message: text,
      timestamp: ts,
      isOwn: userId === myUserId,
    }

    setMessages(prev => {
      const next = [...prev, msg]
      // Truncar si se excede el límite
      return next.length > MAX_MESSAGES ? next.slice(next.length - MAX_MESSAGES) : next
    })
  }, [])

  const clearMessages = useCallback(() => setMessages([]), [])

  return { messages, handleChatMessage, clearMessages }
}
