import { toSocketIo } from '@mswjs/socket.io-binding'
import { ws } from 'msw'

import { NFT_UPDATED, ORDER_UPDATED, type RealtimeEvent } from '@/shared/contracts'
import { SOCKET_URL } from '@/shared/realtime/config'

import { db, type MockEvent } from '../db'

/**
 * Socket.IO server simulated with MSW WebSocket interception + @mswjs/socket.io-binding.
 *
 * The binding answers the Engine.IO/Socket.IO handshake and encodes events, but has no
 * rooms, broadcast or heartbeat. This module adds:
 *  - a connection registry with per-user "rooms" (order.updated goes only to the owner);
 *  - token auth read from the client's CONNECT packet (`auth: { token }`): invalid or
 *    expired tokens get CONNECT_ERROR and are closed; no token = guest (public events only);
 *  - server pings so the client's ping timeout (25 s + 5 s) never fires;
 *  - drop/restore controls to simulate a connection loss (reconnect + REST reconciliation).
 * Limitations: websocket transport only (no long-polling), browser only, no real server.
 */

// Socket.IO connects to `${SOCKET_URL}/socket.io/?EIO=4&transport=websocket`. MSW strips the
// `/socket.io/` path prefix before matching, so the link is the bare server URL.
const link = ws.link(SOCKET_URL)

const PING_INTERVAL_MS = 20_000

interface Peer {
  id: number
  userId: string | null
  close: () => void
  emit: (event: string, payload: unknown) => void
}

const peers = new Set<Peer>()
let nextId = 1
let dropped = false

/** Last events by id, for `emitDuplicate`. */
const recent = new Map<string, RealtimeEvent>()
let lastEventId: string | null = null

function remember(event: RealtimeEvent) {
  recent.set(event.eventId, event)
  lastEventId = event.eventId
  if (recent.size > 100) {
    const oldest = recent.keys().next().value
    if (oldest) recent.delete(oldest)
  }
}

function deliver(event: RealtimeEvent) {
  for (const peer of peers) {
    if (event.type === ORDER_UPDATED && peer.userId !== event.userId) continue
    peer.emit(event.type, event)
  }
}

function broadcast(e: MockEvent) {
  remember(e.event)
  deliver(e.event)
}

export const socketHandlers = [
  link.addEventListener('connection', (connection) => {
    const { client } = connection
    if (dropped) {
      // Simulated outage: refuse like a real failed handshake ("error" then "close"), so the
      // Socket.IO manager schedules the next retry instead of waiting for its connect timeout.
      const raw: unknown = Reflect.get(client, 'socket')
      if (raw instanceof EventTarget) raw.dispatchEvent(new Event('error'))
      client.close()
      return
    }

    const io = toSocketIo(connection)
    const peer: Peer = {
      id: nextId++,
      userId: null,
      close: () => client.close(),
      emit: (event, payload) => io.client.emit(event, payload),
    }
    peers.add(peer)

    client.addEventListener('message', (message) => {
      const data = message.data
      // Socket.IO CONNECT packet for the main namespace: "40" + optional JSON auth payload.
      if (typeof data !== 'string' || !data.startsWith('40')) return
      let token: unknown
      try {
        token =
          data.length > 2 ? (JSON.parse(data.slice(2)) as { token?: unknown }).token : undefined
      } catch {
        token = undefined
      }
      if (typeof token !== 'string') return
      const session = db.resolveToken(token)
      if (!session || session === 'expired') {
        client.send(
          `44${JSON.stringify({ message: session === 'expired' ? 'SESSION_EXPIRED' : 'UNAUTHENTICATED' })}`,
        )
        peers.delete(peer)
        client.close()
        return
      }
      peer.userId = session.user.id
    })

    const ping = setInterval(() => {
      client.send('2')
    }, PING_INTERVAL_MS)
    client.addEventListener('close', () => {
      clearInterval(ping)
      peers.delete(peer)
    })
  }),
]

let unsubscribe: (() => void) | null = null

/** Starts relaying db changes to connected clients. */
export function startSocketRelay() {
  unsubscribe?.()
  unsubscribe = db.subscribe(broadcast)
}

export const socketControl = {
  connections: () => [...peers].map((p) => ({ id: p.id, userId: p.userId })),

  /** Closes every connection and refuses new ones until `restoreConnection()`. */
  dropConnection() {
    dropped = true
    for (const peer of [...peers]) peer.close()
    peers.clear()
  },

  restoreConnection() {
    dropped = false
  },

  isDropped: () => dropped,

  /** Re-sends an already delivered event unchanged (clients must ignore it). */
  emitDuplicate(eventId?: string) {
    const id = eventId ?? lastEventId
    const event = id ? recent.get(id) : undefined
    if (!event) throw new Error('No event to duplicate')
    deliver(event)
    return event
  },

  /** Sends a new event with an older version for an NFT (clients must not regress). */
  emitStale(nftId: string) {
    const nft = db.getNft(nftId)
    const event: RealtimeEvent = {
      eventId: `evt_stale_${Date.now().toString(36)}`,
      type: NFT_UPDATED,
      resource: { type: 'nft', id: nft.id },
      version: Math.max(0, nft.version - 1),
      emittedAt: new Date().toISOString(),
      data: {
        name: nft.name,
        price: '0.01',
        compareAtPrice: null,
        available: nft.available,
        editions: nft.editions.map((e) => ({ id: e.id, available: e.available })),
      },
    }
    deliver(event)
    return event
  },
}
