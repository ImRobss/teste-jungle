import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import { apiPaths, CartSchema, type AddCartItemRequest } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { useSession } from '@/shared/session'

import { addToGuestCart } from './guest-cart'
import { saveCart } from './save-cart'

interface AddToCart {
  line: AddCartItemRequest
  /** Availability/per-order limit of the edition (visitor cart; the API checks it when logged in). */
  limit: number
}

/** Server cart when logged in; device cart for visitors. */
export function useAddToCart() {
  const qc = useQueryClient()
  const { session, status } = useSession()
  const userId = session?.user.id ?? null

  const mutation = useMutation({
    mutationFn: async ({ line, limit }: AddToCart) => {
      if (status === 'error') {
        throw new Error('Não foi possível confirmar sua sessão. Verifique a conexão.')
      }
      if (!session) {
        if (!addToGuestCart(line, limit)) {
          throw new Error(`O limite desta edição é ${limit}, contando o que já está no carrinho.`)
        }
        return
      }
      const res = await apiClient.post(apiPaths.cartItems, line)
      saveCart(qc, session, CartSchema.parse(res.data))
    },
    onSuccess: async () => {
      // Also the cart: a read that started before this answer may land after it.
      if (userId) await qc.invalidateQueries({ queryKey: queryKeys.user(userId).cart() })
    },
    onError: (_error, { line }) =>
      // Over stock: show the current availability.
      qc.invalidateQueries({ queryKey: queryKeys.nft.detail(line.nftId) }),
  })
  return { mutate: mutation.mutate, busy: mutation.isPending || status === 'pending' }
}
