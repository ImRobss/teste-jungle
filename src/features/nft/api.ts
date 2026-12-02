import { queryOptions } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import { apiPaths, NftSchema } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

export const nftQuery = (nftId: string) =>
  queryOptions({
    queryKey: queryKeys.nft.detail(nftId),
    queryFn: async ({ signal }) => {
      const res = await apiClient.get(apiPaths.nft(nftId), { signal })
      return NftSchema.parse(res.data)
    },
  })
