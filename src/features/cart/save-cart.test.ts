import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it } from 'vitest'

import { queryKeys } from '@/shared/query/keys'
import { sessionToken, type Session } from '@/shared/session'

import { saveCart } from './save-cart'

const session: Session = {
  token: 'a',
  user: { id: 'u_a', username: 'a', displayName: 'A', email: 'a@x.dev', avatarUrl: null },
}
const cart = { items: [], version: 1, updatedAt: '2026-12-02T00:00:00.000Z' }
const key = queryKeys.user('u_a').cart()

afterEach(() => sessionToken.clear())

describe('saveCart', () => {
  it('caches the cart of the current session', () => {
    const qc = new QueryClient()
    sessionToken.set('a')
    saveCart(qc, session, cart)
    expect(qc.getQueryData(key)).toEqual(cart)
  })

  it.each([null, 'b'])('drops a response that arrives after logout/user switch (%s)', (token) => {
    const qc = new QueryClient()
    if (token) sessionToken.set(token)
    saveCart(qc, session, cart)
    expect(qc.getQueryData(key)).toBeUndefined()
  })
})
