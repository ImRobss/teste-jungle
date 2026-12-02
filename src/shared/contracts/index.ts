/**
 * Typed contracts shared by the API client (src/shared/api, features) and the MSW mocks.
 * Request schemas validate input in the mock handlers; response schemas are parsed by the
 * client. Paths are relative to `VITE_API_URL` (default `/api`).
 */
export * from './auth'
export * from './cart'
export * from './common'
export * from './error'
export * from './events'
export * from './favorites'
export * from './nft'
export * from './order'
export * from './profile'
export * from './quote'
export * from './wallets'

export const apiPaths = {
  register: '/auth/register',
  login: '/auth/login',
  session: '/auth/session',
  logout: '/auth/logout',
  nfts: '/nfts',
  nft: (id: string) => `/nfts/${encodeURIComponent(id)}`,
  favorites: '/favorites',
  favorite: (nftId: string) => `/favorites/${encodeURIComponent(nftId)}`,
  cart: '/cart',
  cartItems: '/cart/items',
  cartItem: (id: string) => `/cart/items/${encodeURIComponent(id)}`,
  cartMerge: '/cart/merge',
  quote: '/quote',
  orders: '/orders',
  order: (id: string) => `/orders/${encodeURIComponent(id)}`,
  profile: '/profile',
  avatar: '/profile/avatar',
  password: '/profile/password',
  wallets: '/wallets',
  walletConnection: '/wallets/connection',
  wallet: (id: string) => `/wallets/${encodeURIComponent(id)}`,
} as const
