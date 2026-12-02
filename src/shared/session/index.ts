import { queryOptions, useQuery, type QueryClient } from '@tanstack/react-query'

import { ApiRequestError, apiClient } from '@/shared/api'
import { apiPaths, SessionResponseSchema, type User } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

import { sessionToken } from './token'

export interface Session {
  token: string
  user: User
}

/**
 * `null` = visitor. A 401 ends the session: drops the token and every private cache entry.
 * An answer about a token that was replaced meanwhile is discarded (it belongs to a previous
 * session) and the current token is checked instead.
 */
async function resolveSession(client: QueryClient, signal: AbortSignal): Promise<Session | null> {
  const token = sessionToken.get()
  if (!token) return null
  const isCurrent = () => sessionToken.get() === token
  try {
    const res = await apiClient.get(apiPaths.session, { signal })
    if (!isCurrent()) return await resolveSession(client, signal)
    return { token, user: SessionResponseSchema.parse(res.data).user }
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) throw error
    if (!isCurrent()) return resolveSession(client, signal)
    sessionToken.clear()
    client.removeQueries({ queryKey: queryKeys.private() })
    return null
  }
}

export const sessionQuery = () =>
  queryOptions({
    queryKey: queryKeys.session(),
    staleTime: 5 * 60_000,
    queryFn: ({ client, signal }) => resolveSession(client, signal),
  })

/**
 * `session: null` only means "visitor" when `status` is `ready`. With `error` (network, 5xx) the
 * user may well be logged in: never treat it as a visitor.
 */
export function useSession() {
  // No refetch per mounted component (every heart uses this): a failure waits for `retry`.
  const query = useQuery({ ...sessionQuery(), retryOnMount: false })
  const status: 'ready' | 'error' | 'pending' =
    query.data !== undefined ? 'ready' : query.isError ? 'error' : 'pending'
  return {
    session: query.data ?? null,
    status,
    retry: query.refetch,
    retrying: query.isFetching,
  }
}

/** True while `session` is still the one in use (no logout or user switch since). */
export function isCurrentSession(session: Session): boolean {
  return sessionToken.get() === session.token
}

export { requireSession } from './guard'
export { startSession, useSessionEpoch, watchOtherTabs } from './lifecycle'
export { setLogoutGuard } from './logout-guard'
export { sessionToken } from './token'
export { useLogout } from './use-logout'
