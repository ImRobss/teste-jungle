/**
 * Socket.IO endpoint. With mocks on (default and in the deploy) nothing real is behind it:
 * MSW intercepts the WebSocket and @mswjs/socket.io-binding speaks the Socket.IO protocol.
 */
export const SOCKET_URL: string = import.meta.env.VITE_SOCKET_URL ?? 'wss://realtime.kurio.mock'
