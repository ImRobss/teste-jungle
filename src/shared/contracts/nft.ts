import { z } from 'zod'

import {
  CollectionSchema,
  COLLECTIONS,
  EthSchema,
  IdSchema,
  ImageSchema,
  IsoDateSchema,
  NetworkSchema,
  NETWORKS,
  VersionSchema,
  type Collection,
  type Network,
} from './common'

export const EditionSchema = z.object({
  id: IdSchema,
  /** "1/1", "1/10", "1/50", "ABERTA" (Figma). */
  label: z.string(),
  /** Total supply; null = open edition. */
  supply: z.number().int().positive().nullable(),
  available: z.number().int().nonnegative(),
})
export type Edition = z.infer<typeof EditionSchema>

/** Fields shown on catalog cards. */
export const NftSummarySchema = z.object({
  id: IdSchema,
  name: z.string(),
  /** "#0042" */
  tokenId: z.string(),
  collection: CollectionSchema,
  network: NetworkSchema,
  image: ImageSchema,
  price: EthSchema,
  /** Struck-through promo price, when on sale. */
  compareAtPrice: EthSchema.nullable(),
  rare: z.boolean(),
  /** Sum of `available` over editions. */
  available: z.number().int().nonnegative(),
  listedAt: IsoDateSchema,
  version: VersionSchema,
})
export type NftSummary = z.infer<typeof NftSummarySchema>

/** GET /nfts/:id */
export const NftSchema = NftSummarySchema.extend({
  description: z.string(),
  details: z.array(z.string()),
  collectionName: z.string(),
  gallery: z.array(ImageSchema).min(1),
  attributes: z.array(z.string()),
  rating: z.object({ average: z.number().min(0).max(5), count: z.number().int().nonnegative() }),
  contractAddress: z.string(),
  royaltyPercent: z.number().nonnegative(),
  editions: z.array(EditionSchema).min(1),
  /** Max quantity per edition in one order (also capped by `available`). */
  maxPerOrder: z.number().int().positive(),
})
export type Nft = z.infer<typeof NftSchema>

export const NFT_SORTS = ['recent', 'price-asc', 'price-desc', 'name'] as const
export const NftSortSchema = z.enum(NFT_SORTS)
export type NftSort = z.infer<typeof NftSortSchema>

export const NFT_TABS = ['all', 'new', 'trending'] as const
export const NftTabSchema = z.enum(NFT_TABS)
export type NftTab = z.infer<typeof NftTabSchema>

export const PAGE_SIZE_DEFAULT = 9
export const PAGE_SIZE_MAX = 48

/** Typed params of GET /nfts. */
export interface NftListParams {
  q?: string | undefined
  collections?: readonly Collection[] | undefined
  networks?: readonly Network[] | undefined
  minPrice?: string | undefined
  maxPrice?: string | undefined
  tab?: NftTab | undefined
  featured?: boolean | undefined
  sort?: NftSort | undefined
  page?: number | undefined
  pageSize?: number | undefined
}

const csv = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((s) => (s ? s.split(',').filter(Boolean) : []))
    .pipe(z.array(z.enum(values)))

/**
 * Parses GET /nfts query strings (arrays are comma-separated). Used by the mock handler;
 * the client builds the query with `toNftListSearchParams`.
 */
export const NftListQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((s) => s ?? ''),
  collections: csv(COLLECTIONS),
  networks: csv(NETWORKS),
  minPrice: EthSchema.optional(),
  maxPrice: EthSchema.optional(),
  tab: NftTabSchema.default('all'),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  sort: NftSortSchema.default('recent'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
})
export type NftListQuery = z.infer<typeof NftListQuerySchema>

export function toNftListSearchParams(params: NftListParams): URLSearchParams {
  const sp = new URLSearchParams()
  if (params.q) sp.set('q', params.q)
  if (params.collections?.length) sp.set('collections', params.collections.join(','))
  if (params.networks?.length) sp.set('networks', params.networks.join(','))
  if (params.minPrice) sp.set('minPrice', params.minPrice)
  if (params.maxPrice) sp.set('maxPrice', params.maxPrice)
  if (params.tab && params.tab !== 'all') sp.set('tab', params.tab)
  if (params.featured) sp.set('featured', 'true')
  if (params.sort && params.sort !== 'recent') sp.set('sort', params.sort)
  if (params.page && params.page > 1) sp.set('page', String(params.page))
  if (params.pageSize) sp.set('pageSize', String(params.pageSize))
  return sp
}

const FacetSchema = z.object({ value: z.string(), label: z.string(), count: z.number().int() })

/** GET /nfts response. Facet counts reflect the other active filters. */
export const NftListResponseSchema = z.object({
  items: z.array(NftSummarySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  facets: z.object({
    collections: z.array(FacetSchema),
    networks: z.array(FacetSchema),
    priceRange: z.object({ min: EthSchema, max: EthSchema }),
  }),
})
export type NftListResponse = z.infer<typeof NftListResponseSchema>
