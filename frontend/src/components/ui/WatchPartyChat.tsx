
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { WatchPartyChatMessage } from '../../hooks/useWatchPartyChat'

// ─── Props ────────────────────────────────────────────────────────────────────

export interface WatchPartyChatProps {
  messages: WatchPartyChatMessage[]
  myUserId: string
  onSend: (text: string) => void
  disabled?: boolean
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function WatchPartyChat({
  messages,
  myUserId,
  onSend,
  disabled = false,
}: WatchPartyChatProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  // Scroll automatico al ultimo mensaje
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSend = () => {
    const text = input.trim()
    if (!text || disabled) return
    onSend(text)
    setInput('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={chatStyles.container}>
      {/* Lista de mensajes */}
      <div style={chatStyles.messageList} role="log" aria-live="polite" aria-label="Chat de Watch Party">
        {messages.length === 0 ? (
          <p style={chatStyles.empty}>Sin mensajes aún. ¡Di algo! 🍿</p>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} isOwn={msg.userId === myUserId} />
          ))
        )}
        <div ref={bottomRef} aria-hidden="true" />
      </div>

      {/* Input */}
      <div style={chatStyles.inputRow} onClick={(e) => e.stopPropagation()}>
        <input
          id="wp-chat-input"
          style={chatStyles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Únete a una sala para chatear…' : 'Mensaje…'}
          disabled={disabled}
          maxLength={280}
          autoComplete="off"
          aria-label="Escribe un mensaje"
        />
        <button
          id="wp-chat-send"
          style={{
            ...chatStyles.sendBtn,
            opacity: disabled || !input.trim() ? 0.38 : 1,
          }}
          onClick={(e) => { e.stopPropagation(); handleSend() }}
          disabled={disabled || !input.trim()}
          aria-label="Enviar mensaje"
          type="button"
        >
          <SendIcon />
        </button>
      </div>
    </div>
  )
}

// ─── Subcomponentes ───────────────────────────────────────────────────────────

interface MessageBubbleProps {
  msg: WatchPartyChatMessage
  isOwn: boolean
}

function MessageBubble({ msg, isOwn }: MessageBubbleProps) {
  return (
    <div
      style={{
        ...bubbleStyles.wrapper,
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        animation: 'wpChatMsgIn 0.18s ease',
      }}
    >
      <div
        style={{
          ...bubbleStyles.bubble,
          background: isOwn
            ? 'rgba(139,92,246,0.42)'
            : 'rgba(255,255,255,0.09)',
          borderRadius: isOwn
            ? '12px 12px 2px 12px'
            : '12px 12px 12px 2px',
          alignItems: isOwn ? 'flex-end' : 'flex-start',
        }}
      >
        {!isOwn && (
          <span style={bubbleStyles.username}>{msg.username}</span>
        )}
        <span style={bubbleStyles.text}>{msg.message}</span>
        <span style={bubbleStyles.time}>{formatChatTime(msg.timestamp)}</span>
      </div>
    </div>
  )
}

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatChatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('es-GT', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ─── Estilos ──────────────────────────────────────────────────────────────────

const chatStyles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
    gap: '0.5rem',
  },
  messageList: {
    flex: 1,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.38rem',
    padding: '0.2rem 0',
    minHeight: 0,
    maxHeight: '220px',
    scrollbarWidth: 'thin',
    scrollbarColor: 'rgba(139,92,246,0.3) transparent',
  },
  empty: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: '0.68rem',
    textAlign: 'center',
    margin: 'auto',
    lineHeight: 1.4,
  },
  inputRow: {
    display: 'flex',
    gap: '0.38rem',
    alignItems: 'center',
    borderTop: '1px solid rgba(255,255,255,0.08)',
    paddingTop: '0.5rem',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '999px',
    color: '#fff',
    fontSize: '0.7rem',
    padding: '0.42rem 0.72rem',
    outline: 'none',
    minWidth: 0,
  },
  sendBtn: {
    flexShrink: 0,
    display: 'grid',
    placeItems: 'center',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    border: 0,
    background: 'rgba(139,92,246,0.7)',
    color: '#fff',
    cursor: 'pointer',
    transition: 'opacity 0.15s',
  },
}

const bubbleStyles: Record<string, React.CSSProperties> = {
  wrapper: {
    display: 'flex',
    flexShrink: 0,
  },
  bubble: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.15rem',
    padding: '0.35rem 0.6rem',
    maxWidth: '90%',
  },
  username: {
    color: '#a78bfa',
    fontSize: '0.58rem',
    fontWeight: 800,
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
  },
  text: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: '0.72rem',
    lineHeight: 1.4,
    wordBreak: 'break-word',
  },
  time: {
    color: 'rgba(255,255,255,0.32)',
    fontSize: '0.58rem',
  },
}
