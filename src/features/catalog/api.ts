import { keepPreviousData, queryOptions } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  NftListResponseSchema,
  toNftListSearchParams,
  type NftListParams,
  type NftListResponse,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

import { toListParams, type CatalogListParams } from './search'

async function getNfts(params: NftListParams, signal: AbortSignal): Promise<NftListResponse> {
  const res = await apiClient.get(apiPaths.nfts, {
    params: toNftListSearchParams(params),
    signal,
  })
  return NftListResponseSchema.parse(res.data)
}

/**
 * The key holds every param and the signal cancels superseded requests, so a late response of
 * an older filter can never replace the current one. No automatic retry: the failure is shown
 * at once with an explicit "Tentar novamente".
 */
export const nftListQuery = (params: CatalogListParams) =>
  queryOptions({
    queryKey: queryKeys.catalog.list({ ...params }),
    queryFn: ({ signal }) => getNfts(params, signal),
    placeholderData: keepPreviousData,
    retry: false,
  })

/** Default first page: artwork of the editorial blocks. Same cache entry as a clean catalog. */
export const showcaseQuery = () => nftListQuery(toListParams({}))

export const featuredQuery = () =>
  queryOptions({
    queryKey: queryKeys.catalog.featured(),
    queryFn: ({ signal }) => getNfts({ featured: true, pageSize: 3 }, signal),
  })
