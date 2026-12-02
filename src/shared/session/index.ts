import { queryOptions, useQuery } from '@tanstack/react-query'

import { ApiRequestError, apiClient } from '@/shared/api'
import { apiPaths, SessionResponseSchema, type User } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

import { sessionToken } from './token'

export interface Session {
  token: string
  user: User
}

/** `null` = visitor. A 401 ends the session: drops the token and every private cache entry. */
export const sessionQuery = () =>
  queryOptions({
    queryKey: queryKeys.session(),
    staleTime: 5 * 60_000,
    queryFn: async ({ client, signal }): Promise<Session | null> => {
      const token = sessionToken.get()
      if (!token) return null
      try {
        const res = await apiClient.get(apiPaths.session, { signal })
        return { token, user: SessionResponseSchema.parse(res.data).user }
      } catch (error) {
        if (!(error instanceof ApiRequestError) || error.status !== 401) throw error
        if (sessionToken.get() === token) sessionToken.clear()
        client.removeQueries({ queryKey: queryKeys.private() })
        return null
      }
    },
  })

export function useSession() {
  const query = useQuery(sessionQuery())
  return { session: query.data ?? null, isPending: query.isPending }
}
