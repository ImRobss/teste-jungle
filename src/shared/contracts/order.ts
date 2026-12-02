import { z } from 'zod'

import { EmailSchema, UsernameSchema } from './auth'
import {
  EthSchema,
  IdSchema,
  ImageSchema,
  IsoDateSchema,
  NetworkSchema,
  VersionSchema,
  WalletTypeSchema,
} from './common'

export const ORDER_STATUSES = ['pending', 'confirmed', 'rejected'] as const
export const OrderStatusSchema = z.enum(ORDER_STATUSES)
export type OrderStatus = z.infer<typeof OrderStatusSchema>

export const TERMINAL_ORDER_STATUSES: readonly OrderStatus[] = ['confirmed', 'rejected']

export const IDEMPOTENCY_HEADER = 'Idempotency-Key'

export const CollectorSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(40),
  username: UsernameSchema,
  profileName: z.string().trim().min(2, 'Informe o nome do perfil').max(40),
  email: EmailSchema,
  ensName: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{3,}\.eth$/, 'Nome ENS deve terminar em .eth'),
  referralCode: z.string().trim().min(3, 'Informe o código de indicação').max(24),
  note: z.string().trim().max(500).optional(),
})
export type Collector = z.infer<typeof CollectorSchema>

/**
 * POST /orders, header `Idempotency-Key` (required).
 * Same key + same payload → same order (200). Same key + different payload → 409 IDEMPOTENCY.
 * 409 QUOTE_STALE (details: QuoteStaleDetails) when price/availability/coupon/fee changed or
 * the quote expired; 409 AVAILABILITY when an edition sold out.
 */
export const CreateOrderRequestSchema = z.object({
  quoteId: IdSchema,
  walletId: IdSchema,
  network: NetworkSchema,
  collector: CollectorSchema,
})
export type CreateOrderRequest = z.infer<typeof CreateOrderRequestSchema>

export const QuoteStaleDetailsSchema = z.object({
  changes: z.array(
    z.object({
      nftId: IdSchema,
      editionId: IdSchema.nullable(),
      name: z.string(),
      field: z.enum(['price', 'available', 'coupon', 'fee', 'expired']),
      from: z.string(),
      to: z.string(),
    }),
  ),
})
export type QuoteStaleDetails = z.infer<typeof QuoteStaleDetailsSchema>

/** Immutable copy of what was bought. The receipt renders only from this. */
export const OrderSnapshotSchema = z.object({
  lines: z.array(
    z.object({
      nftId: IdSchema,
      editionId: IdSchema,
      name: z.string(),
      tokenId: z.string(),
      editionLabel: z.string(),
      image: ImageSchema,
      quantity: z.number().int().positive(),
      unitPrice: EthSchema,
      lineTotal: EthSchema,
    }),
  ),
  couponCode: z.string().nullable(),
  subtotal: EthSchema,
  discount: EthSchema,
  networkFee: EthSchema,
  total: EthSchema,
  network: NetworkSchema,
  wallet: z.object({
    id: IdSchema,
    type: WalletTypeSchema,
    nickname: z.string(),
    address: z.string(),
  }),
})
export type OrderSnapshot = z.infer<typeof OrderSnapshotSchema>

/** POST /orders response and GET /orders/:id (404 for other users' orders). */
export const OrderSchema = z.object({
  id: IdSchema,
  status: OrderStatusSchema,
  createdAt: IsoDateSchema,
  updatedAt: IsoDateSchema,
  snapshot: OrderSnapshotSchema,
  /** Simulated transaction hash, set when confirmed. */
  txHash: z.string().nullable(),
  explorerUrl: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  version: VersionSchema,
})
export type Order = z.infer<typeof OrderSchema>
