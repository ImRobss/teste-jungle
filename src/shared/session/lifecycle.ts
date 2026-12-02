import type { QueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

import { queryKeys, storageKeys } from '@/shared/query/keys'

import type { Session } from './index'
import { sessionToken } from './token'

/**
 * Bumped whenever the whole cache is cleared. The root layout uses it as a React `key`:
 * `queryClient.clear()` detaches mounted observers, so the tree has to mount again. That also
 * unmounts the realtime provider, which removes its listeners and disconnects the socket.
 */
let epoch = 0
const listeners = new Set<() => void>()

function bumpEpoch() {
  epoch += 1
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSessionEpoch = () => useSyncExternalStore(subscribe, () => epoch)

/** Drops the private storage (`storageKeys.user`) of everyone but `keepUserId`. */
function clearPrivateStorage(keepUserId: string | null) {
  const keep = keepUserId ? storageKeys.user(keepUserId, '') : null
  try {
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of Object.keys(storage)) {
        if (!key.startsWith(storageKeys.userPrefix)) continue
        if (keep === null || !key.startsWith(keep)) storage.removeItem(key)
      }
    }
  } catch {
    // Storage blocked: there is nothing private in it.
  }
}

function clearCache(qc: QueryClient, session: Session | null) {
  qc.clear()
  qc.setQueryData(queryKeys.session(), session)
  bumpEpoch()
}

/** Login or registration succeeded. The route guards read the cached session at once. */
export async function startSession(qc: QueryClient, session: Session) {
  sessionToken.set(session.token)
  clearPrivateStorage(session.user.id)
  // A session check already in flight (previous token) must not overwrite this one.
  await qc.cancelQueries({ queryKey: queryKeys.session() })
  if (qc.getQueryData<Session | null>(queryKeys.session())) {
    clearCache(qc, session)
    return
  }
  qc.removeQueries({ queryKey: queryKeys.private() })
  qc.setQueryData(queryKeys.session(), session)
}

/** Logout: token, cache, private storage and (through the epoch) the socket. */
export function endSession(qc: QueryClient) {
  sessionToken.clear()
  clearPrivateStorage(null)
  clearCache(qc, null)
}

/** Another tab logged in, out or switched users: forget everything and check the new token. */
export function watchOtherTabs(qc: QueryClient, onChange: () => void) {
  return sessionToken.onExternalChange(() => {
    qc.clear()
    bumpEpoch()
    onChange()
  })
}
