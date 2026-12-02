import { z } from 'zod'

import { EthSchema, IdSchema, VersionSchema } from './common'
import { OrderStatusSchema } from './order'

/**
 * Socket.IO events. Every event has a stable `eventId` (dedupe), the affected `resource`
 * and the resource `version` after the change (clients ignore `version <= current`).
 */
export const NFT_UPDATED = 'nft.updated'
export const ORDER_UPDATED = 'order.updated'

export const NftUpdatedEventSchema = z.object({
  eventId: IdSchema,
  type: z.literal(NFT_UPDATED),
  resource: z.object({ type: z.literal('nft'), id: IdSchema }),
  version: VersionSchema,
  emittedAt: z.string(),
  data: z.object({
    name: z.string(),
    price: EthSchema,
    compareAtPrice: EthSchema.nullable(),
    available: z.number().int().nonnegative(),
    editions: z.array(z.object({ id: IdSchema, available: z.number().int().nonnegative() })),
  }),
})
export type NftUpdatedEvent = z.infer<typeof NftUpdatedEventSchema>

export const OrderUpdatedEventSchema = z.object({
  eventId: IdSchema,
  type: z.literal(ORDER_UPDATED),
  resource: z.object({ type: z.literal('order'), id: IdSchema }),
  version: VersionSchema,
  emittedAt: z.string(),
  /** Owner. Clients drop events whose userId is not the current session user. */
  userId: IdSchema,
  data: z.object({
    status: OrderStatusSchema,
    txHash: z.string().nullable(),
    explorerUrl: z.string().nullable(),
    rejectionReason: z.string().nullable(),
  }),
})
export type OrderUpdatedEvent = z.infer<typeof OrderUpdatedEventSchema>

export type RealtimeEvent = NftUpdatedEvent | OrderUpdatedEvent
