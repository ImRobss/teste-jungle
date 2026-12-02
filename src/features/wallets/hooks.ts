import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { Wallet, WalletRole, WalletsResponse } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, type Session } from '@/shared/session'

import { createWallet, updateWallet } from './api'
import type { WalletFields } from './schema'

/** Creates the wallet of a role, or updates the one it already has (`version` = concurrency). */
export function useSaveWallet(session: Session, role: WalletRole, wallet: Wallet | undefined) {
  const qc = useQueryClient()
  const queryKey = queryKeys.user(session.user.id).wallets()
  return useMutation({
    mutationFn: (fields: WalletFields) =>
      wallet
        ? updateWallet(wallet.id, { ...fields, version: wallet.version })
        : createWallet({ ...fields, role }),
    onSuccess: async (saved) => {
      await qc.cancelQueries({ queryKey })
      if (!isCurrentSession(session)) return
      qc.setQueryData<WalletsResponse>(queryKey, (old) =>
        old ? { items: [...old.items.filter((w) => w.id !== saved.id), saved] } : old,
      )
    },
    // Also after a failure: a 409 means the list on screen is outdated.
    onSettled: () => void qc.invalidateQueries({ queryKey }),
  })
}
