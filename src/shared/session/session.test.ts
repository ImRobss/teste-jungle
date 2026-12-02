import { QueryClient } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiRequestError, apiClient } from '@/shared/api'
import { queryKeys } from '@/shared/query/keys'

import { sessionQuery } from './index'
import { sessionToken } from './token'

const unauthorized = () =>
  new ApiRequestError(401, { code: 'SESSION_EXPIRED', message: 'Sessão expirada.' })
const user = { id: 'u_b', username: 'b', displayName: 'B', email: 'b@x.dev', avatarUrl: null }

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const favorites = queryKeys.user('u_b').favorites()
  qc.setQueryData(favorites, { items: [], version: 1 })
  return { qc, favorites }
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionToken.clear()
})

describe('sessionQuery', () => {
  it('ends the session on 401: token and private cache are dropped', async () => {
    const { qc, favorites } = setup()
    sessionToken.set('old')
    vi.spyOn(apiClient, 'get').mockRejectedValue(unauthorized())
    expect(await qc.query(sessionQuery())).toBeNull()
    expect(sessionToken.get()).toBeNull()
    expect(qc.getQueryData(favorites)).toBeUndefined()
  })

  it('a late 401 of a previous token does not touch the new session', async () => {
    const { qc, favorites } = setup()
    sessionToken.set('old')
    vi.spyOn(apiClient, 'get')
      .mockImplementationOnce(() => {
        sessionToken.set('new')
        return Promise.reject(unauthorized())
      })
      .mockResolvedValueOnce({ data: { user, expiresAt: '2099-01-01T00:00:00.000Z' } })
    expect(await qc.query(sessionQuery())).toEqual({ token: 'new', user })
    expect(sessionToken.get()).toBe('new')
    expect(qc.getQueryData(favorites)).toBeDefined()
  })

  it('a transient failure keeps the token and is not a visitor', async () => {
    const { qc } = setup()
    sessionToken.set('t')
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new ApiRequestError(503, { code: 'UNAVAILABLE', message: 'Indisponível.' }),
    )
    await expect(qc.query(sessionQuery())).rejects.toThrow('Indisponível.')
    expect(sessionToken.get()).toBe('t')
    expect(qc.getQueryData(queryKeys.session())).toBeUndefined()
  })
})
