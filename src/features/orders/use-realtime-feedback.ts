import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import type { CartItem, LineRef, NftUpdatedEvent, OrderUpdatedEvent } from '@/shared/contracts'

import { compare } from '@/shared/money'

import { finishOrder } from './attempt'

type Line = LineRef & { nft?: CartItem['nft'] }

/** Price, or stock below what is in the cart. Spare units going up and down are not news. */
function matters(line: Line, { data }: NftUpdatedEvent): boolean {
  const edition = data.editions.find((e) => e.id === line.editionId)
  if (!edition || edition.available < line.quantity) return true
  return !line.nft || compare(line.nft.price, data.price) !== 0
}

/**
 * Visible feedback for accepted socket events: the cart items wherever the user is, and the end
 * of an order when its page is not open. The cart and the checkout explain changes in place.
 */
export function useRealtimeFeedback(userId: string | null, cart: Line[] | undefined) {
  const qc = useQueryClient()
  const router = useRouter()
  return {
    onNftChange: (event: NftUpdatedEvent, message: string) => {
      const nftId = event.resource.id
      const { pathname } = router.state.location
      if (pathname === '/carrinho' || pathname === '/pagamento') return
      // The purchase being settled takes units out of the stock and, right after, of the cart.
      if (pathname.startsWith('/pedido/')) return
      if (!cart?.some((l) => l.nftId === nftId && matters(l, event))) return
      toast.warning(message, {
        id: `cart-change:${nftId}`,
        description: 'Este NFT está no seu carrinho. O resumo foi atualizado.',
        action: { label: 'Ver carrinho', onClick: () => void router.navigate({ to: '/carrinho' }) },
      })
    },
    onOrderChange: ({ resource, data }: OrderUpdatedEvent) => {
      if (!userId || data.status === 'pending') return
      finishOrder(qc, userId, resource.id, data.status)
      if (router.state.location.pathname === `/pedido/${resource.id}`) return
      const options = {
        id: `order:${resource.id}`,
        action: {
          label: 'Ver pedido',
          onClick: () =>
            void router.navigate({ to: '/pedido/$orderId', params: { orderId: resource.id } }),
        },
      }
      if (data.status === 'confirmed') toast.success('Seu pedido foi confirmado.', options)
      else toast.error('Seu pedido foi recusado.', options)
    },
  }
}
