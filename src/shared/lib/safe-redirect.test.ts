import { describe, expect, it } from 'vitest'

import { isSafeRedirect } from './safe-redirect'

describe('isSafeRedirect', () => {
  it.each(['/', '/favoritos', '/?q=a&page=2#catalogo', '/nft/kurio-042'])('accepts %j', (path) => {
    expect(isSafeRedirect(path)).toBe(true)
  })

  it.each([
    '//evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    'https://evil.com',
    'x',
    '',
  ])('rejects %j', (path) => {
    expect(isSafeRedirect(path)).toBe(false)
  })
})
