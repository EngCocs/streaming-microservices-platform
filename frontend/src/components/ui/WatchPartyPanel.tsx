
import { useState, useEffect, useRef, type CSSProperties } from 'react'
import type { WatchPartyParticipant } from '../../hooks/useWatchPartyParticipants'
import type { WatchPartyChatMessage } from '../../hooks/useWatchPartyChat'
import WatchPartyChat from './WatchPartyChat'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type PanelTab = 'participants' | 'chat'

export interface WatchPartyPanelProps {
  roomId: string
  myUserId: string
  participants: WatchPartyParticipant[]
  messages: WatchPartyChatMessage[]
  onSendMessage: (text: string) => void
}

// ─── Helpers reutilizados del panel de participantes ──────────────────────────

function initials(name?: string, userId?: string): string {
  if (name?.trim()) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase()
    }
    return parts[0].slice(0, 2).toUpperCase()
  }
  return userId ? `#${userId.slice(-2)}` : '?'
}

function CopyIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

function avatarColor(userId: string): string {
  const palette = [
    '#7c3aed', '#0ea5e9', '#10b981', '#f59e0b',
    '#ef4444', '#ec4899', '#6366f1', '#14b8a6',
  ]
  let hash = 0
  for (const ch of userId) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffffffff
  return palette[Math.abs(hash) % palette.length]
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function WatchPartyPanel({
  roomId,
  myUserId,
  participants,
  messages,
  onSendMessage,
}: WatchPartyPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('participants')
  const [unreadChat, setUnreadChat] = useState(0)
  const [copied, setCopied] = useState(false)

  // Trackea cuántos mensajes había la última vez que el usuario vio el chat
  const lastSeenCountRef = useRef(messages.length)

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('Failed to copy room code', err)
    }
  }

  useEffect(() => {
    if (activeTab === 'chat') {
      // Al abrir el chat, marcamos todo como leído
      lastSeenCountRef.current = messages.length
      setUnreadChat(0)
    } else {
      // Si hay mensajes nuevos mientras se ve la lista de participantes
      const newCount = messages.length - lastSeenCountRef.current
      if (newCount > 0) {
        setUnreadChat(newCount)
      }
    }
  }, [messages.length, activeTab])

  // No renderizar si no hay sala activa
  if (!roomId) return null

  return (
    <aside
      style={panelStyles.panel}
      aria-label={`Panel Watch Party — sala ${roomId}`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* ── Encabezado ───────────────────────────────────────────────── */}
      <div style={panelStyles.header}>
        <span style={panelStyles.dot} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: 1, minWidth: 0 }}>
          <span style={panelStyles.roomId}>{roomId}</span>
          <button
            onClick={handleCopyCode}
            title="Copiar código de sala"
            style={panelStyles.copyBtn}
            type="button"
            aria-label="Copiar código de sala"
          >
            {copied ? '✓' : <CopyIcon />}
          </button>
        </div>
        <span style={panelStyles.participantCount}>{participants.length}</span>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────── */}
      <div style={panelStyles.tabs} role="tablist">
        <TabButton
          id="wp-tab-participants"
          label="👥 Sala"
          active={activeTab === 'participants'}
          onClick={() => setActiveTab('participants')}
        />
        <TabButton
          id="wp-tab-chat"
          label="💬 Chat"
          active={activeTab === 'chat'}
          badge={unreadChat > 0 ? String(unreadChat) : undefined}
          onClick={() => setActiveTab('chat')}
        />
      </div>

      {/* ── Contenido de cada tab ─────────────────────────────────────── */}
      <div style={panelStyles.content}>
        {activeTab === 'participants' ? (
          <ParticipantListContent
            participants={participants}
            myUserId={myUserId}
          />
        ) : (
          <WatchPartyChat
            messages={messages}
            myUserId={myUserId}
            onSend={onSendMessage}
            disabled={!roomId}
          />
        )}
      </div>
    </aside>
  )
}

// ─── Subcomponentes ───────────────────────────────────────────────────────────

interface TabButtonProps {
  id: string
  label: string
  active: boolean
  badge?: string
  onClick: () => void
}

function TabButton({ id, label, active, badge, onClick }: TabButtonProps) {
  return (
    <button
      id={id}
      role="tab"
      aria-selected={active}
      style={{
        ...tabStyles.tab,
        ...(active ? tabStyles.tabActive : {}),
      }}
      onClick={onClick}
      type="button"
    >
      {label}
      {badge && (
        <span style={tabStyles.badge}>{badge}</span>
      )}
    </button>
  )
}

interface ParticipantListContentProps {
  participants: WatchPartyParticipant[]
  myUserId: string
}

function ParticipantListContent({ participants, myUserId }: ParticipantListContentProps) {
  if (participants.length === 0) {
    return (
      <p style={listStyles.empty}>Conectando participantes…</p>
    )
  }

  return (
    <ul style={listStyles.list} role="list">
      {participants.map((p) => (
        <ParticipantRow
          key={p.userId}
          participant={p}
          isMe={p.userId === myUserId}
        />
      ))}
    </ul>
  )
}

interface ParticipantRowProps {
  participant: WatchPartyParticipant
  isMe: boolean
}

function ParticipantRow({ participant, isMe }: ParticipantRowProps) {
  const { userId, isCreator, profileName } = participant

  return (
    <li style={listStyles.row}>
      <span
        style={{ ...listStyles.avatar, background: avatarColor(userId) }}
        aria-hidden="true"
      >
        {initials(profileName, userId)}
      </span>

      <span style={listStyles.label}>
        {profileName || (isMe ? 'Tú' : `Usuario ${userId}`)}
      </span>

      {isCreator && (
        <span title="Controla la reproducción" aria-label="Creador de sala">
          👑
        </span>
      )}

      {isMe && !isCreator && (
        <span style={listStyles.meBadge}>yo</span>
      )}
    </li>
  )
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const panelStyles: Record<string, CSSProperties> = {
  panel: {
    position: 'absolute',
    top: '72px',
    right: '16px',
    zIndex: 20,
    width: '240px',
    background: 'rgba(10, 10, 18, 0.78)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    borderRadius: '16px',
    padding: '0.8rem',
    boxShadow: '0 8px 40px rgba(0,0,0,0.55)',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.6rem',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
  },
  dot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: '#22c55e',
    flex: '0 0 auto',
    boxShadow: '0 0 6px #22c55e',
  },
  roomId: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: '0.72rem',
    fontWeight: 800,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  copyBtn: {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(139, 92, 246, 0.28)',
    borderRadius: '6px',
    color: '#ddd6fe',
    width: '20px',
    height: '20px',
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
    padding: 0,
    marginRight: '0.4rem',
    flexShrink: 0,
    fontSize: '0.62rem',
    transition: 'background 0.15s, border-color 0.15s',
  },
  participantCount: {
    background: 'rgba(139,92,246,0.3)',
    color: '#ddd6fe',
    borderRadius: '999px',
    padding: '0.05rem 0.48rem',
    fontSize: '0.66rem',
    fontWeight: 800,
  },
  tabs: {
    display: 'flex',
    gap: '0.25rem',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: '10px',
    padding: '0.18rem',
  },
  content: {
    minHeight: '80px',
    display: 'flex',
    flexDirection: 'column' as const,
  },
}

const tabStyles: Record<string, CSSProperties> = {
  tab: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.3rem',
    border: 0,
    background: 'transparent',
    color: 'rgba(255,255,255,0.48)',
    fontSize: '0.66rem',
    fontWeight: 700,
    borderRadius: '8px',
    padding: '0.32rem 0.4rem',
    cursor: 'pointer',
    transition: 'background 0.15s, color 0.15s',
    whiteSpace: 'nowrap' as const,
  },
  tabActive: {
    background: 'rgba(139,92,246,0.32)',
    color: '#ddd6fe',
  },
  badge: {
    background: '#ef4444',
    color: '#fff',
    borderRadius: '999px',
    padding: '0.04rem 0.38rem',
    fontSize: '0.58rem',
    fontWeight: 900,
    lineHeight: 1.4,
    minWidth: '16px',
    textAlign: 'center' as const,
  },
}

const listStyles: Record<string, CSSProperties> = {
  list: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '0.42rem',
    maxHeight: '220px',
    overflowY: 'auto' as const,
    scrollbarWidth: 'thin',
    scrollbarColor: 'rgba(139,92,246,0.3) transparent',
  },
  empty: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: '0.68rem',
    textAlign: 'center' as const,
    margin: '0.5rem 0',
  },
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
  },
  label: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: '0.72rem',
    fontWeight: 600,
    flex: 1,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap' as const,
  },
  meBadge: {
    background: 'rgba(139,92,246,0.3)',
    color: '#ddd6fe',
    borderRadius: '999px',
    padding: '0.04rem 0.38rem',
    fontSize: '0.58rem',
    fontWeight: 800,
  },
}
