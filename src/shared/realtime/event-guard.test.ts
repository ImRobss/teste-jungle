import { describe, expect, it } from 'vitest'

import { createEventGuard } from './event-guard'

const ev = (eventId: string, id: string, version: number) => ({
  eventId,
  version,
  resource: { type: 'nft' as const, id },
})

describe('createEventGuard', () => {
  it('accepts newer versions in order', () => {
    const g = createEventGuard()
    expect(g.accept(ev('a', 'n1', 2))).toBe(true)
    expect(g.accept(ev('b', 'n1', 3))).toBe(true)
  })

  it('drops duplicates by eventId', () => {
    const g = createEventGuard()
    expect(g.accept(ev('a', 'n1', 2))).toBe(true)
    expect(g.accept(ev('a', 'n1', 2))).toBe(false)
  })

  it('never regresses: drops equal or older versions with a new id', () => {
    const g = createEventGuard()
    g.accept(ev('a', 'n1', 5))
    expect(g.accept(ev('b', 'n1', 4))).toBe(false)
    expect(g.accept(ev('c', 'n1', 5))).toBe(false)
    expect(g.versionOf('nft', 'n1')).toBe(5)
  })

  it('tracks versions per resource', () => {
    const g = createEventGuard()
    g.accept(ev('a', 'n1', 5))
    expect(g.accept(ev('b', 'n2', 1))).toBe(true)
  })

  it('respects versions observed from REST', () => {
    const g = createEventGuard()
    g.observe('nft', 'n1', 7)
    expect(g.accept(ev('a', 'n1', 6))).toBe(false)
    expect(g.accept(ev('b', 'n1', 8))).toBe(true)
  })

  it('keeps a bounded id memory', () => {
    const g = createEventGuard(2)
    g.accept(ev('a', 'n1', 1))
    g.accept(ev('b', 'n2', 1))
    g.accept(ev('c', 'n3', 1))
    // "a" was evicted, but its version still blocks the replay.
    expect(g.accept(ev('a', 'n1', 1))).toBe(false)
  })
})
