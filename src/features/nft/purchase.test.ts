import { describe, expect, it } from 'vitest'

import { clampQuantity, editionLimit, pickEdition } from './purchase'

const a = { id: 'a', label: '1/1', supply: 1, available: 0 }
const b = { id: 'b', label: '1/10', supply: 10, available: 4 }

describe('purchase rules', () => {
  it('limits by stock and by order', () => {
    expect(editionLimit({ maxPerOrder: 10 }, b)).toBe(4)
    expect(editionLimit({ maxPerOrder: 2 }, b)).toBe(2)
    expect(clampQuantity(9, 4)).toBe(4)
    expect(clampQuantity(1, 0)).toBe(1)
  })

  it('starts on an edition in stock and keeps the chosen one if it sells out', () => {
    expect(pickEdition([a, b], null)).toBe(b)
    expect(pickEdition([a, b], 'a')).toBe(a)
    expect(pickEdition([a], null)).toBe(a)
  })
})
