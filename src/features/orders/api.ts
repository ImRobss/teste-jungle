import { queryOptions } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  IDEMPOTENCY_HEADER,
  OrderSchema,
  TERMINAL_ORDER_STATUSES,
  type CreateOrderRequest,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

/** `order.updated` is what moves the order; this only covers an event that never arrived. */
const PENDING_POLL_MS = 15_000

export const orderQuery = (userId: string, orderId: string) =>
  queryOptions({
    queryKey: queryKeys.user(userId).order(orderId),
    queryFn: async ({ signal }) => {
      const res = await apiClient.get(apiPaths.order(orderId), { signal })
      return OrderSchema.parse(res.data)
    },
    refetchInterval: ({ state }) =>
      state.data && !TERMINAL_ORDER_STATUSES.includes(state.data.status) ? PENDING_POLL_MS : false,
  })

/** The same key with the same body always answers the same order. */
export async function placeOrder(key: string, body: CreateOrderRequest) {
  const res = await apiClient.post(apiPaths.orders, body, {
    headers: { [IDEMPOTENCY_HEADER]: key },
  })
  return OrderSchema.parse(res.data)
}
