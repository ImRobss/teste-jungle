import { useQueryClient } from '@tanstack/react-query'
import { WifiOff } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Socket } from 'socket.io-client'

import {
  NFT_UPDATED,
  NftUpdatedEventSchema,
  ORDER_UPDATED,
  OrderUpdatedEventSchema,
  type NftUpdatedEvent,
  type OrderUpdatedEvent,
} from '@/shared/contracts'

import { applyNftUpdated, applyOrderUpdated, reconcile, type KnownNftState } from './bindings'
import { SOCKET_URL } from './config'
import { createEventGuard } from './event-guard'

const ZERO_WIDTH_SPACE = String.fromCharCode(0x200b)

/**
 * `retrying`: never connected yet, the client keeps trying. `offline`: the client gave up
 * (e.g. the server refused the handshake), so only a new session or a reload reconnects.
 */
export type RealtimeStatus = 'connecting' | 'connected' | 'retrying' | 'reconnecting' | 'offline'

export interface RealtimeSession {
  token: string
  userId: string
}

const STATUS_LABEL: Record<RealtimeStatus, string> = {
  connecting: 'conectando',
  connected: 'conectado',
  retrying: 'tentando conectar',
  reconnecting: 'reconectando',
  offline: 'desconectado',
}

/** Visible warning per status; statuses without an entry show nothing. */
const STATUS_WARNING: Partial<Record<RealtimeStatus, string>> = {
  retrying: 'Sem conexão em tempo real. Tentando conectar…',
  reconnecting: 'Conexão em tempo real perdida. Reconectando…',
  offline: 'Tempo real indisponível. Recarregue a página para tentar de novo.',
}

/**
 * Owns the single Socket.IO connection of the session (guest or authenticated).
 * A new `session` (login, logout, user switch) tears the socket down — listeners off,
 * disconnect — and creates a fresh one with the new token and a fresh event guard,
 * so events of the previous session can never touch the new user's cache.
 */
export function RealtimeProvider({
  session,
  onNftChange,
  onOrderChange,
  children,
}: {
  session: RealtimeSession | null
  /** Called after the cache was updated, only for accepted events with a visible change. */
  onNftChange?: (event: NftUpdatedEvent, message: string) => void
  onOrderChange?: (event: OrderUpdatedEvent) => void
  children?: ReactNode
}) {
  const qc = useQueryClient()
  const [status, setStatus] = useState<RealtimeStatus>('connecting')
  const [announcement, setAnnouncement] = useState({ text: '', seq: 0 })
  const token = session?.token ?? null
  const userId = session?.userId ?? null

  const handlers = useRef({ onNftChange, onOrderChange })
  useEffect(() => {
    handlers.current = { onNftChange, onOrderChange }
  })

  useEffect(() => {
    const guard = createEventGuard()
    let socket: Socket | null = null
    let cancelled = false
    let hasConnected = false
    let mayHaveMissedEvents = false

    const known: KnownNftState = new Map()
    const announce = (text: string) => {
      setAnnouncement((prev) => ({ text, seq: prev.seq + 1 }))
    }

    // `active` = socket.io-client will retry on its own.
    const setDownStatus = () => {
      if (!socket?.active) setStatus('offline')
      else setStatus(hasConnected ? 'reconnecting' : 'retrying')
    }
    const onConnect = () => {
      // Events emitted while down (even before the first connection) were missed.
      if (mayHaveMissedEvents) reconcile(qc, userId)
      mayHaveMissedEvents = false
      hasConnected = true
      setStatus('connected')
    }
    const onDisconnect = () => {
      mayHaveMissedEvents = true
      setDownStatus()
    }
    const onConnectError = () => {
      mayHaveMissedEvents = true
      setDownStatus()
    }
    const onNft = (payload: unknown) => {
      const parsed = NftUpdatedEventSchema.safeParse(payload)
      if (!parsed.success || !guard.accept(parsed.data)) return
      const message = applyNftUpdated(qc, parsed.data, userId, known)
      if (!message) return
      announce(message)
      handlers.current.onNftChange?.(parsed.data, message)
    }
    const onOrder = (payload: unknown) => {
      const parsed = OrderUpdatedEventSchema.safeParse(payload)
      if (!parsed.success || parsed.data.userId !== userId || !guard.accept(parsed.data)) return
      applyOrderUpdated(qc, parsed.data, userId)
      handlers.current.onOrderChange?.(parsed.data)
    }

    // Loaded on demand: engine.io-client captures `globalThis.WebSocket` when its module is
    // evaluated, so it must load after MSW patched WebSocket (mocks start before render).
    // Also keeps socket.io-client out of the main bundle.
    void import('socket.io-client').then(({ io }) => {
      if (cancelled) return
      const s = io(SOCKET_URL, {
        transports: ['websocket'],
        auth: token ? { token } : {},
        reconnectionDelay: 500,
        reconnectionDelayMax: 3000,
        timeout: 5000,
      })
      s.on('connect', onConnect)
      s.on('disconnect', onDisconnect)
      s.on('connect_error', onConnectError)
      s.on(NFT_UPDATED, onNft)
      s.on(ORDER_UPDATED, onOrder)
      socket = s
    })

    return () => {
      cancelled = true
      if (socket) {
        socket.off('connect', onConnect)
        socket.off('disconnect', onDisconnect)
        socket.off('connect_error', onConnectError)
        socket.off(NFT_UPDATED, onNft)
        socket.off(ORDER_UPDATED, onOrder)
        socket.disconnect()
      }
      setStatus('connecting')
    }
  }, [qc, token, userId])

  return (
    <>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="realtime-announcer"
        data-seq={announcement.seq}
      >
        {/* Alternating zero-width suffix: repeating the same text is announced again. */}
        {announcement.text + (announcement.seq % 2 ? '' : ZERO_WIDTH_SPACE)}
      </div>
      {/* Readable on demand; changes that matter are announced by the alert below. */}
      <span
        role="status"
        aria-live="off"
        className="sr-only"
        data-testid="realtime-status"
        data-status={status}
      >
        Tempo real: {STATUS_LABEL[status]}
      </span>
      {STATUS_WARNING[status] ? (
        <div
          role="alert"
          className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-surface-dark px-4 py-2 text-xs text-text-primary shadow-fab"
        >
          <WifiOff className="size-4 text-text-accent" aria-hidden="true" />
          {STATUS_WARNING[status]}
        </div>
      ) : null}
    </>
  )
}
