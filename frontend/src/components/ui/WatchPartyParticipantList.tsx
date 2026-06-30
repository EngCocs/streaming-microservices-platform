/**
 * WatchPartyParticipantList
 *
 * Panel flotante (glassmorphism) que muestra la lista de participantes activos
 * en la sala Watch Party. Se renderiza sobre el player sin bloquearlo.
 *
 * Props:
 *  - participants  Lista proveniente del hook useWatchPartyParticipants
 *  - roomId        Código de sala activo (ej: "A1B2C3D4"). Si es vacío, no renderiza.
 *  - myUserId      accountId del usuario actual para resaltar su propia entrada.
 */
import type { WatchPartyParticipant } from '../../hooks/useWatchPartyParticipants'

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Genera iniciales a partir de un userId numérico para el avatar. */
function initials(userId: string): string {
  return `#${userId.slice(-2)}`
}

/** Color de fondo del avatar basado en el userId (determinístico). */
function avatarColor(userId: string): string {
  const palette = [
    '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b',
    '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
  ]
  let hash = 0
  for (const ch of userId) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffffffff
  return palette[Math.abs(hash) % palette.length]
}

// ─── Subcomponentes ───────────────────────────────────────────────────────────

interface ParticipantRowProps {
  participant: WatchPartyParticipant
  isMe: boolean
}

function ParticipantRow({ participant, isMe }: ParticipantRowProps) {
  const { userId, isCreator } = participant
  const bg = avatarColor(userId)

  return (
    <li style={rowStyles.row}>
      {/* Avatar */}
      <span
        style={{ ...rowStyles.avatar, background: bg }}
        aria-hidden="true"
      >
        {initials(userId)}
      </span>

      {/* ID y badges */}
      <span style={rowStyles.label}>
        {isMe ? 'Tú' : `Usuario ${userId}`}
      </span>

      {isCreator && (
        <span style={rowStyles.creatorBadge} title="Controla la reproducción">
          👑
        </span>
      )}

      {isMe && !isCreator && (
        <span style={rowStyles.meBadge}>yo</span>
      )}
    </li>
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export interface WatchPartyParticipantListProps {
  participants: WatchPartyParticipant[]
  roomId: string
  myUserId: string
}

export default function WatchPartyParticipantList({
  participants,
  roomId,
  myUserId,
}: WatchPartyParticipantListProps) {
  if (!roomId || participants.length === 0) return null

  return (
    <aside
      style={panelStyles.panel}
      aria-label={`Participantes de la sala ${roomId}`}
    >
      {/* Encabezado */}
      <div style={panelStyles.header}>
        <span style={panelStyles.dot} />
        <span style={panelStyles.title}>Sala {roomId}</span>
        <span style={panelStyles.count}>{participants.length}</span>
      </div>

      {/* Lista */}
      <ul style={panelStyles.list} role="list">
        {participants.map((p) => (
          <ParticipantRow
            key={p.userId}
            participant={p}
            isMe={p.userId === myUserId}
          />
        ))}
      </ul>
    </aside>
  )
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const panelStyles: Record<string, React.CSSProperties> = {
  panel: {
    position: 'absolute',
    top: '72px',        // debajo del topBar del player
    right: '16px',
    zIndex: 20,
    width: '200px',
    background: 'rgba(10, 10, 18, 0.72)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    borderRadius: '14px',
    padding: '0.7rem 0.85rem 0.85rem',
    boxShadow: '0 8px 32px rgba(0,0,0,0.48)',
    pointerEvents: 'none',   // no bloquea clicks en el player
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    marginBottom: '0.6rem',
  },
  dot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: '#22c55e',
    flex: '0 0 auto',
  },
  title: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: '0.72rem',
    fontWeight: 800,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    flex: 1,
  },
  count: {
    background: 'rgba(139,92,246,0.28)',
    color: '#ddd6fe',
    borderRadius: '999px',
    padding: '0.05rem 0.48rem',
    fontSize: '0.68rem',
    fontWeight: 800,
  },
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.45rem',
    maxHeight: '260px',
    overflowY: 'auto' as const,
  },
}

const rowStyles: Record<string, React.CSSProperties> = {
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    animation: 'wpParticipantIn 0.22s ease',
  },
  avatar: {
    display: 'grid',
    placeItems: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    flex: '0 0 auto',
    fontSize: '0.6rem',
    fontWeight: 900,
    color: '#fff',
    letterSpacing: '-0.02em',
  },
  label: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: '0.73rem',
    fontWeight: 600,
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  creatorBadge: {
    fontSize: '0.75rem',
    lineHeight: 1,
  },
  meBadge: {
    background: 'rgba(139,92,246,0.3)',
    color: '#ddd6fe',
    borderRadius: '999px',
    padding: '0.05rem 0.38rem',
    fontSize: '0.58rem',
    fontWeight: 800,
  },
}
