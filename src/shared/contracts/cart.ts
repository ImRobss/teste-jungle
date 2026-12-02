import { z } from 'zod'

import {
  EthSchema,
  IdSchema,
  ImageSchema,
  IsoDateSchema,
  LineRefSchema,
  QuantitySchema,
  VersionSchema,
} from './common'

export const CartItemSchema = z.object({
  id: IdSchema,
  nftId: IdSchema,
  editionId: IdSchema,
  quantity: QuantitySchema,
  /** Display data resolved by the API at read time (not a price commitment: see /quote). */
  nft: z.object({
    name: z.string(),
    tokenId: z.string(),
    image: ImageSchema,
    editionLabel: z.string(),
    price: EthSchema,
    available: z.number().int().nonnegative(),
    maxPerOrder: z.number().int().positive(),
    version: VersionSchema,
  }),
})
export type CartItem = z.infer<typeof CartItemSchema>

/** GET /cart (and every cart mutation response). */
export const CartSchema = z.object({
  items: z.array(CartItemSchema),
  version: VersionSchema,
  updatedAt: IsoDateSchema,
})
export type Cart = z.infer<typeof CartSchema>

/** POST /cart/items: adds to an existing line of the same edition. 409 AVAILABILITY if over stock. */
export const AddCartItemRequestSchema = LineRefSchema
export type AddCartItemRequest = z.infer<typeof AddCartItemRequestSchema>

/** PATCH /cart/items/:id */
export const UpdateCartItemRequestSchema = z.object({ quantity: QuantitySchema })
export type UpdateCartItemRequest = z.infer<typeof UpdateCartItemRequestSchema>

/**
 * POST /cart/merge: guest cart → server cart on login. Quantities are summed per edition and
 * clamped to availability/maxPerOrder; lines that no longer exist are dropped (reported).
 * Optional `Idempotency-Key`: a resend (lost response) does not sum the quantities again.
 */
export const MergeCartRequestSchema = z.object({ items: z.array(LineRefSchema).max(50) })
export type MergeCartRequest = z.infer<typeof MergeCartRequestSchema>

export const MergeCartResponseSchema = z.object({
  cart: CartSchema,
  adjusted: z.array(
    z.object({
      nftId: IdSchema,
      editionId: IdSchema,
      requested: z.number().int(),
      applied: z.number().int().nonnegative(),
    }),
  ),
})
export type MergeCartResponse = z.infer<typeof MergeCartResponseSchema>
