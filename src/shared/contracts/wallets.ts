import { z } from 'zod'

import { EmailSchema } from './auth'
import { IdSchema, IsoDateSchema, NetworkSchema, VersionSchema, WalletTypeSchema } from './common'
import { EnsNameSchema } from './profile'

export const WalletRoleSchema = z.enum(['primary', 'secondary'])
export type WalletRole = z.infer<typeof WalletRoleSchema>

export const WalletAddressSchema = z
  .string()
  .trim()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Endereço deve ter 0x seguido de 40 caracteres hexadecimais')

/** Fields from the Figma "Carteiras" frame. */
export const WalletInputSchema = z.object({
  role: WalletRoleSchema,
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(40),
  nickname: z.string().trim().min(2, 'Informe o apelido da carteira').max(40),
  network: NetworkSchema,
  profileName: z.string().trim().min(2, 'Informe o nome do perfil').max(40),
  address: WalletAddressSchema,
  secondaryAddress: z.string().trim().max(80).nullable(),
  type: WalletTypeSchema,
  referralCode: z.string().trim().min(3, 'Informe o código de indicação').max(24),
  email: EmailSchema,
  ensName: EnsNameSchema,
})

export const WalletSchema = WalletInputSchema.extend({
  id: IdSchema,
  version: VersionSchema,
})
export type Wallet = z.infer<typeof WalletSchema>

/** GET /wallets */
export const WalletsResponseSchema = z.object({ items: z.array(WalletSchema) })
export type WalletsResponse = z.infer<typeof WalletsResponseSchema>

/** Simulated provider connection (one per user): which registered wallet, through what. */
export const WalletConnectionSchema = z.object({
  walletId: IdSchema,
  type: WalletTypeSchema,
  network: NetworkSchema,
  connectedAt: IsoDateSchema,
})
export type WalletConnection = z.infer<typeof WalletConnectionSchema>

/** GET and DELETE /wallets/connection (`null` = disconnected). */
export const WalletConnectionResponseSchema = z.object({
  connection: WalletConnectionSchema.nullable(),
})
export type WalletConnectionResponse = z.infer<typeof WalletConnectionResponseSchema>

/**
 * POST /wallets/connection: 409 WALLET_REJECTED when the user refuses it in the wallet;
 * 422 (fieldErrors.type) when the wallet is registered with another provider.
 */
export const ConnectWalletRequestSchema = WalletConnectionSchema.omit({ connectedAt: true })
export type ConnectWalletRequest = z.infer<typeof ConnectWalletRequestSchema>

/** POST /wallets: 409 CONFLICT if the role is already taken. */
export const CreateWalletRequestSchema = WalletInputSchema
export type CreateWalletRequest = z.infer<typeof CreateWalletRequestSchema>

/** PATCH /wallets/:id: optimistic concurrency via `version` (409 CONFLICT if outdated). */
export const UpdateWalletRequestSchema = WalletInputSchema.omit({ role: true })
  .partial()
  .extend({ version: VersionSchema })
export type UpdateWalletRequest = z.infer<typeof UpdateWalletRequestSchema>
