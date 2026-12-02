export const DEFAULT_TIMEOUT_MS = 15_000

/** `VITE_API_TIMEOUT_MS`: positive integer in ms; anything else falls back to the default. */
export function parseTimeoutMs(raw: string | undefined): number {
  return raw !== undefined && /^[1-9]\d{0,6}$/.test(raw) ? Number(raw) : DEFAULT_TIMEOUT_MS
}
