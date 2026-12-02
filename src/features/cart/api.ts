import { queryOptions } from '@tanstack/react-query'
import { toast } from 'sonner'
import { z } from 'zod'

import { ApiRequestError, apiClient } from '@/shared/api'
import {
  apiPaths,
  CartSchema,
  IDEMPOTENCY_HEADER,
  LineRefSchema,
  MergeCartResponseSchema,
  QuoteSchema,
  type Cart,
  type LineRef,
  type QuoteRequest,
} from '@/shared/contracts'
import { parseJson, readStored, writeStored } from '@/shared/lib/stored-value'
import { queryKeys, storageKeys } from '@/shared/query/keys'

import { readCoupon, writeCoupon } from './coupon'
import { lineKey, readGuestCart, writeGuestCart } from './guest-cart'

async function getCart(signal: AbortSignal): Promise<Cart> {
  const res = await apiClient.get(apiPaths.cart, { signal })
  return CartSchema.parse(res.data)
}

const PendingMergeSchema = z.object({ key: z.string(), userId: z.string(), items: z.string() })

/**
 * What to send, and its key. A batch whose response was lost is replayed as it was, with the same
 * key: the API may have applied it, and items added since then go in a batch of their own.
 */
function mergeBatch(userId: string, lines: LineRef[]): { key: string; lines: LineRef[] } {
  const storageKey = storageKeys.guest('merge')
  const items = JSON.stringify(lines)
  const pending = PendingMergeSchema.safeParse(parseJson(readStored(storageKey)))
  if (pending.success && pending.data.userId === userId) {
    const sent = z.array(LineRefSchema).safeParse(parseJson(pending.data.items))
    const current = new Map(lines.map((l) => [lineKey(l), l.quantity]))
    // The visitor removed something meanwhile: the old batch no longer says what they want.
    if (sent.success && sent.data.every((l) => (current.get(lineKey(l)) ?? 0) >= l.quantity)) {
      return { key: pending.data.key, lines: sent.data }
    }
  }
  const key = crypto.randomUUID()
  writeStored(storageKey, JSON.stringify({ key, userId, items }))
  return { key, lines }
}

async function mergeGuestCart(userId: string, guestLines: LineRef[]): Promise<Cart> {
  const { key, lines } = mergeBatch(userId, guestLines)
  // No signal: once sent, the merge must be followed to the end.
  const res = await apiClient.post(
    apiPaths.cartMerge,
    { items: lines },
    { headers: { [IDEMPOTENCY_HEADER]: key } },
  )
  const { cart, adjusted } = MergeCartResponseSchema.parse(res.data)
  // Only what was sent: another tab may have added something meanwhile.
  const sent = new Map(lines.map((l) => [lineKey(l), l.quantity]))
  writeGuestCart(
    readGuestCart().flatMap((l) => {
      const quantity = l.quantity - (sent.get(lineKey(l)) ?? 0)
      return quantity > 0 ? [{ ...l, quantity }] : []
    }),
  )
  writeStored(storageKeys.guest('merge'), null)
  const coupon = readCoupon(null)
  if (coupon) {
    if (!readCoupon(userId)) writeCoupon(userId, coupon)
    writeCoupon(null, null)
  }
  if (adjusted.length) {
    toast.warning('Alguns itens do seu carrinho foram ajustados.', {
      description: 'A quantidade pedida passava do disponível ou do limite por pedido.',
    })
  }
  return cart
}

/** Server cart. The first read after a login also brings the visitor's items along. */
export const cartQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.user(userId).cart(),
    queryFn: async ({ signal }) => {
      const lines = readGuestCart()
      if (lines.length === 0) return getCart(signal)
      try {
        const cart = await mergeGuestCart(userId, lines)
        // After a replayed batch, what was added since then is still on the device.
        const rest = readGuestCart()
        return rest.length > 0 ? await mergeGuestCart(userId, rest) : cart
      } catch (error) {
        const refused =
          error instanceof ApiRequestError && (error.status === 400 || error.status === 422)
        if (!refused) throw error
        // The API will never accept these lines: do not lock the account's cart because of them.
        writeGuestCart([])
        toast.error('Os itens deste dispositivo não puderam ir para a sua conta.')
        return getCart(signal)
      }
    },
  })

export async function postQuote(body: QuoteRequest, signal?: AbortSignal) {
  const res = await apiClient.post(apiPaths.quote, body, signal ? { signal } : {})
  return QuoteSchema.parse(res.data)
}

/** `null` user = visitor. A quote is a read: it prices the cart and reserves nothing. */
export const quoteQuery = (userId: string | null, input: QuoteRequest) => {
  const queryKey: readonly unknown[] =
    userId === null
      ? queryKeys.guestQuote.detail({ ...input })
      : queryKeys.user(userId).quote({ ...input })
  return queryOptions({
    queryKey,
    queryFn: ({ signal }) => postQuote(input, signal),
    enabled: input.items.length > 0,
    // Keeps the totals on screen while requoting, but never those of someone else.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === queryKey[1] ? previous : undefined,
  })
}
