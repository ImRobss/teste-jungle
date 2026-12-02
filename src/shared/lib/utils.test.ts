import { describe, expect, it } from 'vitest'

import { cn } from './utils'

describe('cn (tailwind-merge with Kurio tokens)', () => {
  it('keeps custom font sizes next to text colors', () => {
    expect(cn('text-h1', 'text-primary')).toBe('text-h1 text-primary')
    expect(cn('text-sm', 'text-display')).toBe('text-display')
  })

  it('lets custom radius and shadow tokens override defaults', () => {
    expect(cn('rounded-md', 'rounded-card')).toBe('rounded-card')
    expect(cn('shadow-lg', 'shadow-fab')).toBe('shadow-fab')
  })
})
