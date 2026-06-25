/**
 * useWatchPartyParticipants
 *
 * Hook con responsabilidad única (SRP): gestiona el estado de la lista de
 * participantes de una sala Watch Party a partir de los mensajes del servidor.
 *
 * Contrato de mensajes esperados del servidor:
 *
 * room:created → { event, roomId, creatorAccountId, participants: WatchPartyParticipantInfo[] }
 * room:joined  → { event, roomId, userId, participants: WatchPartyParticipantInfo[] }
 * room:left    → { event, roomId, userId, participants: WatchPartyParticipantInfo[], closed?: boolean }
 */
import { useState, useCallback } from 'react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface WatchPartyParticipant {
  /** accountId del participante (string porque proviene del JWT). */
  userId: string
  /** true si este participante es el creador y puede controlar la reproducción. */
  isCreator: boolean
}

/** Mensajes de sala que el hook sabe procesar. */
interface RoomMessage {
  event: string
  participants?: WatchPartyParticipant[]
  closed?: boolean
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseWatchPartyParticipantsReturn {
  /** Lista ordenada: el creador aparece primero. */
  participants: WatchPartyParticipant[]
  /** Procesa un mensaje WebSocket de sala y actualiza el estado. */
  handleRoomMessage: (message: RoomMessage) => void
  /** Reinicia el estado (útil al cerrar la sala o desconectarse). */
  resetParticipants: () => void
}

export function useWatchPartyParticipants(): UseWatchPartyParticipantsReturn {
  const [participants, setParticipants] = useState<WatchPartyParticipant[]>([])

  /** Ordena la lista: creador primero, luego el resto por userId. */
  const sortParticipants = (list: WatchPartyParticipant[]): WatchPartyParticipant[] =>
    [...list].sort((a, b) => {
      if (a.isCreator && !b.isCreator) return -1
      if (!a.isCreator && b.isCreator) return 1
      return a.userId.localeCompare(b.userId)
    })

  const handleRoomMessage = useCallback((message: RoomMessage) => {
    const { event, participants: incoming, closed } = message

    switch (event) {
      case 'room:created':
      case 'room:joined':
        if (Array.isArray(incoming)) {
          setParticipants(sortParticipants(incoming))
        }
        break

      case 'room:left':
        if (closed) {
          // La sala fue cerrada por el servidor (creador se fue)
          setParticipants([])
        } else if (Array.isArray(incoming)) {
          setParticipants(sortParticipants(incoming))
        }
        break

      default:
        break
    }
  }, [])

  const resetParticipants = useCallback(() => {
    setParticipants([])
  }, [])

  return { participants, handleRoomMessage, resetParticipants }
}
