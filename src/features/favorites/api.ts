import { queryOptions, skipToken } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  FavoritesResponseSchema,
  FavoriteToggleResponseSchema,
  type FavoriteToggleResponse,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

/** Disabled for visitors (no user, no private data). */
export const favoritesQuery = (userId: string | null) =>
  queryOptions({
    queryKey: queryKeys.user(userId ?? 'visitor').favorites(),
    queryFn: userId
      ? async ({ signal }) => {
          const res = await apiClient.get(apiPaths.favorites, { signal })
          return FavoritesResponseSchema.parse(res.data)
        }
      : skipToken,
  })

export async function setFavorite(
  nftId: string,
  favorited: boolean,
): Promise<FavoriteToggleResponse> {
  const res = favorited
    ? await apiClient.post(apiPaths.favorite(nftId))
    : await apiClient.delete(apiPaths.favorite(nftId))
  return FavoriteToggleResponseSchema.parse(res.data)
}
