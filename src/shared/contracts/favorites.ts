import { z } from 'zod'

import { IdSchema, VersionSchema } from './common'
import { NftSummarySchema } from './nft'

/** GET /favorites */
export const FavoritesResponseSchema = z.object({
  items: z.array(NftSummarySchema),
  version: VersionSchema,
})
export type FavoritesResponse = z.infer<typeof FavoritesResponseSchema>

/** POST /favorites/:nftId and DELETE /favorites/:nftId */
export const FavoriteToggleResponseSchema = z.object({
  nftId: IdSchema,
  favorited: z.boolean(),
  version: VersionSchema,
})
export type FavoriteToggleResponse = z.infer<typeof FavoriteToggleResponseSchema>
