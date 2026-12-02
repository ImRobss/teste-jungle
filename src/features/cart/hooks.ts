import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { nftQuery } from '@/features/nft/api'
import { clampQuantity } from '@/features/nft/purchase'
import { ApiRequestError, apiClient } from '@/shared/api'
import {
  apiPaths,
  CartSchema,
  type Cart,
  type CartItem,
  type LineRef,
  type Network,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, useSession, type Session } from '@/shared/session'

import { cartQuery, postQuote, quoteQuery } from './api'
import { useCoupon, writeCoupon } from './coupon'
import { lineKey, removeFromGuestCart, stepGuestQuantity, useGuestCart } from './guest-cart'
import { saveCart } from './save-cart'

export interface CartLine extends LineRef {
  key: string
  /** Server item id; `null` in the visitor cart. */
  itemId: string | null
  /** `null` when the NFT no longer exists. */
  nft: Omit<CartItem['nft'], 'version' | 'price'> | null
}

const isGone = (error: Error | null) => error instanceof ApiRequestError && error.status === 404

/** One cart for the screens: the account's when logged in, the device's for visitors. */
export function useCart() {
  const { session, status, retry } = useSession()
  const userId = session?.user.id ?? null
  const guestLines = useGuestCart()
  const isGuest = status === 'ready' && userId === null

  const server = useQuery({ ...cartQuery(userId ?? ''), enabled: userId !== null })
  const guestIds = isGuest ? [...new Set(guestLines.map((l) => l.nftId))] : []
  const details = useQueries({ queries: guestIds.map((id) => nftQuery(id)) })

  let lines: CartLine[] | undefined
  let error: Error | null = null
  if (userId !== null) {
    lines = server.data?.items.map((i) => ({ ...i, key: lineKey(i), itemId: i.id }))
    error = server.error
  } else if (isGuest) {
    error = details.find((d) => !d.data && d.isError && !isGone(d.error))?.error ?? null
    if (details.every((d) => d.data !== undefined || isGone(d.error))) {
      lines = guestLines.map((l): CartLine => {
        const nft = details[guestIds.indexOf(l.nftId)]?.data
        const edition = nft?.editions.find((e) => e.id === l.editionId)
        const display =
          nft && edition
            ? {
                name: nft.name,
                tokenId: nft.tokenId,
                image: nft.image,
                editionLabel: edition.label,
                available: edition.available,
                maxPerOrder: nft.maxPerOrder,
              }
            : null
        return { ...l, key: lineKey(l), itemId: null, nft: display }
      })
    }
  } else if (status === 'error') {
    error = new Error('Não foi possível confirmar sua sessão. Verifique a conexão.')
  }

  return {
    session,
    userId,
    lines,
    error: lines ? null : error,
    retrying: server.isFetching || details.some((d) => d.isFetching),
    retry: () => {
      if (userId !== null) void server.refetch()
      else if (isGuest) for (const d of details) void d.refetch()
      else void retry()
    },
  }
}

/** Lines known right now, without loading anything else (header count, realtime warnings). */
export function useCartRefs(): (LineRef & { nft?: CartItem['nft'] })[] | undefined {
  const { session, status } = useSession()
  const userId = session?.user.id ?? null
  const guestLines = useGuestCart()
  const server = useQuery({ ...cartQuery(userId ?? ''), enabled: userId !== null })
  if (userId !== null) return server.data?.items
  return status === 'ready' ? guestLines : undefined
}

/** Totals of the lines, always from the API. A coupon that stopped being valid is taken off. */
export function useCartQuote(
  userId: string | null,
  lines: readonly CartLine[],
  network: Network = 'ethereum',
) {
  const couponCode = useCoupon(userId)
  const items = lines.map(({ nftId, editionId, quantity }) => ({ nftId, editionId, quantity }))
  const query = useQuery(quoteQuery(userId, { items, couponCode, network }))

  const refused =
    query.error instanceof ApiRequestError && query.error.code.startsWith('COUPON_')
      ? query.error.message
      : null
  useEffect(() => {
    if (refused === null) return
    writeCoupon(userId, null)
    toast.warning('O cupom foi removido.', { id: 'coupon-removed', description: refused })
  }, [refused, userId])

  return {
    items,
    couponCode,
    quote: query.data,
    /** The totals on screen may be outdated. */
    updating: query.isFetching || query.isPlaceholderData,
    error: refused === null ? query.error : null,
    refetch: query.refetch,
  }
}

export type CartQuote = ReturnType<typeof useCartQuote>

/** Checks a code with a real quote before keeping it. */
export function useApplyCoupon(userId: string | null, items: LineRef[], network: Network) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (couponCode: string) => postQuote({ items, couponCode, network }),
    onSuccess: (quote, couponCode) => {
      qc.setQueryData(quoteQuery(userId, { items, couponCode, network }).queryKey, quote)
      writeCoupon(userId, couponCode)
    },
  })
}

/** Every click counts, even the ones that happen before the previous quantity is rendered. */
interface Burst {
  /** Last quantity the server confirmed. */
  confirmed: number
  wanted: number
}

/** Changes run one at a time (`scope`) and show at once; only the last answer is kept. */
function useServerChange(session: Session | null) {
  const qc = useQueryClient()
  const key = queryKeys.user(session?.user.id ?? '').cart()
  const bursts = useRef(new Map<string, Burst>())
  const show = (itemId: string, quantity: number | undefined) => {
    if (quantity === undefined) return
    qc.setQueryData<Cart>(key, (old) =>
      old
        ? { ...old, items: old.items.map((i) => (i.id === itemId ? { ...i, quantity } : i)) }
        : old,
    )
  }
  const isLast = () => qc.isMutating({ mutationKey: key }) <= 1

  const mutation = useMutation({
    mutationKey: key,
    scope: { id: 'cart' },
    /** Quantity 0 removes the item. */
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      // Queued by a session that ended: it must not run with the next account's token.
      if (!session || !isCurrentSession(session)) throw new Error('A sessão mudou.')
      const path = apiPaths.cartItem(itemId)
      const res = await (quantity === 0
        ? apiClient.delete(path)
        : apiClient.patch(path, { quantity }))
      return CartSchema.parse(res.data)
    },
    onMutate: async ({ itemId, quantity }) => {
      if (quantity === 0) return
      // Cancelling puts back the data the read started from, so the quantity is shown again.
      await qc.cancelQueries({ queryKey: key })
      show(itemId, bursts.current.get(itemId)?.wanted)
    },
    onSuccess: (cart, { itemId, quantity }) => {
      const burst = bursts.current.get(itemId)
      if (burst) burst.confirmed = quantity
      if (session && isLast()) saveCart(qc, session, cart)
    },
    onError: (_error, { itemId }) => {
      if (isLast()) show(itemId, bursts.current.get(itemId)?.confirmed)
    },
    onSettled: () => {
      if (!isLast()) return
      bursts.current.clear()
      // Also after an error: the stock or the line changed meanwhile.
      void qc.invalidateQueries({ queryKey: key })
    },
  })

  return {
    remove: (itemId: string) => mutation.mutateAsync({ itemId, quantity: 0 }),
    step: (itemId: string, current: number, delta: number, limit: number) => {
      const burst = bursts.current.get(itemId) ?? { confirmed: current, wanted: current }
      const quantity = clampQuantity(burst.wanted + delta, limit)
      bursts.current.set(itemId, { ...burst, wanted: quantity })
      show(itemId, quantity)
      return mutation.mutateAsync({ itemId, quantity })
    },
  }
}

export function useChangeCart(session: Session | null) {
  const server = useServerChange(session)
  const run = (title: string, guest: () => void, remote: () => Promise<unknown>) => {
    const task = session ? remote() : Promise.resolve().then(guest)
    return task.catch((error: unknown) => {
      toast.error(title, { description: error instanceof Error ? error.message : undefined })
      throw error
    })
  }
  return {
    setQuantity: (line: CartLine, quantity: number, limit: number) => {
      const delta = quantity - line.quantity
      run(
        'Não foi possível alterar a quantidade.',
        () => stepGuestQuantity(line.key, delta, limit),
        () => server.step(line.itemId ?? '', line.quantity, delta, limit),
      ).catch(() => undefined)
    },
    remove: (line: CartLine, onDone: () => void) => {
      run(
        'Não foi possível remover o item.',
        () => removeFromGuestCart(line.key),
        () => server.remove(line.itemId ?? ''),
      ).then(onDone, () => undefined)
    },
  }
}
