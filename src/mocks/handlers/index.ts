import { profileHandlers, walletHandlers } from './account'
import { authHandlers } from './auth'
import { cartHandlers, favoriteHandlers, orderHandlers, quoteHandlers } from './commerce'
import { nftHandlers } from './nfts'

export const handlers = [
  ...authHandlers,
  ...nftHandlers,
  ...favoriteHandlers,
  ...cartHandlers,
  ...quoteHandlers,
  ...orderHandlers,
  ...profileHandlers,
  ...walletHandlers,
]
