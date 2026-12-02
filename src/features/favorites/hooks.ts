import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import {
  NftSummarySchema,
  type FavoritesResponse,
  type Nft,
  type NftSummary,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { useSession } from '@/shared/session'

import { favoritesQuery, setFavorite } from './api'

interface Toggle {
  userId: string
  nft: NftSummary
  favorited: boolean
}

function apply(old: FavoritesResponse | undefined, nft: NftSummary, favorited: boolean) {
  if (!old) return old
  const others = old.items.filter((i) => i.id !== nft.id)
  return { ...old, items: favorited ? [nft, ...others] : others }
}

/** Optimistic toggle: the heart and the favorites page change at once and roll back on failure. */
function useToggleFavorite(mutationKey: readonly unknown[]) {
  const qc = useQueryClient()
  const keyOf = (v: Toggle) => queryKeys.user(v.userId).favorites()
  return useMutation({
    mutationKey,
    mutationFn: (v: Toggle) => setFavorite(v.nft.id, v.favorited),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: keyOf(v) })
      const index =
        qc.getQueryData<FavoritesResponse>(keyOf(v))?.items.findIndex((i) => i.id === v.nft.id) ??
        -1
      qc.setQueryData<FavoritesResponse>(keyOf(v), (old) => apply(old, v.nft, v.favorited))
      return { index }
    },
    onSuccess: (_data, v) => {
      toast.success(
        v.favorited ? `${v.nft.name} foi para os favoritos.` : `${v.nft.name} saiu dos favoritos.`,
      )
    },
    onError: (error, v, context) => {
      // Undoes only this item (same position), so a concurrent toggle of another NFT survives.
      qc.setQueryData<FavoritesResponse>(keyOf(v), (old) => {
        if (!old) return old
        const items = old.items.filter((i) => i.id !== v.nft.id)
        if (!v.favorited && context) items.splice(Math.max(context.index, 0), 0, v.nft)
        return { ...old, items }
      })
      toast.error(
        v.favorited
          ? `Não foi possível favoritar ${v.nft.name}.`
          : `Não foi possível remover ${v.nft.name} dos favoritos.`,
        { description: `${error.message} Tente novamente.` },
      )
    },
    onSettled: (_data, _error, v) => {
      // With other toggles in flight, only the last one refetches (no flicker).
      if (qc.isMutating({ mutationKey: keyOf(v) }) === 1) {
        return qc.invalidateQueries({ queryKey: keyOf(v) })
      }
    },
  })
}

export function useFavorite(nft: NftSummary | Nft) {
  const router = useRouter()
  const { session, status, retry } = useSession()
  const userId = session?.user.id ?? null
  const favorites = useQuery(favoritesQuery(userId))
  const mutationKey = [...queryKeys.user(userId ?? 'visitor').favorites(), nft.id]
  // Until the session and the list are known, the heart cannot tell its own state.
  const loading = status === 'pending' || (userId !== null && favorites.isPending)
  const busy = useIsMutating({ mutationKey }) > 0 || loading
  const mutation = useToggleFavorite(mutationKey)
  const isFavorite = favorites.data?.items.some((i) => i.id === nft.id) ?? false

  const toggle = () => {
    if (busy) return
    if (status === 'error') {
      toast.error('Não foi possível confirmar sua sessão.', { description: 'Tentando de novo…' })
      void retry()
      return
    }
    if (!userId) {
      toast('Entre para favoritar', {
        description: 'Seus favoritos ficam salvos na sua conta.',
        action: {
          label: 'Entrar',
          onClick: () =>
            void router.navigate({
              to: '/login',
              search: { redirect: router.state.location.href },
            }),
        },
      })
      return
    }
    if (!favorites.data) {
      if (favorites.isError) {
        toast.error('Não foi possível carregar seus favoritos.', {
          description: 'Tentando de novo…',
        })
        void favorites.refetch()
      }
      return
    }
    // `parse` keeps only the summary fields (the detail screen passes the full NFT).
    mutation.mutate({ userId, nft: NftSummarySchema.parse(nft), favorited: !isFavorite })
  }

  return { isFavorite, busy, toggle }
}
