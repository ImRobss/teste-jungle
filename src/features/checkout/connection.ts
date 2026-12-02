import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  WalletConnectionResponseSchema,
  type ConnectWalletRequest,
  type WalletConnectionResponse,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, type Session } from '@/shared/session'

/** Simulated wallet connection: accepted, refused and ended by the API, never by the screen. */
export const connectionQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.user(userId).walletConnection(),
    queryFn: async ({ signal }) => {
      const res = await apiClient.get(apiPaths.walletConnection, { signal })
      return WalletConnectionResponseSchema.parse(res.data)
    },
  })

async function connect(body: ConnectWalletRequest) {
  const res = await apiClient.post(apiPaths.walletConnection, body)
  return WalletConnectionResponseSchema.parse(res.data)
}

async function disconnect() {
  const res = await apiClient.delete(apiPaths.walletConnection)
  return WalletConnectionResponseSchema.parse(res.data)
}

export function useConnection(session: Session) {
  const qc = useQueryClient()
  const { queryKey } = connectionQuery(session.user.id)
  const onSuccess = (data: WalletConnectionResponse) => {
    if (isCurrentSession(session)) qc.setQueryData(queryKey, data)
  }
  return {
    connect: useMutation({ mutationFn: connect, onSuccess }),
    disconnect: useMutation({ mutationFn: disconnect, onSuccess }),
  }
}
