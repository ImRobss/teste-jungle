import { queryOptions } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  WalletSchema,
  WalletsResponseSchema,
  type CreateWalletRequest,
  type UpdateWalletRequest,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

export const walletsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.user(userId).wallets(),
    queryFn: async ({ signal }) => {
      const res = await apiClient.get(apiPaths.wallets, { signal })
      return WalletsResponseSchema.parse(res.data)
    },
  })

export async function createWallet(body: CreateWalletRequest) {
  const res = await apiClient.post(apiPaths.wallets, body)
  return WalletSchema.parse(res.data)
}

export async function updateWallet(id: string, body: UpdateWalletRequest) {
  const res = await apiClient.patch(apiPaths.wallet(id), body)
  return WalletSchema.parse(res.data)
}
