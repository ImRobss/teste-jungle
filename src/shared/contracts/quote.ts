import { z } from 'zod'

import { EthSchema, IdSchema, IsoDateSchema, LineRefSchema, NetworkSchema } from './common'

/**
 * POST /quote: authoritative pricing. Works for guests (explicit items) and users.
 * 422 COUPON_INVALID / COUPON_EXPIRED (fieldErrors.couponCode) for a bad coupon.
 */
export const QuoteRequestSchema = z.object({
  items: z.array(LineRefSchema).min(1).max(50),
  couponCode: z.string().trim().toUpperCase().max(32).nullish(),
  network: NetworkSchema.default('ethereum'),
})
export type QuoteRequest = z.input<typeof QuoteRequestSchema>

export const QuoteLineSchema = z.object({
  nftId: IdSchema,
  editionId: IdSchema,
  name: z.string(),
  editionLabel: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: EthSchema,
  lineTotal: EthSchema,
  available: z.number().int().nonnegative(),
  /** NFT version priced; an order with an older version is stale. */
  nftVersion: z.number().int(),
})

export const QuoteIssueSchema = z.object({
  nftId: IdSchema,
  editionId: IdSchema,
  kind: z.enum(['unavailable', 'insufficient', 'not_found']),
  available: z.number().int().nonnegative(),
})
export type QuoteIssue = z.infer<typeof QuoteIssueSchema>

export const QuoteSchema = z.object({
  quoteId: IdSchema,
  network: NetworkSchema,
  lines: z.array(QuoteLineSchema),
  /** Lines that cannot be bought as requested. Orders are refused while non-empty. */
  issues: z.array(QuoteIssueSchema),
  coupon: z.object({ code: z.string(), percentOff: z.number() }).nullable(),
  subtotal: EthSchema,
  discount: EthSchema,
  networkFee: EthSchema,
  total: EthSchema,
  expiresAt: IsoDateSchema,
})
export type Quote = z.infer<typeof QuoteSchema>
