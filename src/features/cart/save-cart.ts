import type { QueryClient } from '@tanstack/react-query'

import type { Cart } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, type Session } from '@/shared/session'

/**
 * Caches the cart of a mutation response, unless the session ended while it was in flight: that
 * would bring a previous user's private data back into the cache.
 */
export function saveCart(qc: QueryClient, session: Session, cart: Cart) {
  if (!isCurrentSession(session)) return
  qc.setQueryData(queryKeys.user(session.user.id).cart(), cart)
}
