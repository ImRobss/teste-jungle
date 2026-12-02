import type { QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { z } from 'zod'

import { writeCoupon } from '@/features/cart/coupon'
import { CreateOrderRequestSchema, IdSchema, type OrderStatus } from '@/shared/contracts'
import { parseJson, readStored, useStored, writeStored } from '@/shared/lib/stored-value'
import { queryKeys, storageKeys } from '@/shared/query/keys'

/**
 * The purchase in progress. Saved before the first request and kept until the order is terminal
 * (or refused), so any resend uses the same Idempotency-Key and the same body.
 */
const AttemptSchema = z.object({
  key: z.string().min(8),
  body: CreateOrderRequestSchema,
  /** `null` while no answer said whether the order exists. */
  orderId: IdSchema.nullable(),
})
export type Attempt = z.infer<typeof AttemptSchema>

const keyOf = (userId: string) => storageKeys.user(userId, 'order-attempt')

const parse = (raw: string | null): Attempt | null =>
  AttemptSchema.safeParse(parseJson(raw)).data ?? null

export const readAttempt = (userId: string) => parse(readStored(keyOf(userId)))

export function useAttempt(userId: string): Attempt | null {
  const raw = useStored(keyOf(userId))
  return useMemo(() => parse(raw), [raw])
}

export const writeAttempt = (userId: string, attempt: Attempt | null) =>
  writeStored(keyOf(userId), attempt && JSON.stringify(attempt))

/** Runs when an order is known to be terminal (event, refetch or resend); effects apply once. */
export function finishOrder(
  qc: QueryClient,
  userId: string,
  orderId: string,
  status: Exclude<OrderStatus, 'pending'>,
) {
  if (readAttempt(userId)?.orderId !== orderId) return
  writeAttempt(userId, null)
  if (status !== 'confirmed') return
  // The API took the purchased units out of the cart.
  writeCoupon(userId, null)
  void qc.invalidateQueries({ queryKey: queryKeys.user(userId).cart() })
}
