import { z } from 'zod'

/** ETH as a non-negative decimal string with up to 18 decimals. Never a number. */
export const EthSchema = z
  .string()
  .regex(/^\d+(\.\d{1,18})?$/, 'Valor em ETH deve ser uma string decimal')

export const QuantitySchema = z.number().int().positive()
export const VersionSchema = z.number().int().nonnegative()
export const IdSchema = z.string().min(1)
export const IsoDateSchema = z.iso.datetime({ offset: true })

export const NETWORKS = ['ethereum', 'polygon', 'solana'] as const
export const NetworkSchema = z.enum(NETWORKS)
export type Network = z.infer<typeof NetworkSchema>

export const NETWORK_LABELS: Record<Network, string> = {
  ethereum: 'Ethereum',
  polygon: 'Polygon',
  solana: 'Solana',
}

/** Collections from the Figma filter sidebar. */
export const COLLECTIONS = [
  'arte-digital',
  'fotografia',
  'musica',
  'arte-3d',
  'colecionaveis',
  'generativa',
  'jogos',
  'assinaturas',
  'utilidade',
] as const
export const CollectionSchema = z.enum(COLLECTIONS)
export type Collection = z.infer<typeof CollectionSchema>

export const COLLECTION_LABELS: Record<Collection, string> = {
  'arte-digital': 'Arte digital',
  fotografia: 'Fotografia',
  musica: 'Música',
  'arte-3d': 'Arte 3D',
  colecionaveis: 'Colecionáveis',
  generativa: 'Generativa',
  jogos: 'Jogos',
  assinaturas: 'Assinaturas',
  utilidade: 'Utilidade',
}

/** Wallet providers shown in the Figma (chips/radios). WalletConnect first (FIGMA.md). */
export const WALLET_TYPES = ['walletconnect', 'metamask', 'coinbase'] as const
export const WalletTypeSchema = z.enum(WALLET_TYPES)
export type WalletType = z.infer<typeof WalletTypeSchema>

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  walletconnect: 'WalletConnect',
  metamask: 'MetaMask',
  coinbase: 'Coinbase Wallet',
}

export const ImageSchema = z.object({
  /** Default source (500px WebP). */
  src: z.string().min(1),
  /** `srcset` with 250w/500w WebP variants. */
  srcSet: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1),
})
export type Image = z.infer<typeof ImageSchema>

export function paginated<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  })
}

/** Cart/quote/order line identity: one NFT edition. */
export const LineRefSchema = z.object({
  nftId: IdSchema,
  editionId: IdSchema,
  quantity: QuantitySchema,
})
export type LineRef = z.infer<typeof LineRefSchema>
