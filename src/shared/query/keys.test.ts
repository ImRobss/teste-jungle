import { describe, expect, it } from 'vitest'

import { queryKeys, storageKeys } from './keys'

describe('queryKeys', () => {
  it('scopes every private key by userId', () => {
    const a = queryKeys.user('u1')
    const b = queryKeys.user('u2')
    for (const name of ['favorites', 'cart', 'orders', 'profile', 'wallets'] as const) {
      expect(a[name]().slice(0, 2)).toEqual(['user', 'u1'])
      expect(a[name]()).not.toEqual(b[name]())
    }
    expect(a.order('o1')).toEqual(['user', 'u1', 'orders', 'o1'])
  })

  it('nests user keys under user(id).all for bulk removal', () => {
    const u = queryKeys.user('u1')
    expect(u.cart().slice(0, u.all.length)).toEqual([...u.all])
  })

  it('includes every catalog param in the list key', () => {
    const params = { q: 'ape', page: 2, network: ['ethereum'] }
    expect(queryKeys.catalog.list(params)).toEqual(['catalog', 'list', params])
  })

  it('scopes private storage keys', () => {
    expect(storageKeys.user('u1', 'idempotency')).toBe('kurio:user:u1:idempotency')
  })
})
