import type { RealtimeEvent } from '@/shared/contracts'

/**
 * Decides whether a realtime event should be applied:
 *  - duplicates (same `eventId`) are dropped — bounded memory of recent ids;
 *  - stale events (`version <= last applied version` of the same resource) are dropped,
 *    so a late/out-of-order event never regresses newer state.
 * `observe()` lets REST data raise the known version (e.g. after a refetch).
 */
export function createEventGuard(maxIds = 500) {
  const seen = new Set<string>()
  const versions = new Map<string, number>()
  const key = (type: string, id: string) => `${type}:${id}`

  return {
    accept(event: Pick<RealtimeEvent, 'eventId' | 'version' | 'resource'>): boolean {
      if (seen.has(event.eventId)) return false
      seen.add(event.eventId)
      if (seen.size > maxIds) {
        const oldest = seen.values().next().value
        if (oldest !== undefined) seen.delete(oldest)
      }
      const k = key(event.resource.type, event.resource.id)
      const current = versions.get(k) ?? -1
      if (event.version <= current) return false
      versions.set(k, event.version)
      return true
    },

    observe(type: string, id: string, version: number) {
      const k = key(type, id)
      if (version > (versions.get(k) ?? -1)) versions.set(k, version)
    },

    versionOf: (type: string, id: string) => versions.get(key(type, id)),

    clear() {
      seen.clear()
      versions.clear()
    },
  }
}

export type EventGuard = ReturnType<typeof createEventGuard>
