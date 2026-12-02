import { z } from 'zod'

import {
  COLLECTIONS,
  EthSchema,
  NETWORKS,
  NFT_SORTS,
  NFT_TABS,
  PAGE_SIZE_DEFAULT,
  type Collection,
  type Network,
  type NftSort,
  type NftTab,
} from '@/shared/contracts'
import { compare } from '@/shared/money'

/** Comma-separated list in the URL, array in code. Unknown values are dropped. */
const csv = <T extends string>(values: readonly T[]) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((raw): T[] | undefined => {
      const list = Array.isArray(raw) ? raw : (raw?.split(',') ?? [])
      const valid = values.filter((v) => list.includes(v))
      return valid.length ? valid : undefined
    })

/**
 * Catalog state in the URL. Absent = default, so a clean catalog has a clean URL. Anything
 * invalid (hand-typed) falls back to the default instead of breaking the page.
 */
export const catalogSearchSchema = z.object({
  q: z
    .string()
    .transform((s) => s.trim().slice(0, 80) || undefined)
    .optional()
    .catch(undefined),
  collections: csv(COLLECTIONS).catch(undefined),
  networks: csv(NETWORKS).catch(undefined),
  minPrice: EthSchema.optional().catch(undefined),
  maxPrice: EthSchema.optional().catch(undefined),
  tab: z.enum(NFT_TABS).optional().catch(undefined),
  sort: z.enum(NFT_SORTS).optional().catch(undefined),
  page: z.coerce.number().int().positive().max(9999).optional().catch(undefined),
})

export interface CatalogSearch {
  q?: string | undefined
  collections?: Collection[] | undefined
  networks?: Network[] | undefined
  minPrice?: string | undefined
  maxPrice?: string | undefined
  tab?: NftTab | undefined
  sort?: NftSort | undefined
  page?: number | undefined
}

export function validateCatalogSearch(raw: Record<string, unknown>): CatalogSearch {
  // Every key is returned, even when undefined: the router merges this over the raw params, so a
  // missing key would let an invalid value from the URL through.
  const search = catalogSearchSchema.parse(raw)
  // An inverted range (hand-typed) is as invalid as a malformed one: dropped.
  const { minPrice, maxPrice } = search
  return minPrice && maxPrice && compare(minPrice, maxPrice) > 0
    ? { ...search, minPrice: undefined, maxPrice: undefined }
    : search
}

export interface CatalogListParams {
  q: string
  collections: Collection[]
  networks: Network[]
  minPrice: string | undefined
  maxPrice: string | undefined
  tab: NftTab
  sort: NftSort
  page: number
  pageSize: number
}

/** URL state + defaults = the full, normalised params sent to the API and used as query key. */
export function toListParams(search: CatalogSearch): CatalogListParams {
  return {
    q: search.q ?? '',
    collections: search.collections ?? [],
    networks: search.networks ?? [],
    minPrice: search.minPrice,
    maxPrice: search.maxPrice,
    tab: search.tab ?? 'all',
    sort: search.sort ?? 'recent',
    page: search.page ?? 1,
    pageSize: PAGE_SIZE_DEFAULT,
  }
}

/** Keeps `#catalogo` across filter changes, but drops `#busca` (it focuses the search box). */
export const keepHash = (hash?: string) => (hash === 'busca' ? '' : (hash ?? ''))

export function countActiveFilters(search: CatalogSearch): number {
  return (
    (search.collections?.length ?? 0) +
    (search.networks?.length ?? 0) +
    (search.minPrice || search.maxPrice ? 1 : 0)
  )
}

/** Applies a filter change; any change restarts the pagination. */
export function withFilter(search: CatalogSearch, patch: CatalogSearch): CatalogSearch {
  return { ...search, ...patch, page: undefined }
}

export function toggle<T>(list: readonly T[] | undefined, value: T): T[] {
  const current = list ?? []
  return current.includes(value) ? current.filter((v) => v !== value) : [...current, value]
}
