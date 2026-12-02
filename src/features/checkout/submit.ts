import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { placeOrder } from '@/features/orders/api'
import { readAttempt, writeAttempt, type Attempt } from '@/features/orders/attempt'
import { ApiRequestError } from '@/shared/api'
import type { CreateOrderRequest, Order } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, type Session } from '@/shared/session'

import { writeDraft } from './schema'

/**
 * The API answered that no order was created. Anything else (no answer, 5xx, session over) may
 * hide an order: the attempt is kept and only ever resent with the same key.
 */
function wasRefused(error: unknown): boolean {
  if (!(error instanceof ApiRequestError)) return false
  return error.status >= 400 && error.status < 500 && ![401, 408, 429].includes(error.status)
}

export function useSubmitOrder(session: Session) {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const userId = session.user.id
  const place = useMutation({
    mutationFn: ({ key, body }: Attempt) => placeOrder(key, body),
  })
  // A ref, not state: two clicks in the same frame must not both get through.
  const locked = useRef(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const run = async (task: () => Promise<void>) => {
    if (locked.current) return
    locked.current = true
    setSending(true)
    setError(null)
    try {
      await task()
    } catch (cause) {
      setError(cause instanceof Error ? cause : new Error(String(cause)))
    } finally {
      locked.current = false
      setSending(false)
    }
  }

  const send = async (attempt: Attempt) => {
    try {
      const order = await place.mutateAsync(attempt)
      if (!isCurrentSession(session)) return
      writeAttempt(userId, { ...attempt, orderId: order.id })
      writeDraft(userId, null)
      const queryKey = queryKeys.user(userId).order(order.id)
      qc.setQueryData<Order>(queryKey, (old) => (old && old.version >= order.version ? old : order))
      // The order may have moved on before its id was known here (its event had nothing to update).
      void qc.invalidateQueries({ queryKey })
      await navigate({ to: '/pedido/$orderId', params: { orderId: order.id }, replace: true })
    } catch (cause) {
      if (wasRefused(cause)) {
        // Another tab may have started its own attempt meanwhile.
        if (readAttempt(userId)?.key === attempt.key) writeAttempt(userId, null)
        // Price, stock, coupon or fee changed: show what the API has now.
        void qc.invalidateQueries({ queryKey: queryKeys.user(userId).cart() })
        void qc.invalidateQueries({ queryKey: queryKeys.user(userId).quotes() })
      }
      throw cause
    }
  }

  return {
    sending,
    error,
    clearError: () => setError(null),
    /** Runs `prepare` (requote) under the same lock; `null` = do not send. */
    submit: (prepare: () => Promise<CreateOrderRequest | null>) =>
      run(async () => {
        const body = await prepare()
        if (!body) return
        // The session changed while requoting: the request would go out with another account's token.
        if (!isCurrentSession(session)) return
        // Another tab is already buying this cart: follow that attempt instead.
        if (readAttempt(userId)) return
        const attempt: Attempt = { key: crypto.randomUUID(), body, orderId: null }
        // Before the request: a refresh in the middle of it finds the same key.
        writeAttempt(userId, attempt)
        await send(attempt)
      }),
    resume: (attempt: Attempt) => run(() => send(attempt)),
  }
}

export type SubmitOrder = ReturnType<typeof useSubmitOrder>
